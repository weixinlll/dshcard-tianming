import { V4_SCREENS, createPlayerIntent, formatSilverWan, computePopularMorale } from '../contracts.mjs';

function courtSubjects(data) {
  const fiscal = data.fiscalView;
  const terms = fiscal.budgetInputs?.collection;
  const cabinet = data.meta.scenarioId === 'song_1140' ? '都堂' : '内阁';
  const fiscalQuestion = {
    song_1140: '军船和商船挤在一处，沿淮的税银还能解来多少？',
    ming_1542_jiajing: '织造说丝价涨了，为什么县里还在催田赋？',
    ming_1582: '先生留下的考成簿，究竟能让州县多交多少田赋？',
    ming_1627_chongzhen: '江南丝行有钱，钞关商税为何收不上来？再加派有用吗？',
  }[data.meta.scenarioId];
  const shortPay = fiscal.levers.frontierStipendRate < 60;
  const weak = Object.values(data.militaryView.garrisons).sort((a, b) => a.supplyDays - b.supplyDays)[0];
  return [
    shortPay ? ['户部 · 缺饷', '军饷只拨到 ' + fiscal.levers.frontierStipendRate + '，本月将添欠',
      '户部、兵部，军饷少拨，本月再欠多少？是恢复足饷还是用内帑还旧欠？'] :
    ['户部 · 欠饷', '积欠 ' + formatSilverWan(fiscal.arrearsReported) + '，内帑存 ' + formatSilverWan(fiscal.innerTreasury),
      '户部、兵部，边军欠饷，先发内帑还是先查实账？各有什么代价？'],
    ['兵部 · 军粮', weak ? weak.name + '余粮 ' + weak.supplyDays + ' 日，军心 ' + weak.morale : '各镇兵粮待核',
      '兵部、户部，' + (weak?.name || '边镇') + '军粮能否撑到援粮抵达？现在要怎么救？'],
    terms && fiscalQuestion ? [cabinet + ' · ' + terms.title, terms.problem, cabinet + '、户部，' + fiscalQuestion] :
    [cabinet + ' · 民生', '民心 ' + computePopularMorale(data.strataView.psiEstimate) + '，太仓报银 ' + formatSilverWan(fiscal.treasuryReported),
      cabinet + '、户部，让流民归农，改田赋与拨银急赈各要什么代价？'],
  ];
}

export function createCourtFloor(React) {
  const h = React.createElement;
  return function CourtFloor({ data, turns, busy, ask, onIntent, onNavigate }) {
    const latest = turns.at(-1);
    const plans = data.courtView.plans || {};
    const [showAgenda, setShowAgenda] = React.useState(false);
    const agenda = !latest || showAgenda;

    function handleQuestion(question, mode) {
      setShowAgenda(false);
      ask(question, mode);
    }
    function action(label, onClick, disabled = false, mark) {
      return h('button', { type: 'button', className: 'tm04-mini-gold-btn', 'data-teach': mark, disabled: busy || disabled, onClick }, label);
    }
    function renderTurn(turn, current) {
      return h('div', { key: turn.id, className: 'tm04-testimony' },
        h('div', { className: 'tm04-emperor-decree' },
          (turn.adopted ? '已准行' : turn.mode === 'decree' ? '宣谕' : '垂询') + ' · ' + turn.emperorSpeech),
        turn.responses.map(reply => h('article', { key: reply.id, className: 'tm04-minister-reply' },
          h('div', { className: 'tm04-minister-reply-head' },
            h('strong', { className: 'tm04-minister-who' }, reply.officeTitle + ' · ' + reply.speaker),
            reply.stance === '据奏册' && h('span', null, '据奏册'),
            current && action('追问代价', () => handleQuestion(reply.speaker + '，方才你说的办法，' +
              (turn.adopted ? '已经办到哪一步，还有什么后患？' : '若拖一个月，谁先受损？'), 'consult')),
            data.courtView.ministers[reply.ministerId] && action('召入暖阁', () => onNavigate(V4_SCREENS.STAGE_AUDIENCE, {
              subjectKind: 'minister', subjectId: reply.ministerId,
              courtQuote: reply.text.slice(0, 160), returnCourt: { courtTab: 'throne' },
            }))),
          h('div', { className: 'tm04-minister-text' }, reply.text))),
        current && !turn.adopted && turn.options?.map(key => {
          const plan = plans[key];
          if (!plan) return null;
          return h('div', { className: 'tm04-choice', key },
            h('span', null, h('strong', null, plan.label + '　'), plan.effect),
            action(plan.blocked || '核准' + plan.label, () => onIntent(createPlayerIntent('MORNING_COURT_ACTION', {
              action: key, debateId: turn.id, terms: plan.effect,
            })), !!plan.blocked, 'adopt'));
        }),
        (turn.adopted || turn.mode === 'decree') && h('div', { className: 'tm04-effect-echo' },
          turn.summaryNote, '　', turn.effectsSummary.join(' · ')));
    }
    return h('div', { className: 'tm04-court-feed', key: (latest?.id || 'agenda') + String(agenda) },
      busy && h('div', { className: 'tm04-busy-pulse' }, '正候回奏，可在「进度与回退」中停止。'),
      latest && h('div', { className: 'tm04-floor-nav' },
        h('strong', null, agenda ? '今日三议' : latest.adopted ? '已办理 · ' + plans[latest.adopted]?.label :
          latest.mode === 'decree' ? '宣谕回执' : '仅问策 · 尚未执行'),
        action(agenda ? '回看答复' : '换个议题', () => setShowAgenda(!agenda), false, !agenda ? 'agenda' : undefined)),
      agenda ? courtSubjects(data).map(([title, detail, question]) =>
        h('div', { key: title, className: 'tm04-choice' },
          h('span', null, h('strong', null, title + '　'), detail),
          action('问' + title.slice(0, 2), () => handleQuestion(question, 'consult'), false, 'question'),
          action('两臣辩议', () => handleQuestion(question, 'council'))))
        : renderTurn(latest, true),
      turns.length > 1 && h('details', { className: 'tm04-past' },
        h('summary', null, '前议 · ' + (turns.length - 1) + ' 则'),
        turns.slice(0, -1).reverse().map(t => renderTurn(t, false))));
  };
}
