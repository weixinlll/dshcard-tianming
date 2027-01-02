import { V4_SCREENS } from '../contracts.mjs';
import { orderConfirmation } from './confirm-order.mjs';

const REPLY_INTENTS = new Set([
  'SPEAK_IN_MORNING_COURT', 'CONVENE_COURT_DEBATE', 'AUDIENCE_SPEAK', 'CONSULT_FRONTIER',
  'CONSULT_CAMPAIGN', 'SCENE_INTERACT', 'HAREM_CHAMBER_INTIMATE', 'START_AFTER_COURT_SCENE',
  'INTERVIEW_CANDIDATE',
]);

const INDEPENDENT_ORDERS = new Set([
  'EXECUTE_OPS', 'RESOLVE_MEMORIAL_OPTION', 'RECRUIT_GARRISON_TROOPS', 'TRAIN_EQUIP_GARRISON',
  'LAUNCH_GARRISON_OFFENSIVE', 'WORLD_REGION_ACTION',
]);

export function replyDestination(intent, screen, focus, selection) {
  if (!REPLY_INTENTS.has(intent.kind)) return null;
  const { garrisonId, regionId, subjectId, partnerId, consortId } = intent.payload || {};
  if (intent.kind === 'CONSULT_FRONTIER') {
    focus = { ...focus, openCouncil: true, garrisonId, regionId };
    if (regionId) focus.mapMode = 'world';
  }
  if (subjectId || consortId || partnerId) focus = { ...focus, subjectId: subjectId || consortId || partnerId };
  return { screen, focus, selection, council: intent.kind === 'CONSULT_CAMPAIGN', kind: intent.kind };
}

// The host serializes advances against a revision. Hold one confirmed order locally until
// its predecessor has committed, then compare the terms against the new projection.
export function useReplyDesk(React, props) {
  const { gameId, revision, busy, data, reportError, submit } = props;
  const request = React.useRef(null);
  const [away, setAway] = React.useState(false);
  const [unread, markUnread] = React.useState(null);
  const [queued, setQueued] = React.useState(null);
  const consumed = React.useRef(null);

  function begin(route) {
    request.current = route;
    markUnread(null);
    setAway(false);
  }

  function leave() {
    if (!request.current) return;
    request.current.away = true;
    setAway(true);
  }

  function finish(ok) {
    const route = request.current;
    if (ok && route?.away) markUnread(route);
    if (!ok) setQueued(null);
    request.current = null;
    setAway(false);
    return route?.away;
  }

  function queue(intent, opts, confirm) {
    if (!INDEPENDENT_ORDERS.has(intent.kind)) {
      reportError('正在等回话。此时可查阅各处、批折或安排一道军政命令。');
      return;
    }
    if (queued) {
      reportError('已有一道命令待办，可先撤回。');
      return;
    }
    if (data.emperorView.energy < 1 + (request.current?.cost ?? 1)) {
      reportError('余下的精力已留给这次问话。安寝到下周再办。');
      return;
    }
    const terms = orderConfirmation(intent, data);
    const title = terms?.[0] || opts.sealText || '这道政令';
    const ticket = { intent, opts, title, terms, revision, gameId };
    confirm({
      details: [title, (terms?.[1] || '') + ' 回话送达后执行，另耗 1 点精力。执行前可撤回。', '排在回话之后'],
      resolve: yes => { if (yes) setQueued(ticket); },
    });
  }

  React.useEffect(() => {
    if (!queued || busy || request.current || consumed.current === queued) return;
    consumed.current = queued;
    setQueued(null);
    if (gameId !== queued.gameId || revision !== queued.revision + 1 || props.paused || props.error) {
      reportError('局面已改变，待办命令已撤回。');
      return;
    }
    const terms = orderConfirmation(queued.intent, data);
    if (JSON.stringify(terms) !== JSON.stringify(queued.terms)) {
      reportError('用度或条件已经变化，请重新核准。');
      return;
    }
    submit(queued.intent, queued.opts);
  }, [busy, revision, gameId, queued, away]);

  React.useEffect(() => {
    if (unread && (unread.gameId !== gameId || revision < unread.revision || data.meta.turn !== unread.turn)) {
      markUnread(null);
    }
  }, [gameId, revision, data?.meta?.turn, unread]);

  return { request, begin, leave, finish, away, unread, markUnread, queue, queued, cancel: () => setQueued(null) };
}

export function createReplyTray(React) {
  const h = React.createElement;
  return function ReplyTray({ desk, progress, pending, onLeave, onRead }) {
    const [expanded, setExpanded] = React.useState(false);
    const pane = React.useRef(null);
    const lines = pending && progress?.kind === 'reply' ? progress.lines : [];
    const visible = pending && (!desk.away || expanded);
    React.useEffect(() => {
      if (pane.current) pane.current.scrollTop = pane.current.scrollHeight;
    }, [lines.at(-1)?.text, visible]);
    React.useEffect(() => { if (!pending) setExpanded(false); }, [pending]);
    if (!pending && !desk.unread && !desk.queued) return null;
    return h('aside', { className: 'tm-reply-tray', 'aria-label': '御前传话' },
      h('style', null, `
        .tm-reply-tray{position:absolute;top:12px;right:clamp(14px,6vw,104px);z-index:1800;max-width:min(490px,90vw);padding:9px 13px;border:1px solid #c6a16b;border-radius:5px;color:#fff1cf;background:#281c14f7;box-shadow:0 7px 19px #110b0644;font:15px/1.6 "Microsoft YaHei UI",sans-serif;pointer-events:auto}
        .tm-reply-tray header,.tm-reply-tray footer{display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:space-between}
        .tm-reply-tray button{font:inherit;font-size:14px;padding:3px 9px;border:1px solid #b4935b;color:#ffe8b2;background:#583a22;cursor:pointer}
        .tm-reply-tray article{margin-top:6px;max-height:23vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;padding:8px 11px;color:#342419;background:#f3e6c7}
        .tm-reply-tray footer{margin-top:5px;color:#efce88;font-size:13px}
      `),
      pending && h('header', null,
        h('span', null, (lines.at(-1)?.speaker || '御前') + (lines.at(-1)?.text ? ' · 正在回话' : ' · 候答中…')),
        desk.away
          ? h('button', { type: 'button', onClick: () => setExpanded(!expanded) }, expanded ? '收起' : '看回话')
          : h('button', { type: 'button', 'data-teach': 'away', onClick: onLeave }, '先办别的')),
      visible && lines.some(line => line.text) && h('article', { ref: pane, 'aria-live': 'polite' },
        lines.map(line => line.text && h('div', { key: line.speaker }, h('b', null, line.speaker + '　'), line.text))),
      !pending && desk.unread && h('header', null,
        h('button', { type: 'button', 'data-teach': 'unread', onClick: onRead }, '回话已到 · 查看'),
        h('button', { type: 'button', onClick: () => desk.markUnread(null), 'aria-label': '关闭回话提醒' }, '×')),
      desk.queued && h('footer', null, '待办 · ' + desk.queued.title,
        h('button', { type: 'button', onClick: desk.cancel }, '撤回待办')));
  };
}
