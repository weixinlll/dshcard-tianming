# 《天命·山河》数值模型公式与纯数据 Schema 规范 (v1.0)

> **核心原则**：所有公式在 `src/domains/*` 中实现为**无状态纯函数**，所有权重系数、基准值与阈值全部抽离至 `src/data/balance/*.config.json`，实现**代码零硬编码**。

---

## 一、六大核心数学模型白盒定义

### 1.1 圣旨执行度与承办人修正模型（`execution.config.json`）
当皇帝颁布一道政令并交由承办大臣 $m$（及对应部院）执行时：
$$\text{MinisterMod}(m) = \text{clamp}\Big( w_{\text{gov}}(G_m - 50) + w_{\text{loy}}(L_m - 50) + w_{\text{int}}(I_m - 50) + w_{\text{dread}}(D_m - 30),\ -0.65,\ +0.50 \Big)$$
其中 $G_m, L_m, I_m, D_m \in [0,100]$ 分别为治政、忠诚、清廉、对皇威畏惧度。

再叠加**朝堂制度摩擦**（内阁票拟是否附议 $\Delta_{\text{cab}}$、受损利益集团朝堂阻力 $R_{\text{strata}}$、考成法加成 $B_{\text{kaocheng}}$）：
$$\text{ExecRate} = \text{clamp}\Big( \text{BaseExec} \times (1 + \text{MinisterMod}(m)) + \Delta_{\text{cab}} - R_{\text{strata}} + B_{\text{kaocheng}},\ 0.05,\ 1.00 \Big)$$
- **资金折损（雁过拔毛）**：若该政令拨付银两 $S$，实际抵达灾区/边镇的有效银两为 $S_{\text{eff}} = S \times \text{ExecRate}$，差额 $S - S_{\text{eff}}$ 按 $(100 - I_m)$ 流入承办官僚与地方贪腐黑洞（并累计该官员可被厂卫查实的贪墨罪证池！）。

### 1.2 户部明暗双账与信息迷雾投影模型（`fiscal.config.json`）
设国家真实库银为 $T_{\text{true}}$，全国综合吏治贪腐度为 $C \in [0, 100]$，厂卫核账覆盖率为 $E_{\text{audit}} \in [0, 1]$：
- **粉饰偏差率**：$\delta_{\text{lie}} = k_{\text{lie}} \cdot \frac{C}{100} \cdot (1 - E_{\text{audit}})$
- **户部奏报账面值**：$T_{\text{reported}} = \text{round}\big( T_{\text{true}} \cdot (1 + \delta_{\text{lie}}) + \text{Bias}_{\text{embezzle}} \big)$
- **风闻区间投影（针对未知流民数、潜伏敌军等隐藏变量 $X_{\text{true}}$）**：
  $$\text{HalfWidth} = X_{\text{true}} \cdot w_0 \cdot \left(1 + \frac{C}{100}\right) \cdot (1 - 0.65 E_{\text{intel}})$$
  使用回合稳定种子噪声偏移中心点，向前端输出 `[lo, hi]`（如「陕北流民：约四万～八万」），同一回合刷新绝不跳数字。

### 1.3 天下六民利益集团与王朝周期律模型（`cliodynamics.config.json`）
对每一阶层 $g \in \{\text{士绅}, \text{自耕农}, \text{盐海商}, \text{军户}, \text{流民}, \text{宗室}\}$：
- **政治声量（Clout）**：
  $$\text{Clout}_g = \frac{P_g \cdot W_g^{\alpha} \cdot M_g}{\sum_k P_k \cdot W_k^{\alpha} \cdot M_k}$$
  其中 $P_g$ 为人口占比，$W_g$ 为人均财富权重，$M_g$ 为制度乘数（如科举制放大士绅 $M_{\text{gentry}}$，开海放大海商 $M_{\text{merchant}}$）。
- **王朝政治压力指数（PSI，Turchin 结构-人口方程离散化）**：
  $$\text{PSI}_{t+1} = \text{clamp}\Big( \underbrace{\beta_1 \frac{P_{\text{vagrant}}}{P_{\text{total}}}}_{\text{民众困顿项 MMP}} + \underbrace{\beta_2 \frac{C_{\text{clan\_stipend}} + R_{\text{gentry\_exempt}}}{Rev_{\text{potential}}}}_{\text{精英与宗禄挤压项 EMP}} + \underbrace{\beta_3 \frac{\text{Arrears} + \text{Debt}}{\max(Rev_{\text{annual}}, 1)}}_{\text{国家财政脆弱项 SFD}} - \gamma \cdot \text{StateCapacity},\ 0,\ 100 \Big)$$
  - $\text{PSI} < 30$：海内承平；$30 \le \text{PSI} < 60$：暗流潜伏（灾年易发小股民变）；$60 \le \text{PSI} < 85$：天下汹汹（大股流寇揭竿）；$\text{PSI} \ge 85$：土崩瓦解危局！

### 1.4 把柄威慑与弹劾反扑模型（`espionage.config.json`）
- 对重臣 $m$ 执行强制动作（强推逆党新法 / 夺职 / 抄家）时，计算**朝堂反弹冲击**：
  $$\text{Backlash} = \text{FactionPower}(m) \cdot \frac{\text{Prestige}_m}{100} \cdot (1 - \text{HookSuppression})$$
  - 无把柄：$\text{HookSuppression} = 0$（硬办首辅将遭满朝清流猛烈反扑，朝稳骤降）；
  - 弱把柄（风闻失职）：$\text{HookSuppression} = 0.45$；
  - **强把柄（铁证贪墨/通虏）**：$\text{HookSuppression} = 0.90$，几乎零反弹一击制敌！

### 1.5 九边漕运粮道与欠饷哗变模型（`military.config.json`）
- 每支边镇驻军 $a$ 每月消耗粮草 $G_{\text{consume}} = \text{Troops}_a \cdot c_{\text{grain}}$，军饷 $S_{\text{wage}} = \text{Troops}_a \cdot c_{\text{silver}}$。
- 漕运补给抵达率：$\eta_{\text{canal}} = \text{clamp}(1 - d_{\text{distance}} \cdot l_0 - \text{BanditDisruption},\ 0.2,\ 1.0)$。
- **哗变风险检定**：当欠饷月数 $U_a \ge 3$ 或存粮天数 $< 15$ 时，每月哗变概率：
  $$P_{\text{mutiny}} = \text{clamp}\big( p_0 (U_a - 2)^2 + p_1 \max(0, 50 - \text{Morale}_a) - p_2 \text{GeneralLoyalty}_a,\ 0,\ 0.85 \big)$$

---

## 二、核心 `WorldState` 模块化切片 Schema 约定

顶层 `WorldState` 严格按 8 个业务域分命名空间切片（每个模块只允许写自己的命名空间切片！）：

```json
{
  "meta": { "schemaVersion": 1, "scenarioId": "ming_1627_chongzhen", "seed": 20261225, "turn": 1, "turnPhase": "court" },
  "calendar": { "dynastyName": "大明", "eraName": "崇祯", "eraYear": 1, "year": 1627, "month": 11, "season": "冬" },
  "emperor": { "name": "朱由检", "templeTitle": null, "age": 18, "health": 82, "energy": 4, "maxEnergy": 4, "prestige": 55, "dread": 35, "ambitionId": "restore_dynasty" },
  "court": {
    "cabinetVsEunuchBalance": 48,
    "offices": { "grand_secretary": "m_han_kuang", "ceremonial_eunuch": "m_wang_tiren", "ministry_revenue": "m_bi_ziyan" },
    "factions": {},
    "ministers": {},
    "pendingMemorials": [],
    "queuedEdicts": []
  },
  "fiscal": {
    "treasuryTrue": 1200000,
    "innerTreasury": 850000,
    "granaryTrue": 3800000,
    "corruptionIndex": 64,
    "levers": { "landTaxRate": 50, "frontierStipendRate": 60, "reliefBudget": 20, "espionageBudget": 35 },
    "reforms": {}
  },
  "strata": {
    "psi": 58,
    "groups": {},
    "provinces": {}
  },
  "espionage": {
    "agentsTotal": 8,
    "agentsActive": 6,
    "auditCoverage": 0.25,
    "missions": [],
    "hooks": {}
  },
  "military": {
    "canalIntegrity": 0.82,
    "garrisons": {},
    "campaigns": [],
    "courierQueue": []
  },
  "diplomacy": {
    "seaBanPolicy": "strict",
    "polities": {}
  },
  "harem": {
    "consorts": {},
    "heirs": [],
    "clanPopulation": 85000,
    "annualClanStipendLoad": 420000
  },
  "chronicle": {
    "entries": [],
    "turnFacts": []
  }
}
```

---

## 三、分阶段迭代开发路线图（Milestones M1–M5）

为了保证每一步都高质、稳定、可验证，严格按以下 5 个里程碑推进：

- **M1 · 立项与确定性内核底座（当前阶段）**：确立四大规格文档、目录隔离红线、纯数据配置表、分流 PRNG、`StateOp` 指令总线、迷雾投影器、12 步回合流水线调度器、不变量守卫与自动化架构边界测试。
- **M2 · 八大业务规则模块纯逻辑实现与百回合平衡跑测**：在不依赖 UI 和 LLM 的纯 Node 环境下实现 8 大业务域规则与双模式剧本包（崇祯元年 + 架空生成器），编写无头模拟测试跑通 120 回合数值平衡。
- **M3 · AI 桥接层与离线/在线双模圣旨解析器**：实现 `StateDigest` 无损压缩编译器、自由圣旨→`StateOp` 翻译与 `Receipt` 预演回执、重臣独立连续会话与史官《起居注》生成器（自带 Mock 离线兜底）。
- **M4 · V4 高定水墨史书全屏 UI 与 10 大界面实现**：搭建宋明宣纸水墨主题库（青绿泼墨 SVG 舆图、刻本双边鱼尾、立轴画卷、算珠拨杆、水墨笔触条、小篆玉玺生成），逐屏还原 10 张 V4 定稿界面，并提供本地浏览器一键预览。
- **M5 · DSH Tavern 舞台无缝借用联调与 `.dshcard` 成品封装**：接入 `ctx.tavern.gameMode` 与 `presentation: 'stage'` 暖阁/后宫舞台借用，完成回退/分叉一致性验收，打包输出正式可导入的 `tianming-shanhe.dshcard`！
