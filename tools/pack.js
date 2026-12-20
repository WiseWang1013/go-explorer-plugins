#!/usr/bin/env node
/**
 * 插件打包 / 清单生成工具（纯 Node，无依赖）
 *
 *   node tools/pack.js           打包 plugins/<id> → dist/<id>-<version>.zip 并更新 registry.json
 *   node tools/pack.js --check   只校验 registry.json 与 dist 里的包是否一致（CI 用）
 *
 * 约定：
 *   - plugins/ 下每个目录 = 一个插件，目录名必须等于 plugin.json 的 id
 *   - plugins/template 为模板目录，不进入商店清单
 *   - zip 根目录直接放 plugin.json、main.js 与资源文件（不套一层文件夹）
 *   - 使用固定时间戳打包，内容不变时 sha256 不变，便于增量发布
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const PLUGINS_DIR = path.join(ROOT, 'plugins');
const DIST_DIR = path.join(ROOT, 'dist');
const REGISTRY_FILE = path.join(ROOT, 'registry.json');
const SKIP_IDS = new Set(['template']);
const ID_RE = /^[a-z0-9][a-z0-9._-]{1,47}$/;

// ---------- 最小 ZIP 写入器（deflate / store，UTF-8 文件名） ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// 固定时间 2026-01-01 00:00:00（DOS 时间格式），保证可复现构建
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

function buildZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    let method = 8;
    let comp = zlib.deflateRawSync(data, { level: 9 });
    if (comp.length >= data.length) { method = 0; comp = data; }
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 文件名
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, comp);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, cd, eocd]);
}

// ---------- 遍历插件目录 ----------
function walk(dir, base, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const rel = base ? base + '/' + ent.name : ent.name;
    if (ent.isDirectory()) walk(full, rel, out);
    else if (ent.isFile()) out.push({ name: rel, file: full });
  }
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function readManifest(dir) {
  const file = path.join(dir, 'plugin.json');
  if (!fs.existsSync(file)) throw new Error('缺少 plugin.json: ' + dir);
  const m = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!ID_RE.test(m.id || '')) throw new Error('无效插件 id: ' + (m.id || '(空)'));
  if (path.basename(dir) !== m.id) throw new Error('目录名必须与插件 id 一致: ' + path.basename(dir) + ' != ' + m.id);
  if (!m.name || !m.version) throw new Error('缺少 name/version: ' + m.id);
  if (!/^\d+\.\d+\.\d+$/.test(m.version)) throw new Error('版本号需为 x.y.z: ' + m.id);
  const main = m.main || 'main.js';
  if (!fs.existsSync(path.join(dir, main))) throw new Error('缺少入口文件 ' + main + ': ' + m.id);
  if (m.permissions && !Array.isArray(m.permissions)) throw new Error('permissions 应为数组: ' + m.id);
  return m;
}

function packAll() {
  fs.mkdirSync(DIST_DIR, { recursive: true });
  const ids = fs.readdirSync(PLUGINS_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  const plugins = [];
  const built = [];
  for (const id of ids) {
    if (SKIP_IDS.has(id)) continue;
    const dir = path.join(PLUGINS_DIR, id);
    const m = readManifest(dir);
    const files = [];
    walk(dir, '', files);
    files.sort((a, b) => a.name.localeCompare(b.name));
    const zipName = id + '-' + m.version + '.zip';
    const zipBuf = buildZip(files.map((f) => ({ name: f.name, data: fs.readFileSync(f.file) })));
    const outFile = path.join(DIST_DIR, zipName);
    fs.writeFileSync(outFile, zipBuf);
    plugins.push({
      id: m.id,
      name: m.name,
      nameEn: m.nameEn || m.name,
      version: m.version,
      description: m.description || '',
      descriptionEn: m.descriptionEn || m.description || '',
      author: m.author || '',
      tags: Array.isArray(m.tags) ? m.tags : [],
      icon: m.icon || '',
      file: 'dist/' + zipName,
      size: zipBuf.length,
      sha256: sha256(zipBuf),
      minAppVersion: m.minAppVersion || '1.0.0',
    });
    built.push({ id: m.id, version: m.version, file: zipName, size: zipBuf.length, sha256: sha256(zipBuf), files: files.length });
  }
  const registry = {
    schema: 1,
    updatedAt: new Date().toISOString().slice(0, 10),
    plugins,
  };
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(registry, null, 2) + '\n', 'utf8');
  return built;
}

function check() {
  if (!fs.existsSync(REGISTRY_FILE)) throw new Error('缺少 registry.json');
  const reg = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf8'));
  let bad = 0;
  for (const p of reg.plugins) {
    const file = path.join(ROOT, p.file);
    if (!fs.existsSync(file)) { console.log('缺少文件', p.file); bad++; continue; }
    const buf = fs.readFileSync(file);
    if (buf.length !== p.size) { console.log('大小不符', p.id); bad++; }
    if (sha256(buf) !== p.sha256) { console.log('sha256 不符', p.id); bad++; }
  }
  if (bad) throw new Error(bad + ' 项校验失败');
  console.log('registry.json 校验通过：' + reg.plugins.length + ' 个插件');
}

if (require.main === module) {
  try {
    if (process.argv.includes('--check')) check();
    else {
      const built = packAll();
      for (const b of built) console.log(`✓ ${b.file}  ${b.size} B  sha256=${b.sha256.slice(0, 12)}…  (${b.files} files)`);
      console.log('\nregistry.json 已更新');
    }
  } catch (e) {
    console.error('[pack] 失败:', e.message || e);
    process.exit(1);
  }
}

module.exports = { buildZip, packAll, check };
