# DSH Tavern 高上限「皇帝程序游戏卡（`.dshcard`）」专属资料库总索引

> **总库规模**：`D:\皇帝\` 共 **9 大分类目录 · 59 个项目/套件/数据库 · 19,194 个文件 · 2.35 GB**  
> **核心理念**：跳出传统 SillyTavern“正则+前端 iframe+让 AI 心算 YAML”的低上限天花板，全面拥抱 **DSH Tavern `.dshcard` 宿主级 Node.js 程序引擎 + 全屏/侧栏独立交互 UI + 多常驻子代理（`member`）+ 版本绑定按轮存档（`saveTurnData`）+ 零 EJS 世界书闸门（`registerWorldbookGate`）+ 舞台借用演出**！

---

## 一、DSH Tavern 官方最高上限 `.dshcard` 架构手册与 3 大标杆源码（`04_DSH_Tavern参考文档/`）

### 1. 三大真实 `.dshcard` 标杆源码（按架构复杂度递增）
| 标杆项目 | 本地路径 | 架构模式 | 适合皇帝卡直接复用的核心机制 |
|---|---|---|---|
| **① 官方《林微 v2.0》** (`flizzywine/dshcard-linwei`) | `04_DSH_Tavern参考文档/dshcard_linwei_official/` | **层 2 程序化 MVU + 随卡插件** (`requires.tavernApi: 8`) | `registerMvuController`（DAG/`tick`/`derived`/`modulate`）+ `registerWorldbookGate`（零 EJS 动态开关世界书）+ `registerPlayerAction`（侧栏直控操作转小卡片入流）+ `tavernUi.registerStatusSection` + `node --test` 单测 |
| **② 官方《月下六席·狼人杀》** (`flizzywine/dshcard-werewolf`) | `04_DSH_Tavern参考文档/dshcard_werewolf_official/` | **独立全屏 `gameMode` + 多常驻 NPC 子代理 + 舞台借用** | 独立网页大厅与游戏界面（`registerGameModeView`）+ **5 个独立 NPC 子代理 (`member`)**（可改成**内阁首辅/户部尚书/兵部尚书/司礼监/锦衣卫**独立记忆子代理！）+ 程序 DM 严格控制阶段与合法行动 + **舞台立绘/逐句语音借用** + `build.mjs` 一键打包 `.dshcard` |
| **③ 工业实卡《宝可梦战斗爽》结构参考** | `04_DSH_Tavern参考文档/dshcard_实卡结构参考_宝可梦框架/` | **重型外部引擎 Vendor + 离线大索引 + 独立前端** | `dsh.json` 清单 + 直接 vendor 大型 JS 规则引擎（`battle.mjs`）+ `bridge.mjs`（引擎与聊天/MVU 双向桥接）+ `lore.mjs`（程序化检索 2.9MB `lore-index.json` 零浪费）+ `story-music.mjs`（剧情自动配乐）+ 315KB 独立前端 `client.js` |

### 2. 官方全套插件/程序卡/舞台开发手册（全在本地！）
位于 `04_DSH_Tavern参考文档/dsh_examples_and_skills/`：
- **核心设计规范**：`docs/plugin-design.md`（完整开放层 9 大阶段、`job()` DAG 工作流、`member()` 常驻后台 Agent、`saveTurnData()` 版本绑定按轮存档、回退/分叉自动一致、语音/生图借用）
- **程序化改造指南**：`presets/tavern/skills/adapt-dsht/SKILL.md` 及 `references/`（`architecture-and-hooks.md`、`mvu-format.md`、`dice-rules.md`、`package-and-checklist.md`）
- **原生 `.dshcard` 建卡与舞台**：`presets/tavern/skills/create-dsh-card/SKILL.md` 及 `stage/` 下 40 份立绘/Live2D/配音/BGM/皮肤/导演手册
- **插件完整 API 契约（12 份）**：`presets/tavern/skills/tavern-plugin/references/`
  - `plugin-api-game.md`（`gameMode`、持久成员、交接与恢复）
  - `plugin-api-ui.md`（`registerGameModeView`、`registerPanel`、`openOverlay`、舞台借用）
  - `plugin-api-data.md`（按轮/整局持久化）
  - `plugin-api-prompt.md` & `programmatic-mvu-worldbook.md`（程序化 MVU 控制器与世界书闸门）
  - `plugin-tasks.md`（`job()` 任务编排）
- **官方插件样例**：`examples/tavern-plugin-map/`、`examples/tavern-plugin-phone-call/`、`examples/tavern-plugin-diarist/`、`examples/mvu-clock/`、`examples/dafeiyu-card/`

---

## 二、高上限 P社级大战略引擎 & 真实历史疆域地图（`09_高上限大战略引擎与真实历史疆域/`）

可直接移植进 `.dshcard` 的 Node.js `plugins/` 后端引擎与全屏 Canvas/Leaflet 前端地图：

| 项目文件夹 | 技术栈 | 核心引擎能力（可拆解/移植到皇帝引擎） |
|---|---|---|
| `china_history_map_chgis` | **CHGIS V6 GeoJSON** + Leaflet | **真正的秦汉唐宋明清历代中国历史疆域 GeoJSON 快照**（非现代省界！） |
| `cn_atlas_topojson` | TopoJSON / GeoJSON | 高精度压缩拓扑中国地理底图 |
| `fallowborn_ck_engine` | 零依赖 Vanilla JS | **《十字军之王 CK》风中世纪大战略**：多代宗室血统、封臣效忠、篡位夺权、从底层攀升称帝 |
| `sovereign_geopolitics_ts` | TypeScript + Web Workers | **活世界地缘政治引擎**：地形→人口→多 Agent 贸易→涌现战争与动态外交，带无头 CLI 与确定性日志 |
| `sovereign_gsg_llm` | TypeScript + Web Workers + LLM | Web Workers 后台重算大战略 + LLM 自动生成历史编年史 |
| `realms_of_iron_gsg` | TypeScript | 程序化大战略地图 + 回合制 AI 国家决策 + 多系统事件循环 |
| `rule_the_world_macro_js` | 零框架模块化 JS | 宏观经济、资源开采、军事学说与实时外交状态机 |
| `diplomacy_adjudicator_ts` | TypeScript | **《外交 Diplomacy》同步裁决引擎**（`resolver.js`）：处理多方势力指令、支援、背叛与冲突的严格数学裁决（可做藩镇/列国/朝堂派系同步博弈！） |
| `politic_sim_coalition_js` | JavaScript | **派系联盟博弈论 + 空间投票 + 宏观 ODE 微分方程反馈环**（用于建模东林/阉党/勋贵/清流动态结盟与票拟博弈） |

---

## 三、全库 9 大目录全景地图（`D:\皇帝\`）

| 目录 | 项目数 | 体积 | 核心用途 |
|---|---:|---:|---|
| `01_经典Flash复刻与单机网页` | 15 | 735 MB | 玩法循环灵感：《皇帝成长计划》复刻、《崇祯：帝国挽歌》、《维多利亚3风皇帝模拟》、《朕的江山(136 AI立绘)》、《王朝 Dynasty(明制宗藩/科举/朋党/五行灾异)》、《清制升官图》、《王权》 |
| `02_AI原生与LLM历史策略模拟器` | 8 | 571 MB | **核心引擎范式**：`llm-sim-game-template` + 《天宝》（StateOp/StateDigest/风闻区间/驿程）、《明末力挽狂澜》（承办人四维修正/密令暗查/记忆衰减）、《天命·崇祯》、《Simu-Emperor》（官员局部视野）、《百世流芳》 |
| `03_多Agent朝堂与内阁协作架构` | 4 | 51 MB | 多 Agent 朝议编排：《当皇上》（明朝内阁制/唐朝三省制）、《大明王朝1566》（双内阁交叉审核六阶段）、《山河永驻》（纯 TS 领域层 + Steam 崇祯逐项拆解报告）、《龙虾王朝》 |
| `04_DSH_Tavern参考文档` | 4 套件 + 7 文档 | 108 MB | **DSH `.dshcard` 最高上限核心武器库**：官方全套 Docs + Skills + 3 大真实 `.dshcard` 源码标杆（林微 / 狼人杀 / 宝可梦） |
| `05_酒馆程序卡与MVU开发套件` | 7 | 93 MB | 兼容 ST/MVU 参考工具链：`JS-Slash-Runner`、`ai4rpg/tavern-cards`、`sillytavern-card-maker`、`mvu-helper`、`ArtificRealm` |
| `06_中国古代历史数据库与地理素材` | 9 | 353 MB | **程序引擎直接读取的数据原料**：CHGIS/省县 GeoJSON、`chinese-history-atlas`(13朝133帝930时间线213舆图行军)、`dihao`(秦至清帝王年号庙谥号 JSON)、`chinese-history`、CBDB 纪年干支、明清实录职官、25 万古代人名库、526 中国传统色 JSON/CSS |
| `07_Flash怀旧运行工具` | 1 | 57 MB | Ruffle v0.8.0 独立 Windows Flash 播放器（`ruffle.exe` 已解压） |
| `08_用户下载的ST皇帝模拟卡参考` | 2 (含 4 卡+舆图) | 118 MB | 已解包的《辽宋金元》《元明·山河舆图(+21MB 交互填色地图)》《大辰辰皇 V6》《逍遥皇子模拟器 1.3》及其拆解报告 |
| `09_高上限大战略引擎与真实历史疆域` | 9 | 265 MB | P社级大战略/CK/经济/外交裁决/派系博弈论引擎 + CHGIS V6 真实中国历代疆域地图 |

---

## 四、基于 DSH Tavern 最高上限的「皇帝 `.dshcard`」能力想象空间

有了以上资料，你完全可以把这张皇帝卡做成 **“披着 DSH Tavern 外壳的真正 P社级 + AI 原生朝堂战略游戏”**：
- **Node.js 独立真引擎（0 Token 算账）**：运行省级人口/田赋/盐铁/漕运/军饷/宗禄经济循环、CHGIS 真实历史疆域舆图与驿程行军、外交同步裁决、宗室世系繁衍、科举入仕晋升链、圣旨 0–100% 执行度与户部虚报迷雾。
- **全屏/双栏交互游戏 UI（`registerGameModeView` / `registerPanel`）+ 舞台借用**：左侧/全屏可点击舆图填色、批红奏折、六部调度、后宫宗室树；上朝/召对/后宫互动时无缝切入或借用 DSH 舞台立绘、古风 BGM 与逐句配音！
- **多常驻后台子代理（`member()` + `job()` DAG）**：首辅、户部尚书、兵部尚书、司礼监、锦衣卫各自独立人设、独立私有视野（`data_scope`）与持久记忆，能私下串通、瞒报、党争、密查取证！
- **完美时间线一致性（`saveTurnData`）**：玩家任意回退、重roll、分叉历史时间线，整个帝国的百万人口账本、地图疆域、大臣生死与后宫孕期全部自动回退/分叉同步，零存档错乱！
