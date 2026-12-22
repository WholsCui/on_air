"use strict";
/*
 * on_air_neo/time.ts — 时间/时段工具（TS 迁移版）
 * 从 src/packages/on_air.js 顶部的时间工具迁出。
 * 原 TypeScript 源已删除，此文件为当前唯一实现。对应旧源：ts/packages/on_air_neo/time.ts
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.localTime = localTime;
exports.parseHm = parseHm;
exports.inTimeRange = inTimeRange;
exports.cooldownAlive = cooldownAlive;
exports.fmtCooldown = fmtCooldown;
exports.pad2 = pad2;
exports.dateStrOf = dateStrOf;
exports.todayStr = todayStr;
/** 本地时间字符串 YYYY-MM-DD HH:MM:SS */
function localTime(d) {
    var t = d || new Date();
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()) + " " +
        pad(t.getHours()) + ":" + pad(t.getMinutes()) + ":" + pad(t.getSeconds());
}
/** 解析 HH:MM 为"当日分钟数"(0~1439)；非法返回 null */
function parseHm(s) {
    var m = String(s || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m)
        return null;
    var h = parseInt(m[1], 10);
    var mi = parseInt(m[2], 10);
    if (h > 23 || mi > 59)
        return null;
    return h * 60 + mi;
}
/** 判断某时刻是否落在区间内（支持跨天区间，如 22:00~09:00）；起止相同视为无效区间。 */
function inTimeRange(curMin, startMin, endMin) {
    if (startMin === null || endMin === null || startMin === endMin)
        return false;
    if (startMin < endMin)
        return curMin >= startMin && curMin < endMin; // 同一天内区间
    return curMin >= startMin || curMin < endMin; // 跨天区间（如22:00~09:00）
}
/** 冷却时间字符串 → 是否仍然有效 */
function cooldownAlive(untilStr) {
    if (!untilStr)
        return false;
    var parts = String(untilStr).split(/[-: ]/);
    if (parts.length < 5)
        return false;
    var cu = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), parseInt(parts[3], 10), parseInt(parts[4], 10), parts[5] ? parseInt(parts[5], 10) : 0);
    return new Date() < cu;
}
/** 从现在起 N 分钟的本地时间字符串 */
function fmtCooldown(min) {
    var d = new Date(Date.now() + Number(min || 0) * 60000);
    return localTime(d);
}
/** pad2 / dateStrOf / todayStr 也在此处转出，供主文件用 */
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function dateStrOf(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function todayStr() { return dateStrOf(new Date()); }
