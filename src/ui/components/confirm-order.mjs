// Viewing a dossier and asking a question are reversible. Reserve this prompt for commitments.
export function orderConfirmation({ kind, payload = {} }, data) {
  const { emperorView: emperor, militaryView: military, diplomacyView: foreign } = data;
  if (kind === 'SELECT_SCENARIO' && data.meta.turnPhase !== 'setup') {
    return ['另开新局', '当前朝代的进度将被新朝代替。要保留本局，请先返回并在酒馆中存档。', '确认开新局'];
  }
  if ((kind === 'SET_DAY_PHASE' && emperor.courtOpen && ['after_court', 'midday_rest', 'palace_night'].includes(payload.phase)) ||
      (kind === 'ADVANCE_SHICHEN' && emperor.dayPhase === 'morning_court')) {
    const pending = data.courtView.pendingMemorials.length;
    return ['今日退朝', '本周不能再入奉天殿。' + (pending ? '尚有 ' + pending + ' 份奏折，可回宫在御案续批。' : '') +
      '仍可在暖阁召见大臣。安寝到下周再上朝。', '确认退朝'];
  }
  if (kind === 'START_AFTER_COURT_SCENE' && emperor.courtOpen && payload.venueId !== 'morning_toilette') {
    const venue = emperor.venues.find(item => item.id === payload.venueId);
    return [venue?.title || '移驾', '将结束本周朝会，花费 ' + (venue?.energyCost ?? 1) + ' 点精力。下周可再次上朝。', '确认移驾'];
  }
  if (kind === 'SKIP_COURT_INDULGE') return ['本周罢朝', '本周放弃朝会，连续罢朝会引起朝臣非议。', '确认罢朝'];
  if (kind === 'HAREM_CHAMBER_INTIMATE') {
    const consort = data.haremView.consorts[payload.consortId];
    if (payload.action === 'cold_palace') return [consort.name + ' · 禁足冷宫',
      '撤牌禁足。恩宠 −22、亲密 −16、健康 −6，嫉妒 +18。', '确认禁足'];
    if (payload.action === 'promote') return [consort.name + ' · 晋封',
      '晋升一阶，恩宠 +14、亲密 +6。其余妃嫔嫉妒上升。' + (consort.confined ? '将同时解除禁足。' : ''), '确认晋封'];
  }
  if (kind === 'DELEGATE_COURT_GOVERNANCE' && payload.mode !== 'personal') {
    const official = payload.mode === 'eunuch' ? '司礼监' : '内阁首辅';
    const count = data.courtView.pendingMemorials.filter(item => item.category !== 'first_assignment').length;
    return ['委托' + official + '代批', (payload.handlePendingNow === false ? '' : '即刻代批 ' + count + ' 折。初任请示由你亲批。') +
      (payload.permanent === false ? '仅代行此次。' : '此后每月自动代政，直至收回。'), '确认委政'];
  }
  if (kind === 'END_MONTH') return ['直接结算本月', '当前第 ' + emperor.weekOfMonth +
    ' 周。将跳过本月余下的朝会和宫中活动，结算钱粮、边防和使团进度。', '结算并进入下月'];
  if (kind === 'SLEEP_END_DAY' && emperor.courtOpen) return ['结束本周', '将一并结束本周朝会，安寝后进入下一周。', '确认安寝'];
  if (kind === 'MORNING_COURT_ACTION') {
    const plan = data.courtView.plans[payload.action];
    if (plan) return [plan.label, plan.effect, '确认用印'];
  }
  if (kind === 'FREEFORM_EDICT') return ['颁行手旨', payload.text + '。用印后按朝廷核办结果入账，可能只获部分执行。', '确认颁旨'];
  if (kind === 'LAUNCH_GARRISON_OFFENSIVE') {
    const town = military.garrisons[payload.garrisonId];
    return [town.name + ' · 挥师出击', '消耗 10 日军粮，战斗会有伤亡。本月本战区不能再下驻防令。', '确认出兵'];
  }
  if (kind === 'WORLD_REGION_ACTION') {
    const mission = foreign.missionTerms[payload.missionKind || 'explore'];
    const target = foreign.kunyuWorldMap.nodes.find(region => region.id === payload.regionId);
    if (mission) return [(target?.name || '使团') + ' · ' + mission.label,
      '即付盘缠 ' + mission.defaultCost + ' 两。使团出发后须等回报。' + (payload.prompt || ''), '确认派遣'];
  }
  if (kind === 'EXECUTE_OPS') {
    const line = payload.counselLineId && data.chronicleView.audienceLines.find(row => row.id === payload.counselLineId);
    const offered = line?.suggestion;
    const ops = offered?.ops || payload.ops || [];
    const op = ops.find(item => item.type === 'SET_FRONTIER_ORDERS');
    if (op) {
      const plan = military.garrisons[op.garrisonId].front.plans.find(p => p.post === op.post && p.kind === op.kind);
      if (plan) return [op.post + ' · ' + plan.label, plan.cost + '。下令后本月本战区不能改令或出击。', '确认军令'];
    }
    if (offered) {
      const effects = ops.map(order => {
        if (order.type === 'TRANSFER_INNER_TREASURY') {
          const paid = Math.min(order.amount, data.fiscalView.arrearsReported);
          return '内帑支出 ' + order.amount + ' 两，偿欠 ' + paid + ' 两，余款入太仓';
        }
        if (order.type === 'ALLOCATE_EMERGENCY_SUPPLY') return data.courtView.plans['grain_' + order.garrisonId]?.effect;
        if (order.type === 'TIGHTEN_AUDIT_SWEEP') return data.courtView.plans.audit.effect;
        if (order.type === 'TUTOR_IMPERIAL_HEIR') return '安排东宫经筵，提升皇嗣器识。';
        if (order.type === 'START_REFORM') return '动用太仓经费，启动考成法。';
        if (order.type === 'SET_SEA_BAN_POLICY') return '转为持照通商，改变商路条件。';
        if (order.type === 'DREDGE_GRAND_CANAL') return '提高漕运通畅度，影响送至边镇的军粮。';
        return order.reason;
      }).filter(Boolean);
      return [offered.label, effects.join('。') || offered.cost || line.text, '确认施行'];
    }
  }
  return null;
}

export function createOrderReview(React, Modal) {
  const h = React.createElement;
  return function OrderReview({ request, onFinish }) {
    const [title, impact, confirm] = request.details;
    React.useEffect(() => {
      if (typeof window === 'undefined') return;
      const dismiss = event => { if (event.key === 'Escape') onFinish(false); };
      window.addEventListener('keydown', dismiss);
      return () => window.removeEventListener('keydown', dismiss);
    }, [onFinish]);
    return h(Modal, {
      open: true, title, badgeText: '尚未执行', sealText: '恭请圣裁', primaryLabel: '返回再想想',
      onClose: () => onFinish(false),
      extraAction: h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: () => onFinish(true) }, confirm),
    }, h('p', { className: 'tm-rescript-quote', style: { lineHeight: 1.8, fontSize: 17 } }, impact));
  };
}
