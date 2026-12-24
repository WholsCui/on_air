/*
 * test/run.js — 回归测试（node test/run.js）
 * 覆盖 v2.2.6 修复点：
 *  1) chat_ids 归一化（数组 / JSON串 / 逗号串 / 旧 chat_id 回落）
 *  2) update_formula 工具声明包含 UI 实际使用的全部参数
 *  3) update_formula 与 get_formula 返回字段集合一致
 */
var fs = require("fs");
var path = require("path");
var assert = require("assert");

var root = path.join(__dirname, "..");
var CID = require(path.join(root, "src/packages/on_air_neo/chat_ids.js"));

var pass = 0, fail = 0;
function t(name, fn) {
    try { fn(); pass++; console.log("  ok  " + name); }
    catch (e) { fail++; console.log(" FAIL " + name + " -> " + (e && e.message)); }
}

console.log("[1] chat_ids 归一化");
t("cleanChatIds 数组去重去空", function () {
    assert.deepStrictEqual(CID.cleanChatIds([" a ", "b", "", "a", null]), ["a", "b"]);
});
t("cleanChatIds JSON 字符串", function () {
    assert.deepStrictEqual(CID.cleanChatIds('["x","y"]'), ["x", "y"]);
});
t("cleanChatIds 逗号字符串", function () {
    assert.deepStrictEqual(CID.cleanChatIds("x,y ,x"), ["x", "y"]);
});
t("effectiveChatIds 回落旧 chat_id", function () {
    assert.deepStrictEqual(CID.effectiveChatIds({ chat_ids: [], chat_id: "old1" }), ["old1"]);
});
t("effectiveChatIds chat_ids 优先", function () {
    assert.deepStrictEqual(CID.effectiveChatIds({ chat_ids: ["n1"], chat_id: "old1" }), ["n1"]);
});
t("syncChatFields 两套字段对齐", function () {
    var f = { chat_id: "only", chat_ids: [] };
    CID.syncChatFields(f);
    assert.deepStrictEqual(f.chat_ids, ["only"]);
    assert.strictEqual(f.chat_id, "only");
    var g = { chat_ids: ["a", "b"], chat_id: "old" };
    CID.syncChatFields(g);
    assert.strictEqual(g.chat_id, "a");
});
t("setChatIds 写两套字段 + source", function () {
    var f = {};
    CID.setChatIds(f, ["abc"], "manual");
    assert.deepStrictEqual(f.chat_ids, ["abc"]);
    assert.strictEqual(f.chat_id, "abc");
    assert.strictEqual(f.chat_id_source, "manual");
    CID.setChatIds(f, [], "auto");
    assert.deepStrictEqual(f.chat_ids, []);
    assert.strictEqual(f.chat_id, "");
    assert.strictEqual(f.chat_id_source, "auto");
});

console.log("[2] 工具参数声明覆盖");
function readMetadata(file) {
    var src = fs.readFileSync(file, "utf8");
    var m = src.match(/METADATA\s*([\s\S]*?)\n\*\//);
    if (!m) throw new Error("METADATA 块没找到");
    return JSON.parse(m[1]);
}
var meta = readMetadata(path.join(root, "src/packages/on_air.js"));
t("update_formula 声明含 chat_ids / chat_id", function () {
    var tool = meta.tools.filter(function (x) { return x.name === "update_formula"; })[0];
    assert.ok(tool, "找不到 update_formula");
    var names = tool.parameters.map(function (p) { return p.name; });
    assert.ok(names.indexOf("chat_ids") >= 0, "缺 chat_ids");
    assert.ok(names.indexOf("chat_id") >= 0, "缺 chat_id");
});
t("update_formula 声明含免打扰分段开关", function () {
    var tool = meta.tools.filter(function (x) { return x.name === "update_formula"; })[0];
    var names = tool.parameters.map(function (p) { return p.name; });
    ["quiet_enabled", "quiet_day_enabled", "quiet_night_enabled"].forEach(function (k) {
        assert.ok(names.indexOf(k) >= 0, "缺 " + k);
    });
    ["quiet_day_start", "quiet_day_end", "quiet_night_start", "quiet_night_end"].forEach(function (k) {
        assert.ok(names.indexOf(k) >= 0, "缺 " + k);
    });
});
t("UI 调用 update_formula 的字段都在声明里", function () {
    var tool = meta.tools.filter(function (x) { return x.name === "update_formula"; })[0];
    var names = tool.parameters.map(function (p) { return p.name; });
    // 合并 meta 里 a/b/c 的缩写写法
    var expanded = names.slice();
    if (names.indexOf("a/b/c") >= 0) expanded.push("a", "b", "c");
    var dir = path.join(root, "src/ui");
    var files = fs.readdirSync(dir);
    var miss = [];
    files.forEach(function (fn) {
        var src = fs.readFileSync(path.join(dir, fn), "utf8");
        var re = /callTool\("on_air:update_formula",\s*(\{[\s\S]*?\})/g;
        var m2;
        while ((m2 = re.exec(src)) !== null) {
            var body = m2[1];
            var kRe = /([A-Za-z_][A-Za-z0-9_]*)\s*:/g;
            var km;
            while ((km = kRe.exec(body)) !== null) {
                var key = km[1];
                if (expanded.indexOf(key) < 0) miss.push(fn + ":" + key);
            }
        }
    });
    assert.deepStrictEqual(miss, [], "未声明字段: " + miss.join(", "));
});

console.log("[3] get/update 返回字段一致");
t("buildFormulaData 存在且两边共用", function () {
    var src = fs.readFileSync(path.join(root, "src/packages/on_air.js"), "utf8");
    var count = (src.match(/buildFormulaData\(/g) || []).length;
    assert.ok(count >= 3, "buildFormulaData 应定义并调用两次，实际 " + count);
});
console.log("[4] 节假日表含 2027");
var HOL = require(path.join(root, "src/packages/on_air_neo/holidays.js"));
t("内置 2027 有数据且格式合法", function () {
    assert.ok(HOL.BUILTIN_HOLIDAYS_2027.length > 0, "2027 内置表为空");
    HOL.BUILTIN_HOLIDAYS_2027.forEach(function (d) {
        assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(d), "日期格式不对: " + d);
        assert.ok(d.indexOf("2027-") === 0, "不是 2027 的日期: " + d);
    });
});
t("合并表包含 2026 与 2027", function () {
    var n26 = HOL.BUILTIN_HOLIDAYS_ALL.filter(function (d) { return d.indexOf("2026-") === 0; }).length;
    var n27 = HOL.BUILTIN_HOLIDAYS_ALL.filter(function (d) { return d.indexOf("2027-") === 0; }).length;
    assert.ok(n26 > 0, "缺 2026");
    assert.ok(n27 > 0, "缺 2027");
});
t("isHolidayDate 认 2027 的日期", function () {
    assert.strictEqual(HOL.isHolidayDate({}, "2027-02-06"), true);
    assert.strictEqual(HOL.isHolidayDate({}, "2027-03-15"), false);
});
console.log("\n" + (fail ? "FAILED " : "PASSED ") + pass + "/" + (pass + fail));
process.exit(fail ? 1 : 0);