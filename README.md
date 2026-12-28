# 天命·山河

**一款在 DSH Tavern 里玩的皇帝模拟程序卡。** 从岳飞报捷的南宋，到九边欠饷的明末，挑一朝登基。你可以让两位大臣当殿辩一场，也可以散朝后把其中一人叫来，看看他私底下还肯不肯说同样的话。

[下载公开版](https://github.com/weixinlll/dshcard-tianming/releases/latest) · [第一次怎么玩](#第一次怎么玩) · [临朝手册](docs/临朝手册.md) · [本地运行与构建](#本地运行与构建)

![四位皇帝的开局选择，卷轴下方可以另立新朝](docs/images/reigns.jpg)

## 从一件新衣说起

> 「这件新衣，宫里付了三十两。织户收到的，怎么只有七两？」

嘉靖这局，我本来只想去后宫坐坐。翻到沈贵妃的牌子，点开「她的心事」，她拿出了两本账。

| 今夜翻谁的牌 | 沈贵妃的一匹绸，两本账 |
| --- | --- |
| ![翻牌时可选方皇后、沈贵妃或秦淑妃](docs/images/shen-roster.jpg) | ![选择先垫工钱，写下给沈贵妃的嘱咐](docs/images/shen-letter-ordered.jpg) |

我可以先封存宫中采买簿，免得有人改账。可织户还在等米下锅。我从内帑拨了六千两，先垫这批人的工钱，又留了一句话。

> 先把工钱发到织户手里。那二十三两，朕要知道是谁拿了。

![私晤中核对留话、花费和沈贵妃的反应](docs/images/shen-receipt.jpg)

安寝过了一周。再拆沈贵妃的信，上回的嘱咐还在，下面多了一条消息。

> 钱送到了。织户却托人送回一张借据，说采办早逼他们把来年的丝也押了。

![沈贵妃带回借据，信下有两条可以亲批的办法](docs/images/shen-followup.jpg)

**再拨一万二，准织户直接交货？还是停织一季，宫里穿旧衣？** 前者能减少贪腐，让自耕农更拥戴你。后者能让你少操些心，商户却少了生意，各宫也会有怨气。

想自己试这段，在嘉靖开局走「新手入门 → 后宫翻牌」，选沈贵妃，再看「她的心事」。试试先封账，看看下周她带回来什么。

## 今天想当哪位皇帝

四个历史开局都能从第一周自由治国。绍兴、嘉靖、万历各有六道开局急奏，亲批完会收到史官初评。之后仍可按自己的步调施政、过月、跨年。人物与事件按各朝主题编排，嘉靖一朝也会遇到活跃于不同年份的人物。

| 开局 | 坐在御座上的你 | 这局可以试什么 |
| --- | --- | --- |
| [郾城之后](docs/临朝手册.md#郾城之后) | 绍兴 · 赵构 | 岳飞报捷，粮船和百姓挤在一处。问问刘锜，能不能再开一路渡口。 |
| [西苑听政](docs/临朝手册.md#西苑听政) | 嘉靖 · 朱厚熜 | 同一桩改稻为桑，听严世蕃算银子、胡宗宪算粮船，再听海瑞讲田契。 |
| [先生去后](docs/临朝手册.md#先生去后) | 万历 · 朱翊钧 | 张居正病重。河图与旧册差了三百亩，你愿不愿花三万两复勘？ |
| [崇祯危局](docs/临朝手册.md#先看银子从哪儿出) | 崇祯 · 朱由检 | 九边欠饷四十五万。动自己的内帑，还是拿日后的盐引换晋商现银？ |
| 另立新朝 | 自定帝号、年号 | 挑个开局难度，沿用明制经营自己的朝廷。 |

| 绍兴 · 岳飞在等一句话 | 嘉靖 · 海瑞来讲田契 |
| --- | --- |
| ![郾城捷报后的御前奏对](docs/images/song.jpg) | ![海瑞谈浙江改稻为桑](docs/images/hai-rui.jpg) |
| **万历 · 谁来认定灾田** | **崇祯 · 谁来填补亏空** |
| ![万历初年的清丈之争](docs/images/wanli.jpg) | ![查看户部钱粮与财政收支](docs/images/budget.jpg) |

## 第一次怎么玩

1. **导入卡包。** 在 DSH NEXT 启动酒馆，使用 DSH Tavern 3.7.0 或更新版本。导入 `tianming-shanhe.dshcard`，从卡片新开一局进入全屏游戏。默认使用宿主的游戏模型。
2. **只挑一件事。** 第一次推荐选赵构，点「临朝」→「听第一道急奏」。跟着金色光标走。想换条路，点「结束指引」，底栏「新手入门」随时可再打开。
3. **先问，再批。** 选岳飞，问「粮船先走，岸上的百姓怎么办？」听完点一条批法，看清要花的银子和粮食。还没想好就点「返回再想想」，决定了再用印。问一次耗 1 点精力，核对免费，确认用印再耗 1 点。
4. **找回音。** 安寝恢复精力并推进一周，每月四周。看御案有无复奏，月底翻月报。忘了自己答应过什么，去「生平纪年」点开上周的记录。

> **退朝前先把话问完。** 确认退朝就结束本周朝会，回宫仍能批折、召见和调兵。只想查军情，翻完军图直接返回即可。

| 第一次挑一件事 | 光标带你找到可以点的批法 |
| --- | --- |
| ![新手入门的玩法入口](docs/images/first-week.jpg) | ![金色光标指向可选择的批法](docs/images/first-choice.jpg) |

**配图版本**　本文展示 main 分支的本地预览。公开下载页的 v0.4.3 早于这批更新，体验金色光标和新版军图可用随帖新版卡包，或按下方说明自行构建。

## 问过之后，能做什么

### 让说话的人去办差

殿试时，给几位考生出同一道题。「朕只给一半银子，你先办哪件，舍掉哪件？」录用最敢说的那个。下月起，御案腾出位置就有机会收到他的初任请示。找他再问一次，批「半额试办」，等他回来交差。

| 殿试问策 | 选秀面询 |
| --- | --- |
| ![向殿试考生追问具体办法](docs/images/exam.jpg) | ![选秀逐人面询和录用](docs/images/selection.jpg) |

支持常驻人物会话的酒馆会为每个人保留独立会话。录用后再去暖阁或私晤，可以接着聊。两臣辩议另开公开会话。等答话时可以点「先办别的」。

**怎样采纳建议？** 看答话下方的可办事项。急奏里选批法，军图里点「依议下令」，使臣面前点「拟入国书」。AI 可以提议，游戏按你确认的命令扣款、记账和结算。上面沈贵妃的借据来自游戏预设支线，留话由玩家亲自填写。

### 在援兵赶到前守住宁远

打开崇祯的九边军图，点宁远，先看敌压和余粮。敌压达到 75 且没有休兵时有遇袭风险。守城能免袭，屯田能添粮却会抬高敌压，探哨能提高下月战力。想出击要备十日粮。点「核对军令」可以先看结果，确认后本月这处战区就定了。

![崇祯九边军图，点选宁远查看主将、粮草、敌压和可下军令](docs/images/border.jpg)

朝鲜急援要五万两，一个月后抵达，协防三个月。盟约要七万两，两个月后抵达，协防半年。使臣答应得再痛快，也得算上赶路的时间。

| 南宋守江淮 | 嘉靖守东南 |
| --- | --- |
| ![江淮军图与郾城](docs/images/song-border.jpg) | ![东南海防与沿海军镇](docs/images/jiajing-coast.jpg) |
| **万历看蓟门** | **崇祯请外援** |
| ![蓟辽一线的边镇](docs/images/wanli-border.jpg) | ![接见朝鲜使臣，商议援期](docs/images/envoy.jpg) |

### 追一桩案子，看看谁会来找你

崇祯这局，去北镇抚司查周奎。若决定抄没，先看追回的银子抵了多少欠饷。再去见周皇后，点「问问外家的事」。你在公堂上办的是案子，她听到的是娘家的消息。

| 北镇抚司的密档 | 周皇后的回应 |
| --- | --- |
| ![查案后决定抄没或留中](docs/images/case.jpg) | ![私晤周皇后，谈起外家](docs/images/empress.jpg) |
| **月报查钱粮与军情** | **纪年查当时的原话** |
| ![月末收支和使团进展](docs/images/gazette.jpg) | ![按周展开决定与后果](docs/images/journal.jpg) |

想查各朝后续、军令时机、商税到账、旧档续玩或宿主回退，见[临朝手册](docs/临朝手册.md)。

## 本地运行与构建

使用 Node.js 22 或更新版本，推荐 Node.js 24。项目脚本直接使用 Node.js 内置模块，克隆后可直接运行。

~~~bash
git clone https://github.com/weixinlll/dshcard-tianming.git
cd dshcard-tianming
npm run dev
~~~

浏览器打开 [本地预览](http://127.0.0.1:4399) 进入选卷。本文截图来自这个预览，使用本地规则答话。真实模型、常驻人物和宿主进度控件需在酒馆验证。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行全部测试，覆盖剧本、结算、人物、界面和宿主交互 |
| `npm run test:arch` | 检查模块依赖边界 |
| `npm run test:kernel` | 检查回合结算 |
| `npm run sim` | 用三种政略各推演 120 个月，观察长期平衡 |
| `npm run build` | 生成 `dist/tianming-shanhe.dshcard`，供酒馆导入 |

卡包面向 `tavernApi: 8`、`gameMode: 1`。请使用 DSH Tavern 3.7.0 或更新版本，并从人物卡重新开始一局，旧聊天窗口不会自动切换到全屏 gameMode。人物常驻会话使用 `gameModeAgentConversation: 1`。模型访问由宿主提供。

### 从哪里改玩法

| 想改什么 | 代码入口 |
| --- | --- |
| 宋明人物、日期、可选诏令与代价 | [绍兴](src/data/scenarios/shaoxing.mjs) · [嘉靖](src/data/scenarios/jiajing.mjs) · [万历](src/data/scenarios/wanli.mjs) · [崇祯](src/data/scenarios/ming-1627-chongzhen.json) |
| 御前急奏解锁、预览、用印和初评 | [御前急奏规则](src/kernel/historical-campaigns.mjs) · [剧本测试](tests/historical-campaigns.test.mjs) |
| 朝局、时令与次月复奏 | [本朝人物与军镇](src/data/scenarios/reign-profiles.mjs) · [时令结算](src/kernel/reign-calendar.mjs) · [季议](src/data/scenarios/seasonal-councils.mjs) · [复奏](src/ai/reign-petitions.mjs) |
| 人物读到哪些前情、如何提出批法 | [御前奏对](src/ai/historical-audience.mjs) · [AI 对话盲评记录](docs/AI盲评.md) |
| 自由治国的命令与月结 | [命令总线](src/kernel/command-bus.mjs) · [十二步结算](src/kernel/turn-pipeline.mjs) · [九个领域模块](src/domains/) |
| 选卷、奏对、入门指引 | [开局页](src/ui/screens/setup-lobby.mjs) · [御前急奏界面](src/ui/screens/historical-council.mjs) · [入门选项](src/ui/components/first-week.mjs) · [光标定位](src/ui/components/walkthrough.mjs) · [指引内容](src/ui/components/walkthrough-steps.mjs) |
| 四朝军图与国策 | [军图投影和水系](src/ui/map-engine/parchment-renderer.mjs) · [山脉绘制](src/ui/map-engine/frontier-relief.mjs) · [战区结算](src/kernel/frontier.mjs) · [分朝国策](src/data/scenarios/reign-reforms.mjs) |
| 酒馆接入、进度与打包 | [插件入口](src/host/dsh-plugin-index.mjs) · [游戏控制器](src/host/game-mode-controller.mjs) · [构建脚本](build.mjs) |

御前急奏用同一份计算结果展示代价、执行用印和写入御录。调整一道诏令时，可以先在本地预览看增减，再用剧本测试核对下一议与跨年施政。自由治国各领域通过内核协调，模块边界由[架构测试](tests/architecture-boundary.test.mjs)检查。
