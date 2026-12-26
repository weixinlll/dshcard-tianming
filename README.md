# 《天命·山河》(dshcard-tianming)

> **DSH Tavern 高上限全屏水墨史书皇帝模拟程序游戏卡**  
> 宋明高定水墨长卷美学 × 史书善本版刻交互 × 四重博弈历史动力学确定性内核

---

## 一、项目定位

**《天命·山河》** 是面向 **DSH Tavern (`tavernApi: 8`)** 构建的全屏程序化皇帝模拟游戏卡（`.dshcard`）：
- **双轨剧本架构**：内置明朝真实历史剧本（如《崇祯元年·戊辰 1627》、万历、嘉靖等）+ 基于明代官制母版的**自定义架空王朝生成器**（自定义国号、年号、庙号、动态篆刻玉玺与疆域种子）。
- **表面极简、内核极深**：摒弃传统 RPG 繁琐表单与廉价弹窗，以**宋明水墨绢本长卷、古籍双栏鱼尾版刻、紫檀算珠、飞白墨迹与朱砂玉玺**承载交互；底层由确定性状态机、信息迷雾投影与历史动力学（Cliodynamics PSI）驱动。
- **全屏舆图 + 舞台无缝借用**：主界面为全屏水墨山河舆图（`presentation: 'stage'`，关闭舞台时自动回退 `'page'` 全屏模式），暖阁召对与金銮廷议无缝借用 DSH Tavern Stage 表现层。
- **四重核心博弈**：
  1. **君臣朝堂博弈**：内阁票拟 vs 司礼监批红、0–100% 政令执行率损耗、六部党争与锦衣卫北镇抚司把柄操弄。
  2. **黎庶天下博弈**：六大社会阶层（士绅、自耕农、盐海商、军户、流民、宗室）势力消长与 Turchin 结构人口压力指数（PSI）王朝周期律。
  3. **后宫宗室博弈**：前朝外戚硬联动、储位之争、宗禄财政黑洞与玉牒礼法。
  4. **九州边疆博弈**：九边烽火、漕运粮道命脉、驿传时滞、朝贡体系与海贸开禁。

---

## 二、五层模块架构

本项目严格遵循 **数据层 / 内核层 / 领域规则层 / AI 桥接层 / 表现与宿主层** 五层单向依赖解耦规范，由 [`tests/architecture-boundary.test.mjs`](./tests/architecture-boundary.test.mjs) 自动静态门禁守护：

```text
Layer 4: UI & Host Wiring   (src/ui/, src/host/)        ── DSH Tavern 插件入口、水墨史书视图与舞台适配
   ↓
Layer 3: AI Ports           (src/ai/)                   ── 结构化叙事导演接口、奏折/廷议润色与容错降级
   ↓
Layer 2: 9 Domain Modules   (src/domains/*)             ── 9 个业务领域（严禁跨领域互相 import！）
   ↓
Layer 1: Deterministic Core (src/kernel/)               ── FNV-1a/Mulberry32 分叉随机数、12步月度结算流水线、
                                                           previewOps/confirmOps 命令总线、Truth→Perceived 迷雾投影
   ↓
Layer 0: Pure Data & Schema (src/data/)                 ── 纯 JSON 数值平衡表、官制母版与剧本包（deepFreeze 不可变）
```

### 九个业务领域（`src/domains/`）
| 领域模块 | 独占状态切片 | 核心职责 |
| :--- | :--- | :--- |
| `emperor-persona` | `emperor` | 时辰与周次、精力、人物记忆、私晤与梦兆伏笔 |
| `calendar-chronicle` | `chronicle` | 纪年节气推进、起居注与本纪史书自动编纂 |
| `court-bureaucracy` | `court` | 内阁票拟、司礼批红、六部考成与政令执行率结算 |
| `fiscal-reforms` | `fiscal` | 户部太仓银/内帑明暗双账、算珠税率与红梅变法国策树 |
| `strata-cliodynamics` | `strata` | 六民生态流转、土地兼并与 PSI 王朝危机动力学 |
| `espionage-hooks` | `espionage` | 厂卫京师暗网、把柄搜集、诏狱审讯与信息迷雾破除 |
| `military-logistics` | `military` | 九边卫所军镇、漕运粮道损耗与战局裁决 |
| `diplomacy-tribute` | `diplomacy` | 外邦朝贡、互市海禁与边疆和战态势 |
| `harem-clan` | `harem` | 六宫位分、皇嗣教养、外戚联动与宗室禄米负担 |

---

## 三、目录结构

```text
.
├── docs/
│   ├── 01_项目立项总纲与核心玩法设计书.md
│   ├── 02_系统总体架构与解耦边界规范.md
│   ├── 03_底层内核过程与12步回合结算流水线.md
│   ├── 04_数值模型公式与纯数据Schema规范.md
│   ├── concept-art-v4/          # 10 张定稿宋明水墨史书高定 UI 概念图
│   └── research/                # 前期皇帝模拟游戏与 ST/DSH 程序卡深度调研报告
├── src/
│   ├── data/                    # Layer 0: 纯数据数值配置与明制母版
│   ├── kernel/                  # Layer 1: 确定性内核、命令总线、迷雾投影与12步流水线
│   ├── domains/                 # Layer 2: 9 个业务领域模块
│   ├── ai/                      # Layer 3: LLM 叙事与结构化意图桥接端口
│   ├── ui/                      # Layer 4a: 水墨史书表现层契约与组件
│   └── host/                    # Layer 4b: DSH Tavern 引擎装配入口
├── tests/
│   ├── architecture-boundary.test.mjs
│   └── kernel-pipeline.test.mjs
└── package.json
```

---

## 四、快速验证与开发

环境要求：**Node.js >= 22.0.0**（零第三方运行时依赖）。

```bash
# 运行全部自动化测试（架构边界静态门禁 + 确定性内核 + 全模块深度博弈 + 全栈E2E自检）
npm test

# 运行 120 月（十年国祚）三路线无头历史动力学平衡推演报告
npm run sim

# 启动本地零依赖独立浏览器水墨史书预览壳 (http://127.0.0.1:4399)
npm run dev

# 一键编译并打包可导入 DSH Tavern 的卡包 (dist/tianming-shanhe.dshcard)
npm run build
```

## 五、上手路径与 AI 对话

进入游戏后，底部的「本页指引」会显示当前最值得处理的一件事，并给出直达按钮。常用路径保持三步以内：

1. **奉天殿**先选「问策」听利弊。需要执行时切到「下旨」，需要两名臣子当面交锋时选「联席问策」。奏对卡片里的「召入暖阁」会把公开发言带进私下追问。
2. **紫禁城**左侧的「今日要务」处理待批奏折、边军告警和本周行程。「故人记忆」可直接密召曾经交谈的人。「生平纪年」把本月决策、朝议、人物记忆和三条治国目标合成一条时间线。
3. **AI 试读**先匿名看甲乙丙丁，再揭晓写法。每个场景可以单独记住偏好，也可以点「用本局模型重评」让当前酒馆模型重新生成并换序评审。

AI 试读提供酒馆直写、角色扮演、场记协作和人物决策四种角度。正式人物会话优先进入 DSH 的常驻角色代理，场记只用于无会话试写，避免幕后调用打断人物记忆。真实 Astra 6.3 盲评记录见 [`docs/AI盲评.md`](./docs/AI盲评.md)。模型调用失败时，底部封驳条会保留上一次行动并提供「重试」，不会要求玩家重新填写问题。

DSH 接入使用稳定的人物代理键、`conversation.title / chapter / opening / compactionPrompt` 和宿主模型 `selection`。暖阁、后宫、宫苑和私晤共用同一人物键，朝议和政令使用逻辑模型，只有通过校验并真正采用的角色回复才调用 `acceptAgent`。这样人物记忆会跟随 DSH 子会话保存，政令抽取不会污染角色历史。
