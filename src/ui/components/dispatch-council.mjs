import { actionPrice, meetingHint } from '../../kernel/action-cost.mjs';
import { weeklyOrderBlocked } from '../../kernel/weekly-actions.mjs';
import { createPlayerIntent } from '../contracts.mjs';

const DISPATCH_STYLE = `
.tm-dispatch {position:fixed;inset:0;z-index:900;display:grid;place-items:center;background:#100f0db0;backdrop-filter:blur(5px);pointer-events:auto}
.tm-dispatch-box {width:min(740px,94vw);max-height:89vh;overflow:auto;box-sizing:border-box;background:linear-gradient(110deg,#e8cf9e,#fff1ce 45%,#f3dfb8);color:#372616;border:5px double #89572a;box-shadow:0 18px 70px #150d08cc;padding:clamp(14px,2vw,26px);text-align:left;font:15px/1.55 "KaiTi",serif}
.tm-dispatch-box header,.tm-dispatch-box form,.tm-dispatch-box nav {display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.tm-dispatch-box header {position:sticky;top:0;z-index:1;background:#faeac7;justify-content:space-between;font-size:22px;border-bottom:1px solid #987341;padding-bottom:8px}
.tm-dispatch-box section {margin:12px 0;line-height:1.65}
.tm-dispatch-box button,.tm-dispatch-box input {background:#fffae999;color:#572d1c;font:inherit;font-size:15px;border:1px solid #9b713d;padding:7px 12px;cursor:pointer;border-radius:3px}
.tm-dispatch-box button:hover,.tm-dispatch-box button[aria-pressed=true],.tm-dispatch-box button[type=submit] {background:#852e24;color:#fff1cc}
.tm-dispatch-box button:disabled {opacity:.55;cursor:default}
.tm-dispatch-box input {flex:1;min-width:8em;cursor:text}
.tm-dispatch-box p {margin:6px 0}
.tm-dispatch-answer {background:#a77e4317;border-left:3px solid #9a462a;padding:10px;overflow-wrap:anywhere}
.tm-dispatch-box .tm-plans {display:grid;grid-template-columns:repeat(auto-fit,minmax(154px,1fr));gap:9px;margin-top:9px}
.tm-dispatch-box .tm-plans button {text-align:left}
.tm-dispatch-box small {display:block;font-size:13px}
.tm-dispatch-box img {float:right;height:112px;width:90px;object-fit:cover;object-position:top;mask-image:linear-gradient(black 78%,transparent)}
`;

export function createDispatchCouncil(React) {
  const h = React.createElement;
  return function DispatchCouncil({ data, garrison, region, onIntent, onClose, onAttack, busy, portrait, onDraft, initialPost, mission }) {
    const front = garrison?.front;
    const id = front ? 'front.' + garrison.id : 'envoy.' + region.id;
    const lines = data.chronicleView.audienceLines.filter(line => line.subjectId === id);
    const last = front && lines.at(-1)?.speaker !== front.name ? null : lines.at(-1);
    const [text, setText] = React.useState('');
    const closeRef = React.useRef(null);
    React.useEffect(() => {
      const button = closeRef.current;
      const previous = button?.getRootNode?.().activeElement;
      button?.focus?.({ preventScroll: true });
      return () => previous?.focus?.({ preventScroll: true });
    }, []);
    const [post, setPost] = React.useState(front?.posts.includes(initialPost) ? initialPost : front?.posts[0]);
    const trip = region && data.diplomacyView.expeditions.find(item => item.regionId === region.id);
    const port = region && data.diplomacyView.worldNodes[region.id];
    const target = data.diplomacyView.aidFront || '辽东';
    const suggestion = front
      ? garrison.lastReport ? '上回军令结果如何，损了多少人？下一步呢？' : '守城还是出击？要多少粮，最怕什么？'
      : trip ? '使团还有多久抵达？上回谈的条件还算数吗？'
      : port.warState === 'at_war' ? '若要停战，你方肯出什么条件？'
      : mission === 'urgent_aid' ? target + '告急，最快何时到防？使费几何，能守几个月？'
      : port.lastReturn && mission !== 'ally' ? '前次使团办成了什么？接下来你方打算如何？'
      : mission === 'ally' && region.id === 'joseon' ? '能否协防' + target + '？能守多久，要朕答应什么？'
      : mission === 'ally' ? '若要缔盟，你方肯出什么条件？'
      : last ? '上回谈的条件还算数吗？' : '若只许先开一处商埠，你方要什么条件？';
    const subject = front ? { garrisonId: garrison.id } : { regionId: region.id };
    const consult = createPlayerIntent('CONSULT_FRONTIER', subject);
    const price = actionPrice(consult, data.emperorView);
    const cannotAsk = Boolean(price.blocked) || data.emperorView.energy < price.cost;
    const ask = async e => {
      e.preventDefault();
      if (busy || cannotAsk) return;
      const ok = await onIntent(createPlayerIntent('CONSULT_FRONTIER', {
        ...subject, text: text.trim() || suggestion,
      }), { sfx: 'scroll' });
      if (ok !== false) setText('');
    };
    const issue = async kind => {
      const op = { type: 'SET_FRONTIER_ORDERS', garrisonId: garrison.id, post, kind };
      const ok = await onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [op] }), { sfx: 'drum' });
      if (ok !== false) onClose();
    };
    const engaged = front && (front.disposition || garrison.lastBattle?.turn === data.meta.turn);
    const previous = last && last.turn !== data.meta.turn;
    const result = previous ? '前次问答 · 可据新报追问'
      : front ? (engaged || last?.adopted ? '本月军令已定' : '仅问策 · 尚未下令')
      : trip ? '使团已启程，抵达后回报' : '仅交涉 · 尚未派遣';
    const proposal = last?.turn === data.meta.turn && !last.adopted && !engaged && !trip ? last?.suggestion : null;
    const proposalBlocked = weeklyOrderBlocked(data, proposal?.ops);
    const adopt = async () => {
      const ok = await onIntent(createPlayerIntent('EXECUTE_OPS', { counselLineId: last.id }), { sfx: 'drum' });
      if (ok !== false) onClose();
    };
    return h('div', { className: 'tm-dispatch', 'data-war-no-drag': 'true', 'data-wms-no-drag': 'true',
      role: 'dialog', 'aria-modal': true, 'aria-label': front ? '边将问策' : '使臣交涉',
      onClick: e => { if (e.target === e.currentTarget) onClose(); },
      onPointerDown: e => e.stopPropagation(), onWheel: e => e.stopPropagation(),
      onKeyDown: e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } } },
      h('style', null, DISPATCH_STYLE),
      h('div', { className: 'tm-dispatch-box' },
        h('header', null, h('strong', null, front ? front.title + ' · ' + front.name : '召见 · ' + region.name + '使臣'),
          h('button', { type: 'button', ref: closeRef, onClick: e => { e.stopPropagation(); onClose(); } }, front ? '回军图' : '回舆图拟国书')),
        portrait && h('img', { src: portrait, alt: '' }),
        front ? h('section', null,
          h('b', null, garrison.name + ' · ' + front.opponent + (front.truce ? '休兵中' : '对峙中')),
          h('p', null, '存粮 ' + garrison.supplyDays + ' 日 · 军心 ' + garrison.morale + ' · 敌压 ' + garrison.enemyPressure),
          h('p', null, garrison.lastReport || '敌压达 75 且未休兵，月末若不守城，可能遭袭折兵。'))
          : h('section', null, h('b', null, trip ? '使团还有 ' + trip.monthsRemaining + ' 月抵达' : '暂无使团在途'),
              h('p', null, data.diplomacyView.worldNodes[region.id].lastActionSummary)),
        last && h('section', { className: 'tm-dispatch-answer', 'aria-live': 'polite' },
          h('small', null, (last.eraLabel || '') + ' · ' + lines.at(-2)?.text),
          h('p', null, last.speaker + '「' + last.text + '」'),
          h('small', null, result),
          front?.scoutWindow && onAttack && h('button', {
            type: 'button', 'data-teach': 'attack', disabled: busy, onClick: async () => {
              if (await onAttack() !== false) onClose();
            },
          }, '核对出击 · 胜率 ' + front.combat.winChance + '%', h('small', null, '哨报仅本月有效 · 耗粮十日')),
          proposal?.ops && h('button', { type: 'button', 'data-teach': 'use-order', disabled: busy || !!proposalBlocked, onClick: adopt },
            (proposalBlocked || '依议下令') + ' · ' + proposal.label, h('small', null, proposal.cost)),
          proposal?.draft && onDraft && h('button', { type: 'button', 'data-teach': 'draft', disabled: busy, onClick: () => onDraft(proposal) },
            '拟入国书 · ' + proposal.label + ' · ' + proposal.cost,
            h('small', null, proposal.draft))),
        h('form', { onSubmit: ask },
          h('input', { value: text, disabled: busy, onChange: e => setText(e.target.value), maxLength: 320,
            placeholder: suggestion, 'aria-label': '御前问策' }),
          h('button', { type: 'submit', 'data-teach': 'ask', disabled: busy || cannotAsk },
            busy ? '候答…' : price.renew ? '续谈' : last ? '追问' : front ? '问策' : '问使臣')),
        !busy && h('small', null, meetingHint(consult, data.emperorView)),
        h('small', null, busy ? '可先返回，答复会记入故人记忆。' : front ? (engaged ? '本月军令已定。可以再问粮饷和战果。' : '可在下方直接选军令。主将有提议时，也可以点「依议下令」。') : '可按提示问使臣。将建议拟入国书，签发后使团才出发。'),
        front && h('section', null,
          h('nav', null, h('strong', null, '本月驻防'), front.posts.map((place, index) => h('button', { key: place,
            type: 'button', disabled: busy || !!engaged, onClick: () => setPost(place), 'aria-pressed': place === post }, place + [' · 宜守', ' · 宜屯', ' · 宜探', ' · 省粮'][index]))),
          engaged ? h('p', null, front.disposition ? garrison.orders.post + ' · 已令' + garrison.orders.label + '，月底回报。' : '本月已出击，下月可再调兵。')
          : h(React.Fragment, null,
              h('p', null, '三选一，确认后本战区本月不能改令或出击。各城共用兵粮。'),
              h('div', { className: 'tm-plans' }, front.plans.filter(plan => plan.post === post)
                .map(({ kind, label, cost, available }) => h('button', { key: kind, type: 'button',
                'data-teach': 'plan', disabled: busy || !available, onClick: () => issue(kind) },
                h('b', null, label + ' · ' + { guard: '防遭袭', farm: '补军粮', scout: '备下月出击' }[kind]),
                h('small', null, available ? cost : '不足八日粮，请先屯田')))))),
      )
    );
  };
}
