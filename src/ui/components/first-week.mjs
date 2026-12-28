import { V4_SCREENS } from '../contracts.mjs';

const LESSONS = [
  ['先做选择', '这是一局长期经营，不需要一次学会全部功能', '每周精力有限。问一次、批一折、下一令或赴一处，各花 1 点。看资料、退朝和结束对话都免费。等回话时点「先办别的」，可继续查阅或安排一道政令。', V4_SCREENS.COURT_DEBATE, '开始第一问'],
  ['听完再决定', '问话只会得到建议，不会自动扣钱', '在早朝点「问一位」，输入「如今哪一处最缺粮？若要救急，先往哪里送？」。听完看回答下方的可办事项，只有点「用印」并确认，政令才会落地。', V4_SCREENS.COURT_DEBATE, '去问大臣'],
  ['批折看回执', '真正改变国库的是批红', '回到理政后点「御案批折」。先看原奏、票拟、花费和受益人。点「批红」会出现确认框，确认后才能扣款。点「返回」只换页面，不会倒退时间。', V4_SCREENS.MEMORIAL_DESK, '去看第一道折子'],
  ['退朝与安寝', '退朝结束本周朝会，安寝推进到下一周', '点「退朝回宫」后，本周不能再次上朝。回宫仍能批折、查账、召见、调兵和外交。点「安寝」推进一周，每月四周，第四周安寝后出现月报。', V4_SCREENS.AFTER_COURT, '去看本周要务'],
  ['看懂月报', '月报是你检查结果的地方', '月报里先看内帑和欠饷，再点「查钱粮」看田赋能收多少。点「追问主将」或「追问使臣」会把执行情况说清楚。想查原话，打开「生平纪年」或「御录」。', V4_SCREENS.VERITABLE_RECORD, '去看本纪'],
  ['调兵守边', '点战区，看本月军情', '敌压达到 75 时，守城可免遭袭。点「核对军令」看预计损益，或点城镇召将。每个战区每月可驻防或出击一次。', V4_SCREENS.FRONTIER_WAR, '去看军图'],
  ['外交要等路程', '国书发出后不会马上生效', '点「山河舆图」切到「坤舆万国」，先问使臣能给什么，再核对盘缠和抵达月份。签发国书才扣银，月报会报告使团是否抵达。', V4_SCREENS.INK_MAP, '去看外交'],
  ['你可以自由治国', '读完后，按自己的顺序安排每周', '现在你已经知道最重要的循环。问话 → 看代价 → 用印 → 退朝 → 安寝 → 月报 → 追问结果。选秀、科举、任免、后宫和微服都可以随时进行。', V4_SCREENS.AFTER_COURT, '回到理政'],
];

export function createFirstWeek(React, Modal) {
  const h = React.createElement;
  return function FirstWeek({ data, onClose, onNavigate, onCouncil, screen }) {
    const [index, setIndex] = React.useState(0);
    const lessons = [...LESSONS];
    if (data.chapter) {
      const town = data.militaryView.garrisons.liaodong;
      const actor = data.chapter.actors[0]?.name;
      if (data.chapter.due && actor) {
        const hear = data.chapter.serial === 1 ? '听第一道急奏' : '听本期急奏';
        lessons[0] = ['御前急奏', data.chapter.topic,
          '点下方「' + hear + '」，再点「问' + actor + '」。他的建议会标在批法上。点选批法，再点「核对用印」查看代价。确认颁诏才执行。问话和用印各花 1 点精力。',
          null, hear];
      }
      lessons[5] = ['调兵守边', town.name + ' · ' + town.front.name, '点「核对军令」看月末结果，或点城镇比较三策。守城防袭，屯田增粮，探哨提高下月出击胜算。每个战区每月可驻防或出击一次。',
        V4_SCREENS.FRONTIER_WAR, '去看军图'];
    }
    const [title, heading, text, destination, action] = lessons[index];
    const ended = data.emperorView?.courtOpen === false;
    const atCourt = screen === V4_SCREENS.COURT_DEBATE;
    const visit = () => {
      onClose();
      if (!destination) return onCouncil();
      if (destination === V4_SCREENS.COURT_DEBATE && !ended) {
        onNavigate(destination, { question: '如今哪一镇最缺粮？若要救急，先往哪里送？', courtTab: 'throne' });
      } else if (destination === V4_SCREENS.COURT_DEBATE) {
        onNavigate(V4_SCREENS.STAGE_AUDIENCE, { question: '哪一镇最缺粮，救急该如何办？' });
      } else if (destination === V4_SCREENS.INK_MAP) {
        onNavigate(destination, { mapMode: 'world' });
      } else {
        onNavigate(destination, atCourt ? { returnCourt: {} } : null);
      }
    };
    return h(Modal, {
      open: true, title: '新手入门 · ' + title, badgeText: (index + 1) + ' / ' + LESSONS.length,
      primaryLabel: '回到游戏', onClose,
      extraAction: screen !== V4_SCREENS.AI_THEATER && !(atCourt && destination === V4_SCREENS.AFTER_COURT) &&
        h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: visit }, ended && destination === V4_SCREENS.COURT_DEBATE ? '退朝后去暖阁问话' : action),
    },
    h('h3', { style: { color: '#7b271d' } }, heading),
    h('p', { style: { lineHeight: 1.85, fontSize: '17px' } }, text),
    h('div', { style: { display: 'flex', gap: '8px', marginTop: '12px' } },
      h('button', { className: 'tm-lacquer-btn', disabled: index === 0, onClick: () => setIndex(index - 1) }, '上一步'),
      index + 1 < LESSONS.length
        ? h('button', { className: 'tm-lacquer-btn', onClick: () => setIndex(index + 1) }, '下一步 · ' + lessons[index + 1][0])
        : h('button', { className: 'tm-lacquer-btn', onClick: onClose }, '读完了')));
  };
}

export function createProgressPanel(React) {
  const h = React.createElement;
  return function ProgressPanel({ busy, GameControls, revision, pendingKind, onExit, onSetup }) {
    const [open, setOpen] = React.useState(false);
    const [seconds, setSeconds] = React.useState(0);
    React.useEffect(() => setOpen(false), [revision]);
    React.useEffect(() => {
      setSeconds(0);
      if (!busy || !open) return;
      const start = Date.now();
      const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
      return () => clearInterval(timer);
    }, [busy, open]);
    const actions = {
      CONSULT_CAMPAIGN: '等候奏报', CONSULT_FRONTIER: '等候回话', SPEAK_IN_MORNING_COURT: '百官正在奏对',
      AUDIENCE_SPEAK: '等候回话', END_MONTH: '核算本月收支与军情', SLEEP_END_DAY: '推进时日',
      WORLD_REGION_ACTION: '拟定国书', INTERVIEW_CANDIDATE: '等候应答',
    };
    return h(React.Fragment, null,
      h('button', { type: 'button', 'aria-expanded': open, onClick: () => setOpen(!open) }, '进度与回退'),
      open && h('aside', { className: 'tm-session-tools', 'aria-label': '游戏进度' },
        h('strong', null, busy ? (actions[pendingKind] || '正在处理') + ' · ' + seconds + ' 秒' : '游戏进度'),
        !busy && h('p', null, '返回页面保留决定。回退会还原上一步的时间、政令与对话。'),
        typeof GameControls === 'function' ? h(GameControls) : h('p', null, '请使用酒馆的停止与回退控件。'),
        !busy && onSetup && h('button', { type: 'button', onClick: onSetup }, '回到开局页'),
        onExit && h('button', { type: 'button', onClick: onExit }, '返回酒馆'),
        !busy && h('button', { type: 'button', onClick: () => setOpen(false) }, '关闭')));
  };
}
