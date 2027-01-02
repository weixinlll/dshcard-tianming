import { V4_SCREENS } from '../contracts.mjs';

const FIRST_WEEK_LAYOUT = `
.tm-learn-current{display:flex;align-items:center;gap:10px;font-size:14px;margin:4px 0 14px}
.tm-learn-energy{display:inline-flex;gap:3px}
.tm-learn-energy i{height:14px;width:8px;transform:skew(-12deg);background:#b2a58e}
.tm-learn-energy i.full{background:#216056}
.tm-learn-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.tm-learn-grid button{display:grid;grid-template-columns:1fr auto;align-items:center;gap:1px 6px;padding:8px 13px;
  border:1px solid #a4885c;border-radius:4px;text-align:left;background:#fff6df75;color:#382317;
  font:700 16px/1.45 var(--tm-kaiti);cursor:pointer}
.tm-learn-grid small{font:13px/1.45 var(--tm-ui-font);grid-column:1}
.tm-learn-grid button:after{content:'›';grid-column:2;grid-row:1/3;font-size:23px}
.tm-learn-grid button:hover,.tm-learn-grid button:focus-visible{box-shadow:inset 0 0 0 2px #b79054;background:#fff2d2}
.tm-learn-grid button:first-child{grid-column:1/-1;padding:12px 15px;background:linear-gradient(110deg,#78251d,#973827);color:#fff3d3;font-size:19px}
.tm-learn-grid button:first-child small{color:#ffebbc}
@media(max-width:560px){.tm-learn-grid button{padding:7px;font-size:15px}.tm-learn-grid small{font-size:12px}.tm-learn-current{flex-wrap:wrap}}
@media(max-height:540px){
  .tm-learn-current{margin:0 0 6px;font-size:12px;gap:6px;flex-wrap:wrap}
  .tm-learn-energy i{height:11px;width:6px}
  .tm-learn-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
  .tm-learn-grid button{padding:5px 8px;font-size:13px;line-height:1.28}
  .tm-learn-grid button:first-child{grid-column:span 2;padding:6px 10px;font-size:14.5px}
  .tm-learn-grid small{font-size:11px;line-height:1.25}
  .tm-learn-grid button:after{font-size:18px}
}
`;

export function createFirstWeek(React, Modal) {
  const h = React.createElement;
  return function FirstWeek({ data, onClose, onNavigate, onCouncil, onTour, onOpenJournal, screen, firstOpen }) {
    const { COURT_DEBATE, COURT_SCROLL, JINYIWEI_WEB, MEMORIAL_DESK, STAGE_AUDIENCE, FRONTIER_WAR, INK_MAP, HAREM_JADE, PLUM_REFORM,
      AFTER_COURT, AI_THEATER } = V4_SCREENS;
    const { energy, maxEnergy, courtOpen, weekOfMonth, activeScene } = data.emperorView;
    const ended = courtOpen === false;
    const [more, setMore] = React.useState(false);
    const lessons = [];
    const add = (id, title, hint, destination, focus) => lessons.push({ id, title, hint, destination, focus });
    if (activeScene) {
      add('private', '接着这场对话', '选一句回应或自己写，结束后回宫', AI_THEATER);
    } else {
      if (data.chapter?.due && energy > 0) {
        add('chapter', '听' + (data.chapter.serial === 1 ? '第一道' : '本期') + '急奏', data.chapter.topic + ' · 问大臣 → 选批法 → 核对用印');
      }
      if (energy > 0) {
        if (ended) add('audience', '私下问大臣', '问缺粮，再看怎么办', STAGE_AUDIENCE, { question: '哪一镇最缺粮，救急该如何办？' });
        else add('court', '早朝问策', '听完答复，怎样采纳？', COURT_DEBATE, { courtTab: 'throne' });
        const count = data.courtView.pendingMemorials.length;
        if (count) add('desk', '批一道奏折', '还有 ' + count + ' 折 · 比较得失', MEMORIAL_DESK);
        add('war', '调兵守边', '看军情，问主将，下军令', FRONTIER_WAR);
      }
      add('week', ended ? '安寝到下周' : '退朝与安寝', '每月四周，月末看奏报', ended ? AFTER_COURT : COURT_DEBATE);
      if (energy > 0) {
        add('foreign', '派出使团', '谈条件，写国书，等回报', INK_MAP, { mapMode: 'world' });
        add('palace', '后宫翻牌', '选人、相约、听心事', HAREM_JADE);
      }
      add('budget', '查钱粮', '看税赋上限和军饷', PLUM_REFORM);
    }
    add('journal', '回看这一周', '找原话、用度和结果');
    if (!activeScene && energy > 0) {
      add('exam', '亲试举子', '问策、钦点、等首任请示', COURT_SCROLL);
      add('select', '御苑选秀', '面询人选，册封入宫', HAREM_JADE);
      add('spy', '查官员底细', '立案、查证、处置', JINYIWEI_WEB);
    }
    if (!firstOpen && energy > 0) {
      const here = lessons.find(item => item.destination === screen);
      if (here) lessons.unshift(...lessons.splice(lessons.indexOf(here), 1));
    }
    function start(lesson) {
      onClose();
      if (lesson.id === 'chapter') onCouncil();
      else if (lesson.id === 'journal') onOpenJournal(0);
      else if (lesson.destination !== screen || lesson.id === 'foreign') onNavigate(lesson.destination, lesson.focus);
      onTour(lesson.id);
    }
    const visibleCount = more ? lessons.length : firstOpen ? 5 : 9;
    return h(Modal, {
      open: true, title: firstOpen ? '初次临朝，先做一件事' : '想学哪一件事？',
      subtitle: '选一项，跟着金色光标点。随时可结束指引。', badgeText: '第' + weekOfMonth + '周',
      extraAction: (more || lessons.length > visibleCount) && h('button', {
        type: 'button', className: 'tm-lacquer-btn', onClick: () => setMore(!more), 'aria-expanded': more,
      }, more ? '收起' : '更多玩法 · ' + (lessons.length - visibleCount) + ' 项 ›'),
      primaryLabel: firstOpen ? '自己探索' : '回到游戏', onClose,
    },
    h('style', null, FIRST_WEEK_LAYOUT),
    h('div', { className: 'tm-learn-current' },
      h('span', { className: 'tm-learn-energy', 'aria-hidden': true },
        Array.from({ length: maxEnergy }, (_, i) => h('i', { key: i, className: i < energy ? 'full' : '' }))),
      h('b', null, '精力 ' + energy + '/' + maxEnergy),
      energy ? '会谈 1 点含两次追问，办事另计，查阅免费。' : '安寝到下周即可恢复。'),
    h('div', { className: 'tm-learn-grid' }, lessons.slice(0, visibleCount).map(lesson =>
      h('button', { key: lesson.id, type: 'button', onClick: () => start(lesson) },
        lesson.title, h('small', null, lesson.hint)))));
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
