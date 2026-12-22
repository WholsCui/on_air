"use strict";
/*
 * chat_ids.ts — 目标对话字段归一化（唯一真值：chat_ids）
 *
 * 背景（v2.2.6）：
 *   - 旧版 link_agent / suggest_quiet 只写 chat_id；
 *   - 面板/控制台/发送通道只读 chat_ids → 面板显示“只用当前对话”；
 *   - 本模块把两者统一：chat_ids 为真值，chat_id 始终 = chat_ids[0]（兼容旧数据）。
 *
 * 原 TypeScript 源已删除，此文件为当前唯一实现。对应旧源：ts/packages/on_air_neo/chat_ids.ts
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanChatIds = cleanChatIds;
exports.effectiveChatIds = effectiveChatIds;
exports.syncChatFields = syncChatFields;
exports.setChatIds = setChatIds;
/** 去空白 + 去重，得到干净的对话 ID 列表（接受数组 / JSON 字符串 / 逗号分隔串） */
function cleanChatIds(raw) {
    var out = [];
    var list;
    if (typeof raw === "string") {
        var s = String(raw).trim();
        if (!s)
            return out;
        var parsed = null;
        try {
            parsed = JSON.parse(s);
        }
        catch (e) {
            parsed = null;
        }
        if (Array.isArray(parsed)) {
            list = parsed;
        }
        else if (s.indexOf(",") >= 0) {
            list = s.split(",");
        }
        else {
            list = [s];
        }
    }
    else if (Array.isArray(raw)) {
        list = raw;
    }
    else {
        return out;
    }
    for (var i = 0; i < list.length; i++) {
        var item = list[i];
        var id = String(item === undefined || item === null ? "" : item).trim();
        if (id && out.indexOf(id) === -1)
            out.push(id);
    }
    return out;
}
/** 读取生效的目标对话列表：chat_ids 优先，空则回落旧 chat_id */
function effectiveChatIds(formula) {
    if (!formula)
        return [];
    var ids = cleanChatIds(formula.chat_ids);
    if (ids.length)
        return ids;
    var single = String(formula.chat_id === undefined || formula.chat_id === null ? "" : formula.chat_id).trim();
    return single ? [single] : [];
}
/** 把 formula 上的 chat_ids / chat_id 两套字段对齐（加载时调用） */
function syncChatFields(formula) {
    if (!formula)
        return [];
    var ids = effectiveChatIds(formula);
    formula.chat_ids = ids;
    formula.chat_id = ids.length ? ids[0] : "";
    return ids;
}
/** 写入目标对话（source: "manual" | "auto"），两套字段一起写 */
function setChatIds(formula, raw, source) {
    if (!formula)
        return [];
    var ids = cleanChatIds(raw);
    formula.chat_ids = ids;
    formula.chat_id = ids.length ? ids[0] : "";
    if (source)
        formula.chat_id_source = source;
    return ids;
}
