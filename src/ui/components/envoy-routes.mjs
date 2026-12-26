// Display the same voyage and terms when composing and when signing a letter.
export function envoyPlan(foreign, target, kind) {
  const node = foreign.worldNodes?.[target?.id];
  const terms = foreign.missionTerms[kind];
  const front = foreign.aidFront || '辽东';
  const months = Math.max(1, Math.min(6, Math.round(terms.distanceMonths || target?.distanceMonths || 1)));
  const profit = node?.expectedReturns?.[kind];
  const guidance = {
    explore: '探明守备，标出相邻航路',
    trade: node?.tradeActive ? '沿现有商路再走一趟' : '开市通商',
    ally: target?.id === 'joseon' ? '协防六个月，' + front + '每月敌压 −5' : '停战结盟，互保通商',
    urgent_aid: '下月起牵制敌军三个月，' + front + '每月敌压 −5。此行不带商队',
    pressure: '递交强硬照会，邦交可能转为敌对',
    subvert: '削弱当地守备 16 点，邦交恶化',
    invade: '断绝贸易，推进战线，进度到 100% 即受降',
    vassalize: '抵达时友好达 45、战线达 75% 或守备不高于 32 才会受封',
    annex: '须已受封为藩属或战线达 75% 才能接管',
  };
  let blocked = '';
  if (node?.warState === 'at_war' && kind === 'trade') blocked = '战时商路已断，先选「结好盟约」停战';
  if (kind === 'annex' && node?.sovereignty === 'ming_protectorate') blocked = '此处已设都护府';
  if (kind === 'vassalize' && ['ming_protectorate', 'ming_vassal'].includes(node?.sovereignty)) blocked = '此地已经归附';
  const income = profit ? '。预计回银 ' + profit + ' 两，抵达次月入账' : '';
  return {
    blocked,
    summary: '即付 ' + terms.defaultCost + ' 两，' + months + ' 个月后抵达。',
    effect: blocked || guidance[kind] + income,
  };
}

const ENVOY_ROUTE_STYLE = `
.wms-region-slip.tm-envoy-routes { width:min(290px,34%); box-sizing:border-box; padding:14px 16px }
.tm-envoy-routes header {display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:10px}
.tm-envoy-routes h3 {color:#701e18;font:700 20px/1.3 "KaiTi",serif;margin:0}
.tm-envoy-routes button {display:block;text-align:left;width:100%;padding:11px 2px;background:none;
  border:0;border-top:1px solid #8b5e324d;color:#462812;cursor:pointer;font:inherit;line-height:1.5}
.tm-envoy-routes button:hover,.tm-envoy-routes button:focus-visible {background:#fff8df99;color:#822821}
.tm-envoy-routes button b {font-size:15px}
.tm-envoy-routes button b:after {content:'›';float:right;color:#7c311e}
.tm-envoy-routes small {display:block;margin-top:4px;color:#5c4630;font-size:13px;line-height:1.5}
.tm-envoy-routes select {font:inherit;font-size:14px;width:100%;margin-top:8px;background:#fff5d77a;
  border:1px solid #916a3d;color:#472c19;padding:6px;cursor:pointer}
.tm-envoy-routes header small {margin:0}
@media(max-width:840px) {
  .wms-region-slip.tm-envoy-routes {width:calc(100% - 30px);left:15px;top:auto;bottom:52px;transform:none;
    padding:9px 12px;max-height:33%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:8px}
  .tm-envoy-routes header {grid-column:1/3; padding:0 0 5px}
  .tm-envoy-routes header small {display:none}
  .tm-envoy-routes select {grid-column:3;grid-row:1;margin:0 0 5px;padding:3px}
  .tm-envoy-routes button {padding:5px 1px}
  .tm-envoy-routes button b {font-size:13px}
  .tm-envoy-routes button small {font-size:12px}
}
`;

export function renderEnvoyRoutes(h, foreign, nodes, drafts, select) {
  const terms = foreign.missionTerms;
  const trips = foreign.expeditions || [];
  const ports = nodes.filter(n => n.layer === 'world').sort((a, b) => a.distanceMonths - b.distanceMonths);
  const available = ports.filter(n => !trips.some(t => t.regionId === n.id));
  const pact = available.find(n => n.id === 'joseon' && n.pactMonths <= n.distanceMonths);
  const profit = port => foreign.worldNodes[port.id]?.expectedReturns?.trade || 0;
  const market = available.filter(n => n.fogLevel === 'known' && n.warState !== 'at_war')
    .sort((a, b) => profit(b) - profit(a))[0];
  const frontier = available.find(n => n.fogLevel === 'rumored') || available.find(n => n.fogLevel === 'fogged');
  const nextTrip = trips.slice().sort((a, b) => a.monthsRemaining - b.monthsRemaining)[0];
  const homebound = nextTrip && ports.find(n => n.id === nextTrip.regionId);
  const route = (port, kind, title, benefit) => {
    const ready = drafts[port.id]?.text;
    const cost = kind ? terms[kind].defaultCost / 10000 + ' 万两 · ' + port.distanceMonths + ' 个月' : '';
    return h('button', { key: port.id, type: 'button', onClick: () => select(port, ready ? null : kind) },
      h('b', null, ready ? '续写国书 · ' + port.shortTitle : title),
      h('small', null, ready ? '保留了上次写下的条件' : [cost, benefit].filter(Boolean).join(' · ')));
  };
  const net = market && profit(market) - terms.trade.defaultCost;
  return h('aside', { className: 'wms-region-slip tm-envoy-routes', 'aria-label': '鸿胪寺使务', 'data-wms-no-drag': 'true' },
    h('style', null, ENVOY_ROUTE_STYLE),
    h('header', null, h('h3', null, '鸿胪寺 · 使务'),
      h('small', null, trips.length ? trips.length + ' 支在途' : '选一事商议')),
    homebound && route(homebound, null, '在途 · ' + homebound.shortTitle,
      terms[nextTrip.missionKind]?.label + '，还有 ' + nextTrip.monthsRemaining + ' 个月抵达'),
    pact && route(pact, 'ally', '请' + (foreign.aidFront === '京西' ? '高丽' : '朝鲜') + '协防' + (foreign.aidFront || '辽东'), '援守半年'),
    market && route(market, 'trade', '赴' + market.shortTitle + (market.tradeActive ? '通商' : '开市'),
      net > 0 ? '预计净得 ' + net + ' 两' : '互通有无'),
    (!homebound || !pact || !market) && frontier && route(frontier, 'explore', '探访' + frontier.shortTitle, '查明守备与航路'),
    h('select', { value: '', 'aria-label': '选择出使地点', onChange: e => {
      const port = ports.find(item => item.id === e.target.value);
      if (port) select(port);
    } },
      h('option', { value: '', disabled: true }, '全部去处 · ' + ports.length + ' 地'),
      ports.map(n => {
        const trip = trips.find(t => t.regionId === n.id);
        const status = trip ? '在途' : drafts[n.id]?.text ? '草稿' : n.fogLevel === 'known' ? '' : '待探';
        return h('option', { key: n.id, value: n.id },
          (n.fogLevel === 'fogged' ? n.shortTitle : n.name) + ' · ' + n.distanceMonths + ' 月' + (status && ' · ' + status));
      })));
}
