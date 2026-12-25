# 皇帝模拟游戏全品类调研与 DSH Tavern 程序游戏卡设计参考

> **调研与归档日期**：2026-12-25  
> **本地资源根目录**：`D:\皇帝\`（已归档 **17 个开源皇帝/王朝模拟项目** + **7 份 DSH Tavern 官方架构文档**）

---

## 一、皇帝模拟游戏全景图谱（五大流派对比）

| 流派 | 代表作品 | 核心循环 | 数值/机制亮点 | 常见痛点 / 局限 |
|---|---|---|---|---|
| **1. 经典 DOS / Flash 养成派** | 全崴《皇帝》(1995 DOS)、《皇帝成长计划》1/2、《君成录》 | 清晨上朝（六部）→ 晌午/晚间宫城行动点 → 深夜后宫翻牌子 → 月结/年结 → 驾崩评谥号 | 时段行动点分配、六部职权清晰、官员野心/道德/忠诚三元审查、科举刷名臣、后宫位份/子嗣立储、太监试药/微服私访彩蛋 | 后期数值膨胀与重复点击；原版 Flash 已退役，单 `.swf` 常因缺少外部词库而白屏 |
| **2. 传统 PC 硬核策略 & 桌面史诗派** | 《皇帝与社稷》(Steam)、《十字军之王3》、《维多利亚3》、开源《王朝 Dynasty》 | 宏观多维国势/经济/科技/法典/宗室传承 + 长期代际推演 | 20+ 关联国势指标、产业与市场供需、宗禄财政挤压、科举入仕晋升链、朋党京察、嫡长子/代位继承 | 纯数值模拟叙事干瘪，缺少"活人大臣当面博弈"的临场感 |
| **3. 轻度手游 & 互动阅读派** | 《皇帝人生 1/2》、橙光《龙雏》《帝赋》、易次元《临帝阙》《九重宫阙》 | 碎片化批奏折 + 选秀/后宫宫斗 + 子嗣夺嫡 + 史册结语 | 极强的养成爽感与情感羁绊、高自由度立绘/封号自定义、九子夺嫡与蝴蝶效应剧情线 | 朝政大多流于公式化按钮，策略深度有限 |
| **4. 海外极简/高压统治模拟派** | 《王权 Reigns》、《遵命，陛下 Yes, Your Grace》、《苏丹的游戏》 | 卡片二选一 / 王座听政取舍 / 限期销卡高压生存 | **《王权》**：四维"过高或过低皆死"双向钢丝；**《遵命，陛下》**：资源永远稀缺+家事国事撕裂；**《苏丹的游戏》**：7天倒计时+资源拆分+猜疑值高压 | 偏向特定戏剧主题，缺乏中国古代官僚体制与皇权运作的纵深感 |
| **5. AI 原生 / LLM 历史策略派 (2025-2026 爆发)** | Steam《历史模拟器：崇祯》、开源《天宝》《明末力挽狂澜》《天命·崇祯》《Simu-Emperor》 | 看国势/密报 → 召见大臣/廷议 → 自然语言拟旨 → 规则校验/执行度折损 → 月结邸报 | **自然语言圣旨**、大臣独立立场/私心/隐瞒推诿、圣旨出紫禁城打折（执行度）、隐藏数值迷雾、事件记忆贯通 | 商业版"买断+Token内购"引发差评；纯 LLM 直改数值易漂移/幻觉（抄家100万变150万） |

---

## 二、商业标杆深度拆解：Steam《历史模拟器：崇祯》

> 本地详细拆解文档见：`03_多Agent朝堂与内阁协作架构/shanhe_yongzhu/docs/02_历史模拟器崇祯调研.md`  
> 社区 BYOK / 规则修复工具源码见：`02_AI原生与LLM历史策略模拟器/zhuge_chongzhen_mod/`

- **市场验证**：2026 年 5 月上线 Steam，48 元买断 + Token 额度；**次日留存 75.1%，非工作日日均在线约 7 小时**，证明"AI 原生皇帝模拟器"具有极强成瘾性。
- **底层三层推演架构（极具参考价值）**：
  1. **状态约束层**：推演必须受当前数值与历史物理法则约束（不能凭空变粮变兵）。
  2. **意图判断层**：面对"修仙/造航母"等整活圣旨不硬拒绝，而是按现实阻力推演出"做到一半/走样/执行不下去"。
  3. **故事转数据层**：将推演草案转成结构化数据库工具调用（落库），最终基于真实落库结果撰写推演报告。
  4. **放弃 RAG**：改用「数值区间感知 + 硬阈值触发模块」（例如民心归 0 自动触发投叛感知）。
- **必须避开的 3 个大坑（差评 Top 3）**：
  1. **Token 焦虑**：酒馆卡天然 BYOK（用户自配模型/DSH 高缓存命中），天生解决商业化痛点。
  2. **无确定性骨架导致逻辑漂移**：同一存档抄家金额前后矛盾、官员被罢免却仍保留锦衣卫职位（见 `zhuge_chongzhen_mod` 修复清单）。→ **解法：程序规则层拥有状态，LLM 只提议结构化操作！**
  3. **历史/官制常识出戏**：大臣乱报官职。→ **解法：每次召见注入实时在朝名册（StateDigest）。**

---

## 三、已下载到本地的全部 17 个开源项目清单与试玩/学习指南

### 📁 目录 1：`01_经典Flash复刻与单机网页/`（传统数值、UI 与单文件 HTML 极佳范本）

| 文件夹名 | 项目名 & 源仓库 | 技术栈 | 如何直接游玩/运行 | 最值得抄/借鉴的亮点 |
|---|---|---|---|---|
| `huangdi_flash_web` | **《皇帝成长计划》4399 网页复刻版** (`xvlincaigou/huangdi`) | 原生 JS + Vite + SVG 舆图 | `npm install && npm run dev` | 最纯粹的 Flash 版机制拆解：清晨/晌午/晚/深夜 4 时段、六部考课、皇城 SVG 建筑舆图、`test/sim.js` 无头数值平衡模拟脚本 |
| `chongzhen_empire_elegy` | **《崇祯：帝国挽歌》** (`FanGe-yang/chongzhen-empire-elegy`) | **单文件 HTML (259KB)** + APK | **直接双击 `index.html` 即玩！** | **单文件程序卡神级范本**：本地关键词敕令引擎+可选 AI 语义解析、**0–100% 圣旨执行度**、**户部虚报国库与锦衣卫核查**、廷议两人辩论、35 条史事惯性 |
| `chinese_emperor_html` | **《皇帝模拟器 · 维多利亚3风》** (`Constantin-Chern/Chinese_Emperor`) | **单文件 HTML (475KB)** + Three.js | **直接双击 `index.html` 即玩！** | 宏观经济深度拉满：6 种大宗商品市场、科技树、特许公司、法典、京师陷落迁都、Three.js 3D 紫禁城巡视，源码按模块清晰拆在 `src/js/` |
| `zhen_ji_tianxia` | **《朕的江山·皇帝成长录》** (`plum-221/emperor-simulator`) | 纯 HTML/CSS/JS + **136 张 AI 立绘** | 目录内执行 `python -m http.server 8000` | 零构建纯前端结构 + Web Audio 合成音效 + **全套本地 AI 古风立绘资产**（含皇帝四段年龄立绘、24 妃嫔、100 文武百官） |
| `i_am_the_emperor` | **《我是皇帝》** (`zwl698/I-am-the-emperor`) | Go 后端 + 宫廷风 Web 前端 | 需 Go 环境运行 | 皇子出生→夺嫡→登基完整转换；**御前操作台三大交互小游戏**（兵棋沙盘、三司会审、六部调度）+ 密谋→案卷→舆论连锁闭环 |
| `emperor_simulator_py` | **《中国古代皇帝模拟器》** (`malfoy722-png/emperor-simulator`) | Python 零依赖 + SQLite + LLM | `python game/main.py` | 内含 **68KB 完整《游戏设计文档.md》**！五段日循环（晨间密报→上朝→御书房5精力→用膳→就寝）、7 大帝王志向胜利条件、**威胁"酝酿→准备→执行"三阶段反制**、前朝后宫家族联动 |
| `dynasty_py` | **《王朝 Dynasty》** (`lylelove/Dynasty`) | Python + PySide6 | `pip install -r requirements.txt && python main.py` | **中国古代制度建模天花板**：明制宗藩世袭罔替与宗禄吞噬财政、科举三鼎甲入仕两京十三省 136 府 182 席、朋党同年门生与六年京察、五行灾异谶谣、"史臣曰"编年史生成、12 份模块化设计文档 |

> **关于原版 Flash `.swf`（《皇帝成长计划》初代 / 《君成录》）的说明**：  
> 4399 等平台原版 Flash 链接大多已下架转 H5，且 Flashpoint 全球归档库未直接索引中文《皇帝成长计划》；单 `.swf` 文件常因缺失同目录外部数据文本而白屏。如需体验原汁原味 Flash 玩法，优先试玩已下载的 `huangdi_flash_web` 和 `zhen_ji_tianxia`；若需原版客户端，可在 4399 H5 专区体验官方《皇帝成长计划2》H5 版，或在怀旧站点寻找自带 Flash Projector 独立播放器的《君成录》整合包。

---

### 📁 目录 2：`02_AI原生与LLM历史策略模拟器/`（最贴近 DSH Tavern 的 AI + 规则混合架构）

| 文件夹名 | 项目名 & 源仓库 | 技术栈 | 核心借鉴价值（★★★★★ 重点研读） |
|---|---|---|---|
| `llm_sim_game_template` | **LLM 模拟游戏全栈模板** (`Yi-111-a/llm-sim-game-template`) | Python FastAPI + React + MCP | ★★★★★ **架构教科书**：`WorldState` 唯一真相、LLM 只能提议类型化 `StateOp` 经规则校验、**StateDigest 固定事实摘要**（防模型编造数字）、**隐藏数值风闻区间**（`estimate: [lo, hi]` 随贪腐变宽/随情报收窄）、**驿程延迟**、13 步确定性回合结算流水线 |
| `tianbao_tang_llm_sim` | **《天宝》(安史之乱前夜)** (`Yi-111-a/tianbao`) | 基于上述模板的完整旗舰作 | ★★★★★ 看"写满剧本"的真实体量：20 人物、22 地区、147 事件、185 奏疏、27 政令卡、18 结局、"渔阳鼙鼓"危机计、御案/召对/廷议/拟诏/战局完整交互设计 |
| `ming_salvage_sim` | **《明末力挽狂澜：重生之我是崇祯》** (99★ `wangwei-ying3/ming-salvage-sim`) | Python + Web + DeepSeek | ★★★★★ **高缓存命中 + 官僚博弈典范**：① 承办人百分比修正公式（能力/忠诚/清廉/胆略四维动态折算执行结果）；② 密令暗查（锦衣卫/司礼监跨月查证形成定罪铁证）；③ 记忆 TTL 衰减与推演召回；④ 省级分税源财政与截留；⑤ 后宫选妃+调教写永久记忆 |
| `tianming_chongzhen` | **《天命·崇祯》** (`DXF-roadman/chongzhen-simulator`) | **纯 Node.js (零第三方依赖)** + Web | ★★★★ 极简干净的 JS 规则引擎（`engine.mjs`）+ 自然语言议事转规则事项 + 规划备忘与年度总结，非常适合直接改造为酒馆前端 JS 逻辑 |
| `simu_emperor` | **《皇帝模拟器 Simu-Emperor》** (`ykfnxx/simu-emperor`) | Python FastAPI + React + EventBus | ★★★★ **信息不对称设计**：每个官员由 `soul.md`（性格）+ `data_scope.yaml`（可见数据权限）驱动，实现真正的局部视野、隐瞒灾情与粉饰太平 |
| `the_mandate_chongzhen` | **《崇祯模拟器 TheMandate》** (`esrrhs/TheMandate`) | 纯前端框架 + Go 剧本生成器（已稀疏拉取代码与示例） | ★★★ 极简纯前端文字冒险框架 + 打字机/WebAudio + 大纲树批量生成多分支剧本范式（在线完整版：`esrrhs.github.io/TheMandate`） |
| `zhuge_chongzhen_mod` | **《历史模拟器：崇祯》帝皇版代理工具** (`zhuge886/Zhuge-Cheat-For-Chongzhen`) | JS / Electron | ★★★ 逆向看懂商业版《历史模拟器：崇祯》的多阶段推演链路（草案→落库工具→失败修复→终报）与常见 Bug 规避点 |

---

### 📁 目录 3：`03_多Agent朝堂与内阁协作架构/`

| 文件夹名 | 项目名 & 源仓库 | 核心借鉴价值 |
|---|---|---|
| `danghuangshang` | **《当皇上 × OpenClaw》** (2,716★ `wanikua/danghuangshang`) | 明朝内阁制（司礼监→内阁→六部→都察院）与唐朝三省制（中书→门下→尚书）的角色职责切分与人设提示词模板 |
| `mini_ming_1566` | **《大明王朝1566—上朝系统》** (`RobertAJX/mini-ming`) | 极精简的**双内阁制衡六阶段工作流**（接旨→严嵩出方案 & 徐阶挑刺→交叉审核→票拟呈报→圣裁→三份记忆归档），直接可改造成酒馆里的"廷议辩论"环节！ |
| `shanhe_yongzhu` | **《山河永驻》** (`jdnsjj/shanhe-yongzhu`) | 极规范的纯 TS 领域层（`src/domain/` + zod 协议校验）+ 两京十三省 GeoJSON 地图 + 24 位明末大臣人设 JSON + `docs/02_历史模拟器崇祯调研.md` |

---

### 📁 目录 4：`04_DSH_Tavern参考文档/`

已从 `flizzywine/dsh-tavern` 官方仓库拉取以下 7 份核心开发文档：
- `README.md` / `product-design.md` / `architecture.md`（DSH Tavern 分步生成、缓存架构与定位）
- `tavern-helper-api-coverage.md`（**必读**：共享脚本沙箱 vs 消息 iframe 支持的全部变量、世界书、正则、`xiaobaix-tasks`、`injectPrompts`、`triggerSlash`、`generate` 接口边界）
- `slash-command-compatibility.md`（斜杠命令与管道兼容范围）
- `mod-authoring.md`（**进阶必读**：DSH 专属卡声明模组 `activation: "card"`、`tools.js` 托管变量结算、`mvu-write-gate` 写保护、`hidden(card)` 隐藏真值机制）
- `worldbook-search.md`（世界书动态检索机制）

---

## 四、给你的 DSH Tavern「皇帝模拟程序游戏卡」架构设计建议

结合 **DSH Tavern 的独特优势**（前台只写文学正文 + 后台分步结算 MVU 变量 + 固定模板渲染不掉格式 + 95%+ 缓存命中 + 支持手机扫码游玩），最推荐采用 **「确定性 JS 规则微引擎 + MVU 结构化状态 + AI 朝堂/后宫叙事」** 的混合程序卡架构：

### 1. 选型：三条实现路线怎么选？

| 路线 | 技术形态 | 优点 | 适合程度 |
|---|---|---|---|
| **路线 A（推荐起步）：ST/DSH 双端通用 MVU + 前端交互面板卡** | `.png`/`.json` V2/V3 卡片 + 世界书（官制/人物/事件库）+ 共享脚本（JS 规则结算 + `xiaobaix-tasks` `after_ai`/`chat_changed`）+ 消息 iframe 古风仪表盘 UI | 兼容 SillyTavern 与 DSH Tavern，玩家导入即玩；HTML/JS 状态面板（奏折/舆图/六部/后宫/皇嗣）视觉冲击力极强 | ★★★★★ **最推荐** |
| **路线 B（极稳防漂移）：JS 规则引擎主算 + AI 只输出意图标签/对话** | 沿用路线 A，但**钱粮收支、兵力、执行度、灾异掷骰、寿命、怀孕**全由共享脚本里的 JS 纯函数算完写进 `/stat_data`，AI 绝不算加减法 | 彻底杜绝 LLM 算术幻觉与数值崩坏；响应快、省 Token | ★★★★★ **强烈建议与路线 A 结合** |
| **路线 C（DSH 专属终极形态）：卡声明舞台模组 (`activation: "card"`)** | 利用 DSH Tavern 的 `mod.json` + `tools.js` (`settlement` + `backfill` + `variables.owns` + `hidden(card)`) | 原生支持**隐藏真值迷雾**（户部虚报国库时，面板显示 `？？？` 或风闻区间，派锦衣卫核查才揭晓！）+ 后台防越权写保护 | ★★★★ 适合做成 DSH Tavern 旗舰标杆卡 |

### 2. 推荐的核心玩法循环（融合 17 个项目的精华）

采用 **「月度回合 + 四幕切镜」**，兼顾《皇帝成长计划》的爽感与《崇祯模拟器》《天宝》的权谋张力：

1. **【月初 · 晨间密报 & 邸报】**（参考 `emperor_simulator_py` + `ming_salvage_sim`）
   - JS 引擎自动结算上月收支、灾情、边报、后宫孕事，生成固定格式的 **StateDigest** 摘要。
   - 司礼监/锦衣卫呈上 2–3 条密报（情报经费越高越准，否则显示"风闻区间"）。
2. **【上午 · 早朝 / 廷议 / 批红】**（参考 `chongzhen_empire_elegy` + `mini_ming_1566` + `tianbao`）
   - 面板展示 2–3 份核心奏折（含主战/主和、清流/勋贵/阉党双方立场），玩家可直接点击「准奏 / 留中 / 驳回」**或**在聊天框用**自然语言御笔拟旨 / 召对追问**。
   - 引入 **圣旨执行度（0–100%）**：根据承办大臣的 `(能力/忠诚/清廉/胆略)` 与当前皇威/国库动态折算，圣旨出了紫禁城会打折、走样甚至阳奉阴违！
3. **【午后 / 晚间 · 自由行动点 (3–5 点精力)】**（参考 `huangdi_flash_web` + `emperor_simulator_py`）
   - 点击前端宫城舆图 / 功能标签页快速执行（不消耗太多上下文，或触发精致短互动）：
     - **御书房**：人事任免、科举拔擢、密令暗查（锦衣卫核查虚报国库/大臣谋反证据）、反制高威胁权臣（酝酿→准备→执行三阶段）。
     - **六部 / 军务**：调税率、赈灾、征兵练兵、调兵遣将、推行国策。
     - **后宫 / 宗室**：选秀、翻牌子侍寝、赏赐/降位、妃嫔调教（写人物记忆）、皇子教育与立储。
     - **微服 / 修身**：读书/习武/太医院/微服私访触发随机奇遇。
4. **【月末 · 确定性结算 & 史官起居注】**（参考 `dynasty_py` + `llm_sim_game_template`）
   - 触发 JS 规则结算，更新 MVU 变量与危机计（流寇/边患/党争/宗禄），自动记入《起居注》，结局时由 AI 仿《明史》体撰写 **「史臣曰」与庙号谥号**！

### 3. 推荐的 MVU (`/stat_data`) 数据骨架

```json
{
  "calendar": { "dynasty": "大明", "era": "崇祯", "year": 1, "month": 1, "phase": "早朝", "ap": 4 },
  "emperor": { "name": "朱由检", "age": 17, "health": 82, "energy": 80, "prestige": 55, "tyranny": 15, "ambition": "中兴之主" },
  "empire": {
    "treasury_reported": 180,
    "treasury_actual": 125,
    "inner_treasury": 60,
    "grain": 450,
    "people_morale": 48,
    "army_morale": 52,
    "corruption": 68,
    "crises": { "rebellion": 35, "border": 60, "faction_strife": 72 }
  },
  "factions": [
    { "id": "donglin", "name": "东林清流", "power": 55, "attitude": 40 },
    { "id": "eunuch", "name": "内廷司礼监", "power": 35, "attitude": 65 },
    { "id": "military", "name": "边镇勋贵", "power": 45, "attitude": 30 },
    { "id": "consort", "name": "外戚宗室", "power": 30, "attitude": 50 }
  ],
  "ministers": [
    { "id": "m1", "name": "毕自严", "title": "户部尚书", "faction": "donglin", "ability": 82, "loyalty": 78, "integrity": 80, "ambition": 25, "threat_stage": 0 }
  ],
  "harem": [
    { "id": "h1", "name": "周皇后", "rank": "皇后", "favor": 75, "health": 85, "pregnant_months": 0, "family_faction": "consort" }
  ],
  "heirs": [],
  "active_edicts": [
    { "id": "e1", "title": "清查辽饷亏空", "handler": "毕自严", "progress": 30, "exec_rate": 65, "months_left": 2 }
  ],
  "secret_investigations": [],
  "chronicle_recent": []
}
```

### 4. 开发时直接对照抄作业的文件索引

- **写单文件前端 UI & 离线敕令引擎**：看 `01_经典Flash复刻与单机网页/chongzhen_empire_elegy/index.html` 与 `zhen_ji_tianxia/js/ui.js`
- **抄现成的 136 张古风角色立绘（皇帝/百官/妃嫔/皇子）**：看 `01_经典Flash复刻与单机网页/zhen_ji_tianxia/assets/portraits/`
- **设计"晨间密报→上朝→御书房→用膳→就寝"流程 & 威胁反制**：看 `01_经典Flash复刻与单机网页/emperor_simulator_py/游戏设计文档.md`
- **设计圣旨执行修正公式 & 密令暗查 & 记忆衰减**：看 `02_AI原生与LLM历史策略模拟器/ming_salvage_sim/README.md` 与 `ming_sim/`
- **设计确定性结算流水线 & 防数值幻觉（StateDigest / StateOp / 隐藏数值区间）**：看 `02_AI原生与LLM历史策略模拟器/llm_sim_game_template/ARCHITECTURE.md` 与 `tianbao_tang_llm_sim/`
- **设计明清官制、科举、朋党、宗藩、五行灾异、史臣曰文案池**：看 `01_经典Flash复刻与单机网页/dynasty_py/docs/modules/`
- **适配 DSH Tavern 沙箱/MVU/变量/世界书/任务钩子**：看 `04_DSH_Tavern参考文档/tavern-helper-api-coverage.md` 与 `mod-authoring.md`


---

## 五、第二轮扩充归档清单（共 7 大目录、43 个项目/工具，总计 1.58 GB）

### 🆕 新增游戏与玩法机制参考（归档至 `01` / `02` / `03` 目录）
| 目录 & 文件夹 | 项目 | 核心特色与直接用法 |
|---|---|---|
| `01.../emperor_sim_tw_html` | **《皇帝模擬器》(单档 HTML 繁中)** (`yu-tinglu/emperor-simulator`) | 直接打开 `index.html` 手机/电脑即玩！批奏折、灾异外交、科举、节制边将、死后史官写本纪 |
| `01.../huangdi_eink_lua` | **《皇帝成长计划 · 墨水屏极简版》** (`EEEEr7/huangdi-simulator`) | Lua 实现的一月一回合极简批红/下诏/选秀状态机，适合参考精简数值平衡 |
| `01.../yitongtianxia_emperor` | **《一统天下：皇帝模拟器》** (`hengjian521-droid/yitongtianxia`) | 轻量化单机皇帝模拟脚本 |
| `01.../chongzhen_zhipin_scripts` | **《崇祯直聘》明末官场沉浮模拟器** (`liusu239113/ChongZhenZhiPin`) | Godot 明末官场视角，可提取大量明末官场事件、职官台词与剧情数据结构 |
| `01.../shengguan_tu_qing` | **传统清制《升官图》数字版 JS** (`Tantalus20/shengguan-tu`) | **白丁→科举→州县→六部九卿→内阁三公** 完整古代官职迁转表 + "德才功赃"四彩机制 |
| `01.../reigns_clone_js` | **《王权 Reigns》开源实现** (`Fln1k/Reigns`) | 经典卡片左右滑动 + 四维双向生死平衡机制参考 |
| `01.../arandor_kingdom_js` | **《ARANDOR — Kingdom Chronicle》** | 纯前端 JS 命令行 + 仪表盘王国管理引擎（经济/人口/科技/外交/战争） |
| `01.../late_eastern_han` | **《晚东汉末·三国争霸》** (`CtxPilot/Late-Eastern-Han-Dynasty`) | 古代中国大战略与州郡军事/政务模型 |
| `02.../epochal_laurel_keju_ai` | **《百世流芳 The-Epochal-Laurel》** (`Epawse/The-Epochal-Laurel`) | AI 驱动世代科举 + 家族传承 + 朝堂博弈（Next.js + DeepSeek/Gemini） |
| `03.../lobster_dynasty` | **《龙虾王朝》** (`CaiJichang212/Lobster-Dynasty`) | 朝廷经营 + 三省六部多 Agent 异步任务编排 |

### 🆕 `04_DSH_Tavern参考文档/dsh_examples_and_skills/`（DSH 官方示例与技能包！）
- `examples/airline-mvu/`、`examples/mvu-clock/`、`examples/dshcard-hello/`、`examples/dafeiyu-card/`、`examples/stage-entrance/`：**DSH 官方 MVU 示例卡、时间系统与舞台演出模板**
- `presets/tavern/skills/`：DSH 内置写作、舞台与卡声明模组指南
- `testsets/mvu/`：DSH 官方 MVU 评测集

### 🆕 `05_酒馆程序卡与MVU开发套件/`（写卡、前端 UI、MVU 与打包一条龙）
| 文件夹 | 项目 | 用途 |
|---|---|---|
| `ai4rpg_tavern_cards` | `ai4rpg/tavern-cards` | 含 `tavern-cards` / `tavern-design` / `tavern-ui` 完整写卡规范、MVU 与 PNG/JSON 打包 CLI |
| `sillytavern_card_maker` | `Pra-Moon/sillytavern-card-maker` | 面向 Coding Agent 的酒馆写卡技能包（酒馆助手脚本 + MVU + 交互状态栏 HTML + 创角表单） |
| `tavern_helper_template` | `lide4144/SillyTavern-CharacterCard` | 社区标准酒馆助手前端界面与脚本开发模板 |
| `js_slash_runner` | `N0VI028/JS-Slash-Runner` | 酒馆助手（TavernHelper）官方主仓库，含 `@types/` 全量 TypeScript API 声明 |
| `mvu_helper` | `KritBlade/mvu-helper` | MVU 底层游戏逻辑与状态回显引擎 |
| `mvu_game_maker` | `KritBlade/MVU_Game_Maker` | MVU 持久化状态追踪游戏卡生成器（含 Zod Status Menu） |
| `artific_realm_mvu_card` | `KritBlade/ArtificRealm` | 大型 MVU Zod 模拟生存/养成成品大卡源码（可直接拆解 `CharacterCard/` 与 `src/`） |

### 🆕 `06_中国古代历史数据库与地理素材/`（做皇帝卡直接喂给世界书/JS引擎的原料库）
| 文件夹 | 项目 | 可直接复用的数据资产 |
|---|---|---|
| `chinese_history_db` | `anthonyhann/chinese-history` | 历代皇帝、帝系（前221–1912）、年号、370+ 历史人物与重大事件结构化 JSON/SQLite |
| `china_chronology_cbdb` | `e-cloud/china_chronology` | 基于哈佛/中研院/北大 **CBDB** 的中国历代纪年、公历年份与天干地支互转库 |
| `ancient_chinese_ner_ming_qing` | `jacobvsdanniel/ancient_chinese_NER` | 《明实录》《大明会典》《明史》《清实录》人名/地名/机关/职官词库 |
| `chinese_names_corpus` | `wainshine/Chinese-Names-Corpus` | **25 万条中国古代人名语料库** + 诗词成语取名表（生成随机名臣、秀女、皇嗣） |
| `geojson_map_china` | `longwosion/geojson-map-china` | 中国全国及省/县级 GeoJSON 地图数据（配合明清两京十三省地图做皇帝舆图交互） |
| `chinese_traditional_colors` & `traditional_colors_css` | `gentpan/chinese-colors` & `SelinLee/traditional-chinese-colors` | **526 个中国传统色** `colors.json` + 带古典诗词考据的 `colors.css` CSS 变量（朱砂、明黄、玄青、宣纸、黛蓝等古风 UI 配色神器） |

### 🆕 `07_Flash怀旧运行工具/`
- 已下载并解压开源 Flash 独立播放器 **[Ruffle v0.8.0](file:///D:/皇帝/07_Flash怀旧运行工具/ruffle-v0.8.0/ruffle.exe)**：如果后续从网盘/老游戏站找到任意 `.swf`（如初代《皇帝成长计划.swf》《君成录.swf》），直接拖进 `ruffle.exe` 即可在 Windows 上本地游玩。
