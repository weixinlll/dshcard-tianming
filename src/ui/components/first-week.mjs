import { V4_SCREENS } from '../contracts.mjs';

const LESSONS = [
  ['临朝问策', '先听臣子说，再决定做不做', '试问「哪一镇最缺粮？」。问策只听建议，联席可听两位大臣辩议。点核准可看花费，确认用印后才办理。退朝后本周不能再上朝。', V4_SCREENS.COURT_DEBATE, '去问边粮'],
  ['批一份折子', '核对银子从哪里出', '先选一份票拟，对照花费和受益人。有疑问就召见上奏者，回原折还会保留选择。按批红才会执行。', V4_SCREENS.MEMORIAL_DESK, '去看原折'],
  ['看九边', '看敌压、余粮，再问主将', '点宁远，召将问策。每个战区本月只能选一项驻防或出击。守城防袭，屯田增粮，探哨为下月出战做准备。', V4_SCREENS.FRONTIER_WAR, '去看九边'],
  ['见故人', '人物记得你说过什么', '退朝后可面选秀女、殿试选才。面询时追问减半，可多一条试办法。批银后，下月点「复命」听本人交代，再定是否续办。', V4_SCREENS.HAREM_JADE, '去看玉牒'],
  ['安寝与月报', '安寝推进一周，每月四周', '安寝恢复精力。跳过余下周数会直接结算本月。月报中点追问主将或使臣，核对军令与国书是否办妥。', V4_SCREENS.AFTER_COURT, '回宫看要务'],
];

export function createFirstWeek(React, Modal) {
  const h = React.createElement;
  return function FirstWeek({ data, onClose, onNavigate, screen }) {
    const [index, setIndex] = React.useState(0);
    const lessons = [...LESSONS];
    if (data.chapter) {
      const town = data.militaryView.garrisons.liaodong;
      lessons[0] = ['临朝问策', '既可自由治国，也可点御前急奏',
        '御前急奏按时令送到。用印后仍可继续本周理政，银粮和军心与朝廷共用。过期会留中。史事之后每季都有新奏。退朝后本周不能再上朝。',
        V4_SCREENS.COURT_DEBATE, '去问边粮'];
      lessons[2] = ['查军情', town.name + ' · ' + town.front.name, '点' + town.front.posts[0] +
        '问主将。守城防袭，屯田增粮，探哨为下月出战做准备。同一战区每月共用一道军令。',
        V4_SCREENS.FRONTIER_WAR, '去看军图'];
    }
    const [title, heading, text, destination, action] = lessons[index];
    const ended = data.emperorView?.courtOpen === false;
    const atCourt = screen === V4_SCREENS.COURT_DEBATE;
    const visit = () => {
      onClose();
      if (index === 0 && !ended) {
        onNavigate(destination, { question: '如今哪一镇最缺粮？若要救急，先往哪里送？', courtTab: 'throne' });
      } else if (index === 0) {
        onNavigate(V4_SCREENS.STAGE_AUDIENCE, { question: '哪一镇最缺粮，救急该如何办？' });
      } else {
        onNavigate(destination, atCourt ? { returnCourt: {} } : null);
      }
    };
    return h(Modal, {
      open: true, title: '新手入门 · ' + title, badgeText: (index + 1) + ' / ' + LESSONS.length,
      primaryLabel: '回到游戏', onClose,
      extraAction: screen !== V4_SCREENS.AI_THEATER && !(atCourt && index >= 3) &&
        h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: visit }, ended && index === 0 ? '退朝后去暖阁问话' : action),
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
    React.useEffect(() => {
      setOpen(false);
      setSeconds(0);
      if (!busy) return;
      const start = Date.now();
      const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
      return () => clearInterval(timer);
    }, [busy, revision]);
    const actions = {
      CONSULT_CAMPAIGN: '等候奏报', CONSULT_FRONTIER: '等候回话', SPEAK_IN_MORNING_COURT: '百官正在奏对',
      AUDIENCE_SPEAK: '等候回话', END_MONTH: '核算本月收支与军情', SLEEP_END_DAY: '推进时日',
      WORLD_REGION_ACTION: '拟定国书', INTERVIEW_CANDIDATE: '等候应答',
    };
    return h(React.Fragment, null,
      h('button', { type: 'button', 'aria-expanded': open, onClick: () => setOpen(!open) }, '进度与回退'),
      (open || (busy && seconds >= 1)) && h('aside', { className: 'tm-session-tools', 'aria-label': '游戏进度' },
        h('strong', null, busy ? (actions[pendingKind] || '正在处理') + ' · ' + seconds + ' 秒' : '游戏进度'),
        !busy && h('p', null, '返回页面保留决定。回退会还原上一步的时间、政令与对话。'),
        typeof GameControls === 'function' ? h(GameControls) : h('p', null, '请使用酒馆的停止与回退控件。'),
        !busy && onSetup && h('button', { type: 'button', onClick: onSetup }, '回到开局页'),
        onExit && h('button', { type: 'button', onClick: onExit }, '返回酒馆'),
        !busy && h('button', { type: 'button', onClick: () => setOpen(false) }, '关闭')));
  };
}
