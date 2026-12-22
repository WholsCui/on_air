// 校验工作流模板结构（node test/validate_workflow.js）
var fs = require("fs");
var path = require("path");
var w = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "src/resources/on_air_workflow_market.json"), "utf8"));
var problems = [];
var ids = {};
w.nodes.forEach(function (n) { ids[n.id] = true; });
w.nodes.forEach(function (n) {
    if (!n.type) problems.push("node 缺 type: " + n.id);
    if (n.triggerConfig) {
        Object.keys(n.triggerConfig).forEach(function (k) {
            if (typeof n.triggerConfig[k] !== "string") problems.push("triggerConfig 非字符串: " + n.id + "." + k);
        });
    }
    if (n.__type && n.type) {
        var want = String(n.__type).split(".").pop().replace("Node", "").toLowerCase();
        if (want !== n.type) problems.push("type 与 __type 不符: " + n.id + " " + n.type + " vs " + want);
    }
});
w.connections.forEach(function (c) {
    if (!ids[c.sourceNodeId]) problems.push("connection 源不存在: " + c.id + " -> " + c.sourceNodeId);
    if (!ids[c.targetNodeId]) problems.push("connection 目标不存在: " + c.id + " -> " + c.targetNodeId);
});
console.log("nodes=" + w.nodes.length + " connections=" + w.connections.length);
if (problems.length) { console.log("PROBLEMS:\n  " + problems.join("\n  ")); process.exit(1); }
console.log("WORKFLOW_TEMPLATE_OK");
