/*
 * tools/build_release.js — 把 src/ 打包成 release/com.operit.on_air-<version>.toolpkg
 * 用法: node tools/build_release.js
 * 逻辑：读 src/manifest.json 的 version，把 src/ 下全部文件（相对 src 根）压成 zip
 */
var fs = require("fs");
var path = require("path");
var zlib = require("zlib");

var root = path.join(__dirname, "..");
var srcDir = path.join(root, "src");
var outDir = path.join(root, "release");
var manifest = JSON.parse(fs.readFileSync(path.join(srcDir, "manifest.json"), "utf8"));
var version = String(manifest.version || "").trim();
if (!version) { console.error("manifest.version 为空"); process.exit(1); }

var outPath = path.join(outDir, "com.operit.on_air-" + version + ".toolpkg");
fs.mkdirSync(outDir, { recursive: true });

// 收集文件（跳过 node_modules/.git 等）
function walk(dir, base, list) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (ent) {
        if (ent.name === "node_modules" || ent.name === ".git" || ent.name === "__pycache__") return;
        var p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p, base, list);
        else list.push({ path: p, name: path.relative(base, p).replace(/\\/g, "/") });
    });
}
var files = [];
walk(srcDir, srcDir, files);
files.sort(function (a, b) { return a.name < b.name ? -1 : 1; });

// 极简 zip writer（deflate）
function crc32(buf) {
    var table = crc32.table || (crc32.table = (function () {
        var t = new Int32Array(256);
        for (var n = 0; n < 256; n++) {
            var c = n;
            for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            t[n] = c;
        }
        return t;
    })());
    var crc = 0 ^ (-1);
    for (var i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
    return (crc ^ (-1)) >>> 0;
}

var chunks = [];
var central = [];
var offset = 0;

function writeHeader(sig, extra) { var b = Buffer.alloc(extra.length); extra.copy(b); return b; }

files.forEach(function (f) {
    var data = fs.readFileSync(f.path);
    var comp = zlib.deflateRawSync(data, { level: 9 });
    var crc = crc32(data);
    var nameBuf = Buffer.from(f.name, "utf8");

    var local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    chunks.push(local, nameBuf, comp);

    var cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt16LE(0, 12);
    cen.writeUInt16LE(0, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt16LE(0, 30);
    cen.writeUInt16LE(0, 32);
    cen.writeUInt16LE(0, 34);
    cen.writeUInt16LE(0, 36);
    cen.writeUInt32LE(0, 38);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);

    offset += local.length + nameBuf.length + comp.length;
});

var centralStart = offset;
var centralBuf = Buffer.concat(central);
var eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4);
eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(files.length, 8);
eocd.writeUInt16LE(files.length, 10);
eocd.writeUInt32LE(centralBuf.length, 12);
eocd.writeUInt32LE(centralStart, 16);
eocd.writeUInt16LE(0, 20);

fs.writeFileSync(outPath, Buffer.concat(chunks.concat([centralBuf, eocd])));
console.log("built " + path.relative(root, outPath) + " (" + files.length + " files, " + fs.statSync(outPath).size + " bytes)");
