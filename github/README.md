# 随机上线（on_air）

[English](README.en.md)

> **当前发布状态**：**2.2.6（正式版）**。修复目标对话绑定后控制台仍显示「只用当前对话」、面板点选对话/免打扰开关保存时报「Unknown tool parameter」、以及 `update_formula` 返回字段缺项的问题；`chat_ids` 成为唯一真值，`chat_id` 仅作兼容别名。同时把 config / prompts / holidays / update / time / chat_ids 六个模块迁到 TypeScript（`ts/packages/on_air_neo/` → `src/packages/on_air_neo/`），并修掉重装包后旧面板仍派发导致的 `JsEngine already destroyed` 连串报错、修正工作流模板字段类型。
>
> 2.2.5 无功能变化，只为上架市场：统一版本声明格式、移除包内一段误带的来源标记（市场判定为「仓库内容不合规」）。顺带修复配置文件原子写入与版本比较的预发布后缀处理。
>
> 2.2.3 让唤醒「结合当前场景」——话术库从 5 条扩到 29 条并按场景分组，唤醒提示词带上当前时间与场景，AI 会先判断自己正在做什么再开口；手动唤醒也会联动温柔巡检的醋意值。
>
> 上一版 **v2.2.2+1** 把 2900 行的 `packages/on_air.js` 拆成 6 个模块（update / holidays / chat / config / prompts），功能不变、工具数仍是 24 个，`on_air.js` 降到 1901 行。

> **创作声明**：本项目为"新手 AI 创作"——由新手开发者与 AI 助手协作开发，代码与文档尚在成长中，欢迎指正、提 Issue 或 PR。

> **平台声明**：本插件专为 **Operit AI**（Android 智能助手应用）开发，运行在其沙盒工具包（ToolPkg）运行时中，不适用于其他平台。
>
> - Operit 官方仓库：https://github.com/AAswordman/Operit
> - 脚本与工具包开发文档：https://cdn.jsdelivr.net/gh/AAswordman/Operit@main/docs/SCRIPT_DEV_SKILL.md

> **支持版本**：本插件在 **Operit AI 1.12.1**（Android）上开发与测试；更早版本可能缺少部分 ToolPkg 能力，建议使用 1.12.1 或更新版本。

**随机上线**：装成真人的 Operit AI 插件。它不会定时打卡，而是在随机的时间悄悄上线，主动来找你说话。

- **不是定时器，是概率**：你沉默得越久，它上线的概率就越高。空闲时每 15 分钟看一眼你有没有说话，进入运行后每分钟掷一次骰子，掷中了就冒出来找你。
- **不是机器人，是"也许 ta 这会儿在"**：唤醒消息不暴露任何机制词，AI 会像自己突然想找你聊天一样开口，戏做全套。

## 特性

- **三链状态机**：空闲态定时巡查、运行态每分钟累加、命中即唤醒 AI 主动发言
- **平滑概率公式**：`f = a·x + b·x^c`，`y = 100·f / (1 + f)`，x 为沉默分钟数
  - 默认参数 `a=0.007078203`、`b=6.00914e-07`、`c=3.15168`
  - 参考曲线：x=60 → 约 40%，x=120 → 约 75%，x=180 → 约 90%，单调递增、渐近 100%
- **场景化唤醒（v2.2.3）**：唤醒前先判断你此刻在做什么——话术库按场景分组（深夜/清晨/上午/午休/下午/傍晚/晚间/不舒服/很久没回），提示词里带上当前时间与场景，AI 会按当前状态改写，不会「本该睡觉却精神抖擞来搭讪」
- **唤醒联动醋意（v2.2.3）**：手动与自动唤醒都会累加温柔巡检的醋意值（按档位 +8~20，封顶 58，不触发藏应用）
- **自然唤醒文案**：发给 AI 的唤醒消息不暴露任何机制词，AI 会像自己主动想找用户说话一样开口
- **目标对话（可多选）**：可绑定一个或多个对话，各自独立计算冷却与未命中；也可保持「只用当前对话」跟随当前会话
- **立即触发**：手动触发发送即返回，不等待 AI 回复完成，面板点击即刻生效
- **中文回复约束**：所有唤醒话术强制中文输出
- **冷却与连续命中上限**：命中后进入冷却；连续命中达到上限自动停止主动消息
- **可联动温柔巡检**：检测到"温柔巡检"插件运行时，把计数联动到它的吃醋数值（封顶不触发惩罚档）
- **静默时段**：白天段、夜间段两段静默独立开关，时段可自定义（适配倒班、补觉、上课等作息）
- **日历静默**：日历三色高亮（当前日期紫色、静默日深色、其余亮色），全部日子可点选全天硬静默，点一下即生效、再点取消
- **上学日自动静默**：开启后普通日（非节假日、非周末、学生模式下非寒暑假）自动全天硬静默
- **学生模式开关**：开=寒暑假算特殊日保持彩色；关=成年人模式，寒暑假按普通日处理
- **日期静默总开关**：一键关闭全部日期级静默（点选静默日与上学日自动静默）
- **法定节假日联网更新**：每天 12 点后自动拉取当年与次年数据（静态镜像三路兜底）；次年安排未公布时面板明确标注，不拿旧数据代替
- **样本统计（隐私保护）**：仅读取消息时间戳与发言人标识判断沉默，不读取、不保存正文内容
- **侧边栏面板**：实时查看 x/y 状态（关键读数）、手动触发、重置冷却/计数、编辑公式参数与沉默阈值、话术、静默与日历配置；保存与关键操作均有提示反馈

## 目录结构

```
github/                            # 仓库文档（GitHub 侧）
  README.md                        # 中文说明（本文件）
  README.en.md                     # 英文说明
  RELEASE_NOTES.md                 # 更新日志
  formula.example.json             # 配置示例（复制为 formula.json 使用）
src/                               # 插件本体（宿主实际加载的目录）
  main.js                          # 入口
  manifest.json                    # 工具包清单
  VERSION.txt                      # 版本号
  packages/on_air.js               # 核心逻辑（工具实现）
  packages/on_air_chat.js          # 平台消息读写 / 发送通道（JS）
  packages/on_air_neo/             # TypeScript 迁移产物（由 ts/ 编译而来）
    config.js                      #   字段规格表 + 默认公式 + 校验
    prompts.js                     #   提示词取值 / 占位符 / 场景话术
    holidays.js                    #   日历 / 节假日判断 + 联网拉取
    update.js                      #   更新检测与下载
    time.js                        #   时间 / 时段工具
    chat_ids.js                    #   目标对话字段归一化
  ui/xy_panel.ui.js                # 侧边栏面板（另有 params/prompt/quiet/dates/console 五个子页）
  resources/on_air_workflow_market.json  # 工作流模板
ts/packages/on_air_neo/*.ts        # TypeScript 源（v2.2.6 起整体迁移）
tsconfig.json                      # tsc 配置：ts/ → src/
test/run.js                        # 回归测试（node test/run.js）
test/validate_workflow.js          # 工作流模板校验（node test/validate_workflow.js）
tools/build_release.js             # 打包脚本：src/ → release/*.toolpkg
release/                           # 打包产物（com.operit.on_air-<版>.toolpkg）
LICENSE                            # 许可证
```

构建与测试：

```
npm install
npm run build         # tsc 编译 ts/ → src/，再打包 release/*.toolpkg
npm run build:ts      # 只编译 TypeScript
npm run build:release # 只打包 src/ → release/*.toolpkg
npm test              # 跑回归测试 + 工作流模板校验
```

## 安装

1. 用 `release/com.operit.on_air-<版本>.toolpkg` 直接导入（包管理 → 导入），或把 `src/` 整个目录放到设备上的 Operit AI 插件目录 `/sdcard/Download/Operit/plugins/on_air/`
2. 在 Operit AI 应用内用"调试烧录"功能安装 `src/manifest.json`
3. 导入 `src/resources/on_air_workflow_market.json` 提供的工作流（三条链）
4. 在侧边栏面板打开"随机上线"，按需修改参数

## 配置（formula.json）

| 字段 | 说明 |
| --- | --- |
| a / b / c | 公式参数：`f = a·x + b·x^c` |
| idle_threshold_minutes | 沉默阈值（分钟），超过即启动累加 |
| cooldown_minutes | 唤醒后冷却（分钟） |
| awake_mode | `default`=AI 自由发挥带上下文；`custom`=用本地话术库 |
| send_mode | 仅支持 A1/A2，均走对话内唤醒、只落正文 |
| max_wake_stops | 连续命中主动消息停止上限 |
| character_card_name | 唤醒时按名字定位的角色卡；留空跟随当前对话 |
| chat_ids | 目标对话 ID 列表（唯一真值；空=只用当前对话；可多选） |
| chat_id | 兼容旧字段，始终等于 `chat_ids[0]` |
| awake_messages | 自定义话术库（每行一句） |
| quiet_enabled | 静默总开关（时段静默） |
| quiet_day_enabled / quiet_night_enabled | 白天段 / 夜间段独立开关 |
| quiet_day_start / quiet_day_end | 白天段起止 HH:MM（默认 09:00~18:00） |
| quiet_night_start / quiet_night_end | 夜间段起止 HH:MM（默认 22:00~09:00，跨天） |
| quiet_dates | 点选的全天静默日映射，如 `{"2026-08-18":"full"}` |
| school_day_auto_quiet | 上学日自动静默开关 |
| student_mode | 学生模式开关 |
| date_quiet_enabled | 日期静默总开关 |

真实运行数据（`formula.json`、`state.json`）不要提交到仓库。

## 对外 API（供其他插件/工作流调用）

本插件导出的全部工具由 Operit 框架自动注册，其他插件与工作流可直接调用，前缀为 `on_air:`。

**入门**：先调 `on_air:api_docs`，即可拿到全部工具的完整说明（参数、返回格式、调用示例）。

| 工具 | 功能 | 示例 |
| --- | --- | --- |
| get_xy | 读取当前状态（x、y、冷却、公式） | `on_air:get_xy` |
| compute_y | 按公式计算概率 y | `on_air:compute_y {x:20}` |
| set_x | 手动设置 x | `on_air:set_x {x:5}` |
| increment_x | x 累加 1 | `on_air:increment_x` |
| check_activity | 查用户最近说话时间 | `on_air:check_activity {threshold_minutes:10}` |
| roll_dice | 按 y 为概率掷骰 | `on_air:roll_dice` |
| manual_awake | 手动触发一次唤醒消息 | `on_air:manual_awake` |
| coax | 安抚复位计数并联动温柔巡检 | `on_air:coax` |
| reset_cooldown | 重置/设置冷却 | `on_air:reset_cooldown {minutes:0}` |
| update_formula | 更新公式与配置参数 | `on_air:update_formula {a:0.007}` |
| get_formula | 读取公式配置 | `on_air:get_formula` |
| maybe_awake | 运行态掷骰，命中才发消息 | `on_air:maybe_awake` |
| enter_running | 进入运行态并启动累加 | `on_air:enter_running` |
| api_docs | 返回全部工具的 API 文档 | `on_air:api_docs` |
| check_update | 检查远端是否有新版本（支持 Beta） | `on_air:check_update {force:true}` |
| download_update | 下载最新 .toolpkg 到 Download/Operit | `on_air:download_update {force:true}` |
| get_download_status | 读取下载进度/结果 | `on_air:get_download_status` |
| skip_update | 跳过某个版本 | `on_air:skip_update {version:"2.2.2"}` |
| open_url | 用浏览器打开链接 | `on_air:open_url {url:"https://…"}` |
| get_chats | 列出本机对话（供多选目标对话） | `on_air:get_chats` |
| get_character_cards | 列出本机角色卡（仅工具侧，面板已不再使用） | `on_air:get_character_cards` |

所有工具统一返回 `{success, message, data}`；参数传对象，除标注必填外均可省略。

## 版本规则（SemVer）

版本号采用语义化版本 X.Y.Z，递增规则：

| 改动 | 版本变化 | 示例 |
| --- | --- | --- |
| 小修复（向下兼容的修正） | 修订号 +1 | v1.0.0 → v1.0.1 |
| 新功能/较大改进（向下兼容） | 次版本号 +1，修订号归零 | v1.0.5 → v1.1.0 |
| 大改动（不兼容变更） | 主版本号 +1，后两位归零 | v1.9.2 → v2.0.0 |

测试期版本带 `-beta` 后缀（如 `v1.0.0-beta`），正式版使用不带后缀的版本号。

## 许可

MIT License
