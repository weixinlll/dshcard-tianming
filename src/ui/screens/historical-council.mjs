import { createPlayerIntent } from '../contracts.mjs';
import { createProgressPanel } from '../components/first-week.mjs';

const COUNCIL_CSS = `
.tm-hist {position:relative;min-height:0;flex:1;background-position:center;background-size:cover;overflow:auto;
  color:#f6e6c2;font:16px/1.6 var(--tm-kaiti);padding:clamp(12px,2.3vw,36px) 4vw 68px}
.tm-hist .hc-page {max-width:1440px; margin:auto}
.tm-hist h1,.tm-hist h2,.tm-hist p,.tm-hist h3 {margin:0;color:inherit;line-height:1.55}
.tm-hist button,.tm-hist input {font:inherit;cursor:pointer;border-radius:3px;padding:6px 12px}
.tm-hist button {background:#fff8de69;color:#553215;border:1px solid #a37d47}
.tm-hist button:disabled {opacity:.65;cursor:default}
.tm-hist button:enabled:hover,.tm-hist button[aria-pressed=true],.tm-hist button.hc-seal {background:#882e1e;color:#ffedc4;border-color:#a8723a}
.tm-hist input {min-width:0;border:1px solid #a27e48;background:#fff8e8aa;color:#362411;cursor:text;flex:1}
.tm-hist .hc-mast {display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #c6a97088;padding:0 0 12px}
.hc-emperor,.hc-stats,.hc-tabs,.hc-form {display:flex;align-items:center;gap:10px}
.hc-emperor img {height:65px;width:57px;object-fit:cover;object-position:top;background:#c9ac7b;border:2px solid #b79057;border-radius:50%}
.hc-emperor b {display:block;font:600 24px/1.35 var(--tm-display);letter-spacing:.1em}
.hc-emperor small,.hc-stats span {color:#eed29b;font-size:14px}
.hc-stats {gap:clamp(16px,3vw,52px)}
.hc-stats b {font:600 24px/1.3 var(--tm-display);color:#fff3d4;margin-left:6px}
.hc-layout {display:grid;grid-template-columns:minmax(195px,27%) minmax(0,1fr);gap:1vw;align-items:center;margin-top:clamp(12px,3vh,36px)}
.hc-person {text-align:center;align-self:stretch;display:flex;flex-direction:column;justify-content:flex-end;position:relative}
.hc-person img {width:100%;max-height:62vh;object-fit:contain;object-position:bottom center;filter:drop-shadow(0 4px 25px #130904aa);mask-image:linear-gradient(black 80%,transparent)}
.tm-hist .hc-person h2 {margin-top:-28px;font:600 34px var(--tm-display);letter-spacing:.23em;text-shadow:0 2px 8px #000;z-index:1}
.hc-person small {color:#ebca87;letter-spacing:.14em}
.hc-paper {color:#302115;background-color:#efdfbc;background-size:cover;box-shadow:0 15px 48px #10090399,inset 0 0 0 4px #f3e3c0,inset 0 0 0 5px #a98856;padding:clamp(18px,2.2vw,34px);border:2px solid #80592d}
.hc-paper h1 {font:700 clamp(23px,2.15vw,34px)/1.4 var(--tm-display);margin-bottom:5px;letter-spacing:.03em}
.hc-paper h3 {font:700 18px var(--tm-display);color:#742917}
.hc-paper small {font-size:14px;color:#795434}
.hc-paper p {font-size:clamp(15px,1.17vw,18px);overflow-wrap:anywhere}
.hc-paper .hc-prior {font-size:14px;color:#325949;margin:7px 0}
.hc-tabs {margin:14px 0 8px;flex-wrap:wrap;border-top:1px solid #9c6f3b66;padding-top:10px}
.hc-tabs button {font-weight:700;padding:4px 16px}
.hc-reply {background:#9c6f3b13;border-left:3px solid #924934;padding:7px 13px;max-height:26vh;overflow:auto}
.hc-reply small {display:block;overflow-wrap:anywhere}
.hc-form {margin:10px 0}
.hc-form button {flex-shrink:0}
.hc-options {display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;margin-top:8px}
.hc-options button {text-align:left;line-height:1.55;padding:11px 13px;position:relative}.hc-options button[aria-pressed=true] {outline:3px solid #d69a3a;box-shadow:0 0 0 4px #fff3c444}.hc-step-help {margin:10px 0;padding:9px 12px;border-left:4px solid #a6462b;background:#fff3d266;color:#5d301b;font-weight:700}.hc-choice-action {display:block;margin-top:6px;color:#7b271d;font-size:13px;font-weight:700}
.hc-options small {display:block;font-size:13px;line-height:1.6;color:inherit}
.hc-options .hc-mark {color:#8d2317;font-weight:bold}
.hc-options button:hover .hc-mark,.hc-options button[aria-pressed=true] .hc-mark {color:inherit}
.hc-options button:disabled {border-style:dashed}
.hc-paper .hc-goal {display:block;margin:9px 0 0;font-size:13px}
.hc-log details {margin:10px 0;border-bottom:1px solid #9a7a4c55;padding-bottom:9px}
.hc-log summary {cursor:pointer;font-size:17px;font-weight:bold;color:#78291d}
.hc-log p {margin:6px 0}
.hc-log button {margin-top:10px}
@media(max-width:920px) {
 .tm-hist {padding:12px 14px 86px}
 .hc-layout {grid-template-columns:1fr;gap:0}
 .hc-person {flex-direction:row;align-items:center;justify-content:flex-start;gap:12px}
 .hc-person img {height:96px;width:83px;object-fit:cover;object-position:top}
 .tm-hist .hc-person h2 {margin:0;font-size:24px}
 .hc-stats {gap:12px;flex-wrap:wrap}
 .hc-stats b {font-size:19px}
 .hc-options {grid-template-columns:1fr}
 .hc-tabs {gap:5px}
 .hc-tabs button {padding:4px 10px}
 .hc-form {flex-wrap:wrap}
 .hc-form input {min-width:130px}
}
`;

export function createHistoricalCouncil(React) {
  const h = React.createElement;
  const Progress = createProgressPanel(React);
  return function HistoricalCouncil(props) {
    const { data, busy, resolveAssetUrl, onIntent, onOpenSetup, onOpenAiDispatch } = props;
    const { chapter, calendar, emperorView, meta } = data;
    const [speaker, setSpeaker] = React.useState('');
    const [questions, setQuestions] = React.useState({});
    const [rescripts, setRescripts] = React.useState({});
    const [selection, setSelection] = React.useState('');
    const [reading, setReading] = React.useState(false);
    const person = chapter.actors.find(item => item.id === speaker) || chapter.actors[0];
    const turn = chapter.serial;
    const selected = chapter.choices.find(item => item.id === selection && !item.blocked);
    const last = chapter.decisions.at(-1);
    const exchange = chapter.exchanges.findLast(item => item.turn === turn && item.person === person?.id);
    const archive = reading || !chapter.due;
    const figure = archive || !person ? 'sprite_' + chapter.portrait + '.webp' : person.spriteKey;
    const art = name => resolveAssetUrl(name);
    const seat = meta.scenarioId === 'song_1140' ? 'bg_03_court_palace.jpg' : 'bg_20_wenhua_study.jpg';

    async function ask(event) {
      event.preventDefault();
      if (busy) return;
      const ok = await onIntent(createPlayerIntent('CONSULT_CAMPAIGN', {
        turn, person: person.id, text: questions[person.id] || '',
      }), { sfx: 'scroll' });
      if (ok !== false) setQuestions(old => ({ ...old, [person.id]: '' }));
    }

    function choose(item) {
      if (item.blocked) {
        setSpeaker(item.askPerson);
        setSelection('');
        return;
      }
      setSelection(item.id);
    }

    function seal() {
      if (!selected || busy) return;
      onIntent(createPlayerIntent('SEAL_CAMPAIGN_ORDER', {
        turn, choice: selected.id, rescript: rescripts[selected.id] || '',
      }), { sfx: 'seal', sealText: '御笔亲裁' });
    }

    function log() {
      const entries = chapter.decisions.slice().reverse();
      if (chapter.due) entries.unshift({ turn, title: chapter.topic, date: chapter.date });
      return h('section', { className: 'hc-log' },
        h('h1', null, '御录 · ' + chapter.title),
        !chapter.due && h('p', { className: 'hc-prior' }, '下次呈奏 · ' + chapter.topic),
        chapter.policy && h('p', null, '本季施行 · ' + chapter.policy),
        chapter.lastReport && h('p', null, '月末复命 · ' + chapter.lastReport),
        chapter.appraisal && h('p', null, '史官初评 · ' + chapter.appraisal.join('　')),
        entries.map((entry, index) => {
          const rows = chapter.exchanges.filter(item => item.turn === entry.turn);
          return h('details', { key: entry.turn, open: index === 0 },
            h('summary', null, entry.date + ' · ' + (entry.label || '议而未决')),
            h('p', null, entry.title),
            rows.map((item, i) => h('div', { key: i },
              h('small', null, '朕问「' + item.question + '」'),
              h('p', null, item.name + ' · ' + item.reply))),
            entry.rescript && h('p', null, '朱批「' + entry.rescript + '」'),
            entry.result && h('p', { className: 'hc-prior' }, entry.result),
            entry.effect && h('small', null, [entry.effect, entry.note].filter(Boolean).join(' · ')));
        }),
        h('button', { type: 'button', className: 'hc-seal', disabled: busy, onClick: chapter.due ? () => setReading(false) : props.onCloseCouncil },
          chapter.due ? '回到御前' : '继续理政'));
    }

    function deliberation() {
      return h(React.Fragment, null,
        h('small', null, chapter.date + ' · ' + chapter.closes + ' 月底前可批，逾期留中'),
        h('h1', null, chapter.topic),
        h('div', { className: 'hc-step-help' }, selected ? '第 3 步 · 已选方案。先看下方代价，再点「采纳并核准」完成用印。' : '第 2 步 · 听完回答后，从下方方案中点一项。点中后会出现核对和用印按钮。'),
        last && h('p', { className: 'hc-prior' }, '前旨回报 · ' + last.result),
        h('p', null, chapter.brief),
        person && h(React.Fragment, null,
        h('nav', { className: 'hc-tabs', 'aria-label': '听取奏报' },
          chapter.actors.map(item => h('button', { key: item.id, type: 'button', disabled: busy,
            'aria-pressed': item.id === person.id, onClick: () => setSpeaker(item.id) }, item.name)),
          h('small', null, '余 ' + data.emperorView.energy + ' 精力 · 问话、用印各 1 点')),
        h('div', { className: 'hc-reply', key: person.id + chapter.exchanges.length, 'aria-live': 'polite' },
          exchange && h('small', null, '朕问 · ' + exchange.question),
          h('p', null, exchange?.reply || person.line)),
        h('div', { className: 'hc-step-help' }, exchange ? '第 1 步完成 · 你已经听到回答。还想追问就继续输入，否则直接选择下方方案。' : '第 1 步 · 先问一位大臣，问话不会执行任何政令。'),
        h('form', { className: 'hc-form', onSubmit: ask },
          h('input', { value: questions[person.id] || '', maxLength: 240, disabled: busy,
            'aria-label': '御问', placeholder: '依你看，朕该如何定夺？谁要为此付代价？',
            onChange: e => setQuestions({ ...questions, [person.id]: e.target.value }) }),
          h('button', { type: 'submit', disabled: busy }, busy ? '候奏中…' : (exchange ? '追问' : '问') + person.name))),
        h('h3', null, '第 2 步 · 选择你要采纳的方案'),
        h('div', { className: 'hc-options' }, chapter.choices.map(item => {
          return h('button', { type: 'button', key: item.id, disabled: busy || (!!item.blocked && !item.askPerson),
            'aria-pressed': item.id === selection, onClick: () => choose(item) },
            h('b', null, item.label),
            h('small', null, item.blocked || item.effect),
            !item.blocked && h('span', { className: 'hc-choice-action' }, '点击选择此方案'),
            !item.blocked && item.note && h('small', null, item.note),
            item.id === exchange?.proposal && h('small', { className: 'hc-mark' }, person.name + '请行此议'));
        })),
        selected && h('div', { className: 'hc-form' },
          h('input', { maxLength: 160, value: rescripts[selection] || '', disabled: busy, 'aria-label': '御笔附言',
            placeholder: '可附一句朱批，留在御录供日后追问',
            onChange: e => setRescripts({ ...rescripts, [selection]: e.target.value }) }),
          h('div', { className: 'hc-step-help' }, '第 4 步 · 点击后会弹出代价确认。确认后才扣钱、加粮或改变军心。'),
          h('button', { type: 'button', className: 'hc-seal', disabled: busy, onClick: seal }, '采纳并核准 · ' + selected.label)),
        h('small', { className: 'hc-goal' }, chapter.goal));
    }

    return h(React.Fragment, null,
      h('style', null, COUNCIL_CSS),
      h('section', { className: 'tm-hist', style: {
        backgroundImage: 'linear-gradient(90deg,#100c0877,#120b05bb),url("' + art(seat) + '")',
      } }, h('div', { className: 'hc-page' },
        h('header', { className: 'hc-mast' },
          h('div', { className: 'hc-emperor' },
            h('img', { src: art('sprite_' + chapter.portrait + '.webp'), alt: emperorView.name }),
            h('div', null, h('b', null, calendar.eraName + (calendar.eraYear === 10 ? '十' : calendar.eraYear) + '年 · ' + emperorView.name),
              h('small', null, chapter.seat + ' ｜ ' + chapter.title))),
          h('div', { className: 'hc-stats' }, chapter.stats.map(stat =>
            h('span', { key: stat.name }, stat.name, h('b', null, stat.value), stat.unit)))),
        h('div', { className: 'hc-layout' },
          h('aside', { className: 'hc-person' },
            h('img', { src: art(figure), alt: archive || !person ? emperorView.name : person.name }),
            h('h2', null, archive || !person ? emperorView.name : person.name),
            h('small', null, archive || !person ? '御前纪事' : person.title)),
          h('article', { className: 'hc-paper', style: {
            backgroundImage: 'linear-gradient(#f7ecd0cc,#ebd9b8d9),url("' + art('bg_24_chronicle_xuan_folio.jpg') + '")',
          } }, archive ? log() : deliberation())))),
      h('nav', { className: 'tm-guide-bar', 'aria-label': '御前急奏操作' },
        h('strong', null, chapter.seat),
        h('span', null, chapter.due ? '用印后仍是本周，可先查账、调粮再来。' : '安寝或月结后查看新奏。'),
        h('button', { type: 'button', disabled: busy, onClick: props.onCloseCouncil }, '返回理政'),
        chapter.due && h('button', { type: 'button', onClick: () => setReading(!reading) }, reading ? '回到御前' : '查御录'),
        h('button', { type: 'button', onClick: onOpenAiDispatch }, '对话设置'),
        h('button', { type: 'button', onClick: props.onToggleAudio }, props.audioMuted ? '开声音' : '静音'),
        h(Progress, { busy, GameControls: props.GameControls, revision: props.revision, pendingKind: props.pendingKind,
          onSetup: onOpenSetup, onExit: props.isImmersed ? props.onToggleImmersed : null })));
  };
}
