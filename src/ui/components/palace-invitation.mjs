import { actionPrice, isOvernight } from '../../kernel/action-cost.mjs';
import { createPlayerIntent } from '../contracts.mjs';

const NIGHT_INVITATION_CSS = `
.tm-night{position:absolute;inset:0;display:grid;place-items:center;z-index:500;background:#100c13ac;backdrop-filter:blur(6px);color:#3a291e;font:16px/1.55 var(--tm-ui-font,"Microsoft YaHei UI",sans-serif)}
.tm-night *{box-sizing:border-box}
.tm-night-sheet{position:relative;width:min(900px,93%);max-height:91%;overflow:auto;padding:clamp(15px,2vw,28px);border:5px double #9c753b;box-shadow:0 16px 65px #090309ad;background-size:100% 100%;overscroll-behavior:contain}
.tm-night header,.tm-night nav,.tm-night footer{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.tm-night header{border-bottom:1px solid #ac8857;padding-bottom:11px}
.tm-night h2,.tm-night h3{font:700 clamp(21px,2vw,29px)/1.3 var(--tm-kaiti,"KaiTi",serif);margin:0 auto 0 0;letter-spacing:.12em}
.tm-night button{font:inherit;font-size:15px;cursor:pointer;border:1px solid #9e7446;border-radius:3px;background:#fff6dc99;color:#563420;line-height:1.4;padding:7px 14px}
.tm-night button:hover:enabled,.tm-night button[aria-pressed=true],.tm-night button.tm-night-confirm{background:#81271f;color:#fff0c9;border-color:#bd8853}
.tm-night button:disabled{opacity:.58;cursor:default}
.tm-night p{margin:9px 0;overflow-wrap:anywhere}
.tm-night small{display:block;font:13px/1.5 "Microsoft YaHei UI",sans-serif}
.tm-night-roster{display:flex;flex-wrap:wrap;gap:14px;padding:23px 0 12px;justify-content:center;perspective:850px}
.tm-night button.tm-tablet{display:flex;position:relative;flex-direction:column;gap:7px;align-items:center;min-width:126px;width:21%;padding:16px 7px 11px;color:#fff1cc;border:4px double #c29a61;box-shadow:0 6px 15px #47210e4d,inset 0 0 24px #160a0680;background:linear-gradient(105deg,#19362f,#325a49 52%,#162d27);border-radius:40% 40% 8px 8px / 11% 11% 8px 8px;animation:tmTablet .45s ease-out backwards}
.tm-night .tm-tablet:hover:enabled{transform:translateY(-4px);background:#773027}
.tm-tablet img{width:90%;height:clamp(105px,22vh,186px);object-fit:cover;object-position:center top;mask-image:linear-gradient(#000 77%,transparent 100%)}
.tm-tablet b{font:700 22px var(--tm-kaiti,"KaiTi",serif);letter-spacing:.16em}
.tm-tablet small{color:#edd09b}
.tm-night-layout{display:grid;grid-template-columns:29% minmax(0,1fr);gap:clamp(12px,2vw,27px);padding-top:17px}
.tm-night-card{background:linear-gradient(#2d4c40,#172e2a);color:#ffe4ae;padding:12px 16px;border:4px double #ba9052;text-align:center;animation:tmTablet .38s ease-out;box-shadow:0 6px 15px #55260745}
.tm-night-card img{display:block;object-fit:cover;object-position:top;width:100%;height:clamp(112px,25vh,238px);mask-image:linear-gradient(#000 73%,transparent)}
.tm-night-card p{font:17px/1.65 var(--tm-kaiti,"KaiTi",serif);text-align:left;color:#fff3d7}
.tm-night nav button{padding:6px 11px}
.tm-night-list{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:12px 0}
.tm-night-list button{padding:9px 5px}
.tm-night .tm-night-letter{padding:8px 13px;background:#fff9e078;border-left:3px solid #913929}
.tm-night .tm-night-letter b{color:#80261c}
.tm-night .tm-night-letter button{display:block;text-align:left;width:100%;margin:7px 0 0}
.tm-night .tm-night-letter summary{cursor:pointer;font-size:14px;color:#245449}
.tm-night input{width:100%;padding:9px 11px;font:inherit;color:#35251c;border:1px solid #a3824e;background:#fff8e6a8}
.tm-night footer{margin-top:12px;justify-content:space-between}
.tm-night .tm-night-confirm{padding:10px 17px;font-weight:bold}
.tm-night .tm-night-cost{font-size:14px;line-height:1.55;color:#6f3421}
@keyframes tmTablet{from{transform:rotateY(-86deg) translateY(9px);opacity:0}to{transform:none;opacity:1}}
@media(max-width:660px){.tm-night-sheet{max-height:95%;width:97%}.tm-night-layout{display:flex;flex-direction:column}.tm-night-card{text-align:left;min-height:90px}.tm-night-card img{float:left;width:74px;height:96px;margin-right:14px}.tm-night-card p{font-size:15px;margin:4px}.tm-night button{padding:7px;font-size:14px}.tm-night .tm-tablet{flex:0 0 42%}.tm-night nav{gap:5px}}
@media(prefers-reduced-motion:reduce){.tm-night .tm-tablet,.tm-night-card{animation:none!important}}
`;

const NIGHT_GROUPS = {
  相伴: ['free', 'stroll', 'music', 'care', 'banquet', 'teach'],
  亲近: ['bedchamber', 'stay', 'pillow_talk', 'wine', 'bathe'],
  藏钩: ['guess'],
};

export function createPalaceInvitation({ React, assetUrl, resolveSprite }) {
  const h = React.createElement;
  return function PalaceInvitation({ data, busy, onIntent, resolveAssetUrl, playSfx, playCue, start, select, onClose }) {
    const roster = Object.values(data.haremView.consorts).filter(c => !c.confined);
    const [id, pick] = React.useState(start.id || null);
    const [tab, open] = React.useState(start.tab || '相伴');
    const [choice, choose] = React.useState(null);
    const [hand, guess] = React.useState('');
    const [notes, write] = React.useState({});
    const sheet = React.useRef(null);
    const person = roster.find(c => c.id === id);
    const night = person?.evening;
    const story = night?.matter;
    const text = notes[id] || '';
    const family = tab === '心事';
    const options = family ? story?.actions || [] : (night?.options || []).filter(item => NIGHT_GROUPS[tab].includes(item.action));
    const suggested = options.find(item => item.favorite && !item.blocked) ||
      options.find(item => !item.blocked && item.action !== 'free') || options[0];
    const current = choice === null && !family ? suggested : options[choice];
    const visit = { kind: 'HAREM_CHAMBER_INTIMATE', payload: { consortId: person?.id, action: current?.action } };
    const { cost } = actionPrice(visit, data.emperorView);
    const canVisit = current && !current.blocked && data.emperorView.energy >= cost &&
      (tab !== '藏钩' || hand) && (current.action !== 'free' || text.trim());
    const art = c => assetUrl(resolveSprite(c), resolveAssetUrl);
    const switchTab = next => {
      open(next);
      choose(null);
      guess('');
    };
    const flip = next => {
      playSfx?.('scroll');
      if (next) playCue?.('flip');
      pick(next?.id || null);
      if (next) select(next.id);
      switchTab(next?.evening?.matter?.stage === 'answer' ? '心事' : '相伴');
      if (sheet.current) sheet.current.scrollTop = 0;
    };
    const draw = () => {
      const deck = roster.filter(c => c.id !== id);
      if (deck.length) flip(deck[Math.floor(Math.random() * deck.length)]);
    };
    const confirm = async () => {
      if (!canVisit || busy) return;
      const ok = await onIntent(createPlayerIntent('HAREM_CHAMBER_INTIMATE', {
        consortId: person.id, action: current.action, playerNote: text.trim(),
        ...(family && { choice, caseKey: story.key }), ...(hand && { hand }),
      }), { sfx: 'lantern', sealText: current.label });
      if (ok !== false) onClose();
    };
    React.useEffect(() => { sheet.current?.focus?.({ preventScroll: true }); }, []);
    return h('div', { className: 'tm-night', role: 'dialog', 'aria-modal': true, 'aria-label': '六宫翻牌',
      onKeyDown: e => { if (e.key === 'Escape' && !busy) onClose(); },
      onClick: e => { if (e.target === e.currentTarget && !busy) onClose(); } },
      h('style', null, NIGHT_INVITATION_CSS),
      h('div', { className: 'tm-night-sheet', tabIndex: -1, ref: sheet, style: {
        backgroundColor: '#f4e5c7',
        backgroundImage: 'linear-gradient(#f8edd9d9,#e9d4b5e8),url("' + assetUrl('bg_24_chronicle_xuan_folio.jpg', resolveAssetUrl) + '")',
      } },
        h('header', null, h('h2', null, person ? '今夜之约' : '今夜翻谁的牌'),
          h('small', null, '余 ' + data.emperorView.energy + ' 精力'),
          person && h('button', { type: 'button', disabled: busy, onClick: () => flip(null) }, '重选'),
          roster.length > (person ? 1 : 0) && h('button', { type: 'button', disabled: busy, onClick: draw }, person ? '换一签' : '随缘抽一签'),
          h('button', { type: 'button', disabled: busy, onClick: onClose }, '回玉牒')),
        !person ? h(React.Fragment, null,
          h('p', null, roster.length ? '点牌看她的邀约，选定后可换人。赴约才花 1 点精力。' : '六宫暂无可翻的牌。可回玉牒解除禁足。'),
          h('div', { className: 'tm-night-roster' }, roster.map((c, index) =>
            h('button', { type: 'button', className: 'tm-tablet', key: c.id, disabled: busy,
              style: { animationDelay: Math.min(index, 5) * 55 + 'ms' }, onClick: () => flip(c) },
              h('img', { src: art(c), alt: '' }), h('b', null, c.name),
              h('small', null, c.evening.relation),
              h('small', null, c.evening.matter?.stage === 'answer' ? '有家书待阅' : c.evening.letter ? '留了一张私笺' :
                c.pregnancyMonths ? '有喜 · 第' + c.pregnancyMonths + '月' : c.evening.options.find(o => o.favorite)?.label || '灯下候话'))))
        ) : h('div', { className: 'tm-night-layout' },
          h('div', { key: id, className: 'tm-night-card' },
            h('img', { src: art(person), alt: '' }), h('h3', null, person.name),
            h('small', null, night.relation + ' · ' + (person.pregnancyMonths ? '喜脉 ' + person.pregnancyMonths + ' 月' : '情愫 ' + person.intimacy)),
            h('p', null, '「' + (night.letter || night.invitation) + '」')),
          h('div', null,
            h('nav', null, [...Object.keys(NIGHT_GROUPS), ...(story ? ['心事'] : [])].map(name =>
              h('button', { key: name, type: 'button', 'aria-pressed': name === tab, disabled: busy, onClick: () => switchTab(name) },
                name === '心事' ? story.stage === 'answer' ? '拆回信' : '她的心事' : name))),
            family && story ? h('div', { className: 'tm-night-letter' },
              h('b', null, story.title),
              story.promise && h('small', null, '你的留话　' + story.promise),
              h('p', null, story.message),
              h('details', { key: story.key }, h('summary', null, '细看缘由'), h('p', null, story.clue)),
              options.map((item, i) => h('button', { type: 'button', key: item.label, disabled: busy || Boolean(item.blocked),
                onClick: () => choose(i), 'aria-pressed': choice === i }, item.label, h('small', null, item.blocked || item.effect))))
            : tab === '藏钩' ? h(React.Fragment, null,
              h('p', null, '她将一枚玉钩藏入掌心，向你伸出两只手。猜中听她说个秘密，猜错要还一句真心话。'),
              h('div', { className: 'tm-night-list' }, ['left', 'right'].map(side => h('button', {
                type: 'button', key: side, 'aria-pressed': hand === side, disabled: busy, onClick: () => guess(side),
              }, side === 'left' ? '猜左手' : '猜右手'))))
            : h('div', { className: 'tm-night-list' }, options.map((item, i) =>
              h('button', { key: item.action, type: 'button', disabled: busy || Boolean(item.blocked),
                'aria-pressed': current === item, onClick: () => choose(i) }, item.label,
                item.favorite && h('small', null, '她偏爱'), item.action === 'teach' && h('small', null, night.child)))),
            !family && current && h('p', { className: 'tm-night-cost' }, current.blocked || current.effect),
            (!family || options.length > 0) && h('input', {
              'data-teach': current?.action === 'free' ? 'note' : undefined, value: text, maxLength: 160, disabled: busy, 'aria-label': '亲口留话',
              placeholder: current?.action === 'free' ? '想去哪儿、做什么？如「陪朕去湖边放盏灯」' : '可再对她说一句…',
              onChange: e => write({ ...notes, [id]: e.target.value }),
            }),
            h('footer', null,
              h('small', null, !cost ? '本次短访已付费' : !data.emperorView.energy ? '精力已尽，安寝至下周' :
                family && story?.stage === 'waiting' ? '也可先陪她做点别的' :
                current?.action === 'free' && !text.trim() ? '写下今晚的约定' :
                family && !current ? '先选处置办法' : tab === '藏钩' ? '猜中再加 4 点情愫' :
                current?.action === 'petition' ? '下周来收回信' : '赴约耗 1 点精力'),
              current && h('button', { type: 'button', className: 'tm-night-confirm', disabled: busy || !canVisit, onClick: confirm },
                busy ? '正在传话…' : family ? '就这样办 · 1 精力' :
                  isOvernight(visit) && data.emperorView.weekOfMonth === 4 ? '留宿并结算本月' : '赴约 · ' + current.label))),
        )));
  };
}
