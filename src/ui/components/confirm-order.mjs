import { isOvernight, actionPrice } from '../../kernel/action-cost.mjs';
import { envoyPlan } from './envoy-routes.mjs';
import { delegatedOption, orderTerms } from '../../kernel/order-terms.mjs';

// Viewing a dossier and asking a question are reversible. Reserve this prompt for commitments.
export function orderConfirmation({ kind, payload = {} }, data) {
  const { emperorView: emperor, militaryView: military, diplomacyView: foreign } = data;
  if (kind === 'SEAL_CAMPAIGN_ORDER' && data.chapter) {
    const item = data.chapter.choices.find(option => option.id === payload.choice);
    if (item) return [item.label, [item.effect, item.note, payload.rescript && '朱批「' + payload.rescript + '」',
      '用印后本议生效，仍可继续本周理政。'].filter(Boolean).join('。'), '确认颁诏'];
  }
  if (kind === 'SELECT_SCENARIO' && data.meta.turnPhase !== 'setup') {
    return ['另开新局', '当前朝代的进度将被新朝代替。要保留本局，请先返回并在酒馆中存档。', '确认开新局'];
  }
  if ((kind === 'SET_DAY_PHASE' && emperor.courtOpen && ['after_court', 'midday_rest', 'palace_night'].includes(payload.phase)) ||
      (kind === 'ADVANCE_SHICHEN' && emperor.dayPhase === 'morning_court')) {
    const pending = data.courtView.pendingMemorials.length;
    return ['今日退朝', '本周朝会就此结束。' + (pending ? '尚有 ' + pending + ' 份奏折，可回宫在御案续批。' : '') +
      '仍可在暖阁召见大臣。安寝到下周再上朝。', '确认退朝'];
  }
  if (kind === 'START_AFTER_COURT_SCENE' && emperor.courtOpen && payload.venueId !== 'morning_toilette') {
    const venue = emperor.venues.find(item => item.id === payload.venueId);
    return [venue?.title || '移驾', '将结束本周朝会，花费 ' + (venue?.energyCost ?? 1) + ' 点精力。下周可再次上朝。', '确认移驾'];
  }
  if (kind === 'SKIP_COURT_INDULGE') return ['本周罢朝', '本周放弃朝会，连续罢朝会引起朝臣非议。', '确认罢朝'];
  const pending = data.chapter?.closes === data.calendar.month && data.chapter.serial <= 6 && !data.chapter.due
    ? '本月尚有急奏待呈，跳过后将留中。'
    : data.chapter?.due && data.chapter.closes === data.calendar.month
    ? '「' + data.chapter.topic + '」会留中，本月余下的急奏一并错过。' : '';
  const urgent = data.courtView?.pendingMemorials?.filter(m => m.urgency === 'urgent').map(m => m.title) || [];
  const reminders = urgent.length ? ' 御案待决 ' + urgent.join('、') + '。' : '';
  if (kind === 'HAREM_CHAMBER_INTIMATE') {
    const consort = data.haremView.consorts[payload.consortId];
    if (isOvernight({ kind, payload })) {
      const month = emperor.weekOfMonth === 4;
      const { cost } = actionPrice({ kind, payload }, emperor);
      const action = payload.action === 'stay' ? '陪宿' : '侍寝并留宿';
      const effect = consort.evening?.options.find(o => o.action === payload.action)?.effect;
      const settlement = month ? '结算本月，进入下月第一周。' : '进入第 ' + (emperor.weekOfMonth + 1) + ' 周清晨。';
      return [consort.name + ' · ' + action,
        [effect, cost ? '本次花 1 点精力。' : '本场短访已付费。', '本周剩余 ' + (emperor.energy - cost) + ' 点将随周结束。',
          settlement, reminders, month && pending].filter(Boolean).join(' '),
        month ? '留宿并结算本月' : '确认留宿至下周'];
    }
    if (payload.action === 'gift') return [consort.name + ' · 赏赐珠翠', '内帑支出 2000 两，各宫醋意上升。', '确认赏赐'];
    if (emperor.courtOpen && !['pardon', 'promote', 'cold_palace'].includes(payload.action)) {
      return ['移驾内廷', '此行耗 1 点精力，本周朝会随即结束。', '确认移驾'];
    }
    if (payload.action === 'cold_palace') return [consort.name + ' · 禁足冷宫',
      '撤牌禁足。恩宠 −22、亲密 −16、健康 −6，嫉妒 +18。', '确认禁足'];
    if (payload.action === 'promote') return [consort.name + ' · 晋封',
      '晋升一阶，恩宠 +14、亲密 +6。其余妃嫔嫉妒上升。', '确认晋封'];
  }
  if (kind === 'DELEGATE_COURT_GOVERNANCE' && payload.mode !== 'personal') {
    const song = data.meta.scenarioId === 'song_1140';
    const official = payload.mode === 'eunuch' ? (song ? '内侍省' : '司礼监') : (song ? '宰相' : '内阁首辅');
    const court = data.courtView;
    const holder = court.ministers[court.offices[payload.mode === 'eunuch' ? 'ceremonial_eunuch' : 'grand_secretary']];
    const routine = [];
    const retained = [];
    for (const item of court.pendingMemorials) {
      const option = payload.handlePendingNow !== false && delegatedOption(item);
      const terms = option && orderTerms(data, option.ops);
      if (!option || terms.blocked) retained.push(item);
      else routine.push([item.title, option.label, terms.effect].filter(Boolean).join(' · '));
    }
    const details = [
      ...routine,
      retained.length && '留待亲批 ' + retained.map(m => m.title).join('、'),
      '京仓不足的调粮折留中。' + (payload.permanent === false ? '仅代行此次。' : '每月另办至多两份，最早下周收回。'),
    ];
    return ['委托' + official + (holder?.name || '') + '代批', details.filter(Boolean).join('。'), '确认委政'];
  }
  if (kind === 'SLEEP_END_DAY' && emperor.weekOfMonth === 4) {
    return ['安寝并结算本月', '进入下月第一周。' + pending + reminders, '确认安寝'];
  }
  if (kind === 'END_MONTH') return ['直接结算本月', '当前第 ' + emperor.weekOfMonth +
    ' 周。将跳过本月余下的朝会和宫中活动，结算钱粮、边防和使团进度。' + pending + reminders, '结算并进入下月'];
  if (kind === 'SLEEP_END_DAY' && emperor.courtOpen) return ['结束本周', '将一并结束本周朝会，安寝后进入下一周。', '确认安寝'];
  if (kind === 'MORNING_COURT_ACTION') {
    const plan = data.courtView.plans[payload.action];
    if (plan) return [plan.label, plan.effect, '确认用印'];
  }
  if (kind === 'RESOLVE_MEMORIAL_OPTION') {
    const memorial = data.courtView.pendingMemorials.find(item => item.id === payload.memorialId);
    const option = memorial?.options.find(item => item.id === payload.optionId);
    if (option) {
      const terms = orderTerms(data, option.ops);
      return [memorial.title, [option.label, terms.effect, '批红后此折归档，只能选一种批法。'].filter(Boolean).join('。'), '确认批红'];
    }
  }
  if (kind === 'RECRUIT_GARRISON_TROOPS') {
    const town = military.garrisons[payload.garrisonId];
    const gain = Math.min(15000, 300000 - town.troops);
    return [town.name + ' · 招兵扩军', '花 6 万两、5 万石，募兵 ' + gain + ' 人。新兵入营后操练降至 ' +
      Math.max(30, town.training - 2) + '，每月军饷随兵额增加。', '确认招募'];
  }
  if (kind === 'TRAIN_EQUIP_GARRISON') {
    const town = military.garrisons[payload.garrisonId];
    const training = Math.min(100, town.training + 12 + emperor.benefits.drillBonus);
    const gear = town.equipmentLevel < 4 ? '，装备升至 ' + (town.equipmentLevel + 1) + ' 级' : '';
    return [town.name + ' · 练兵列装', '花 8 万两，操练升至 ' + training + gear +
      '，军心升至 ' + Math.min(100, town.morale + 7) + '。', '确认练兵'];
  }
  if (kind === 'LAUNCH_GARRISON_OFFENSIVE') {
    const town = military.garrisons[payload.garrisonId];
    return [town.name + ' · 挥师出击', '预计胜率 ' + town.front.combat.winChance + '%，消耗 10 日军粮。' +
      '交战会有伤亡，本月本战区不能再下驻防令。', '确认出兵'];
  }
  if (kind === 'WORLD_REGION_ACTION') {
    const mission = foreign.missionTerms[payload.missionKind || 'explore'];
    const target = foreign.kunyuWorldMap.nodes.find(region => region.id === payload.regionId);
    if (mission) {
      const plan = envoyPlan(foreign, target, payload.missionKind || 'explore');
      return [(target?.name || '使团') + ' · ' + mission.label,
        plan.summary + plan.effect + '。' + (payload.prompt ? '国书写道「' + payload.prompt + '」' : ''), '确认派遣'];
    }
  }
  if (kind === 'EXECUTE_OPS') {
    const line = payload.counselLineId && data.chronicleView.audienceLines.find(row => row.id === payload.counselLineId);
    const offered = line?.suggestion;
    if (payload.debateId) {
      const ruling = data.courtView.activeDebate?.rulings?.[payload.rulingIndex];
      if (ruling) return [ruling.label, orderTerms(data, ruling.ops).effect + '。本议只能择一颁行。', '确认颁诏'];
    }
    const ops = offered?.ops || payload.ops || [];
    if (payload.courtProposal) return [payload.courtProposal, orderTerms(data, ops).effect, '确认颁诏'];
    const op = ops.find(item => item.type === 'SET_FRONTIER_ORDERS');
    if (op) {
      const plan = military.garrisons[op.garrisonId].front.plans.find(p => p.post === op.post && p.kind === op.kind);
      if (plan) return [op.post + ' · ' + plan.label, plan.cost + '。下令后本月本战区不能改令或出击。', '确认军令'];
    }
    const direct = !offered && ops.length === 1 && ops[0];
    if (direct?.type === 'ALLOCATE_EMERGENCY_SUPPLY') {
      const town = military.garrisons[direct.garrisonId];
      const inFlight = military.courierQueue.filter(item => item.garrisonId === town.id && item.kind === 'grain_relief');
      const prior = inFlight.length ? '已有 ' + inFlight.length + ' 批在途。本次另从' : '';
      return ['运粮赴' + town.name, prior + orderTerms(data, ops).effect + '。', '确认运粮'];
    }
    if (direct?.type === 'SET_SEA_BAN_POLICY') {
      return ['更改海贸政策', orderTerms(data, ops).effect + '，本周不能再次改令。', '确认改令'];
    }
    if (direct?.type === 'SIGN_FRONTIER_TRUCE') {
      const towns = Object.values(military.garrisons).filter(g => g.front.polityId === direct.polityId);
      const names = towns.map(g => g.name).join('、');
      return ['与' + foreign.polities[direct.polityId].name + '议和', names + (towns.length > 1 ? '一同' : '') + '休兵半年，期间可驻防，不能出击。', '确认议和'];
    }
    const personnel = ops.find(item => ['CONFISCATE_ILLICIT_ESTATE', 'BLACKMAIL_MINISTER', 'APPOINT_OFFICE', 'PUNISH_MINISTER'].includes(item.type));
    if (personnel) {
      const { ministerId, type, officeId, severity } = personnel;
      const minister = data.courtView.ministers[ministerId];
      const kin = minister.clanId && Object.values(data.haremView.consorts).find(c => c.clanId === minister.clanId);
      const tie = kin ? '此事会牵动' + kin.name + '。' : '';
      if (type === 'APPOINT_OFFICE') {
        const name = data.frameworkMeta.offices.find(item => item.id === officeId)?.title || '新职';
        const former = data.courtView.ministers[data.courtView.offices[officeId]];
        return ['授' + minister.name + '为' + name,
          (minister.officeId ? minister.officeTitle + '将空缺。' : '') +
          (former ? former.name + '将卸任' + name + '。' : '到任后主持该衙门政务。') + tie, '确认授官'];
      }
      if (type === 'CONFISCATE_ILLICIT_ESTATE') {
        return ['抄没' + minister.name + '私庄', orderTerms(data, ops).effect + '。核销此案。' + tie, '确认抄没'];
      }
      if (type === 'BLACKMAIL_MINISTER') {
        return ['留中示警 · ' + minister.name, '以密档换取效力，今后奉诏更尽力。此案随即核销，无法再凭此案抄没。', '确认示警'];
      }
      const penalty = severity === 'imprisoned' ? '下狱' : severity === 'dismissed' ? '革职' : '申斥';
      return [penalty + ' · ' + minister.name, (minister.officeId && severity !== 'reprimanded' ? minister.officeTitle + '将空缺。' : '') +
        minister.factionName + '势力将受挫。' + tie, '确认' + penalty];
    }
    const transaction = ops.find(item => item.type === 'TRANSFER_INNER_TREASURY' || item.type === 'START_REFORM');
    if (!offered && transaction) {
      const terms = orderTerms(data, ops);
      return transaction.type === 'START_REFORM'
        ? ['颁行新法', terms.effect + '。一经颁行，将按月推进。', '确认颁行']
        : ['动用内帑', terms.effect, '确认拨银'];
    }
    if (offered) {
      const { effect, blocked } = orderTerms(data, ops);
      return [offered.label, blocked || effect || offered.cost || line.text, '确认施行'];
    }
  }
  return null;
}

export function createOrderReview(React, Modal) {
  const h = React.createElement;
  return function OrderReview({ request, onFinish }) {
    const [title, impact, confirm, note] = request.details;
    React.useEffect(() => {
      if (typeof window === 'undefined') return;
      const dismiss = event => { if (event.key === 'Escape') onFinish(false); };
      window.addEventListener('keydown', dismiss);
      return () => window.removeEventListener('keydown', dismiss);
    }, [onFinish]);
    return h(Modal, {
      open: true, title, confirmAction: 'review', badgeText: request.energy ? (confirm ? '确认' : '留批语') + '耗 ' + request.energy + ' 精力' : '尚未执行', sealText: '恭请圣裁',
      primaryLabel: note ? '返回修改' : '返回再想想',
      onClose: () => onFinish(false),
      extraAction: h(React.Fragment, null,
        note && h('button', { type: 'button', className: 'tm-plain-btn', onClick: () => onFinish('note') }, note),
        confirm && h('button', { type: 'button', className: 'tm-crimson-btn', 'data-teach': 'review', onClick: () => onFinish(true) }, confirm)),
    }, h('p', { className: 'tm-rescript-quote', style: { lineHeight: 1.8, fontSize: 17 } }, impact));
  };
}
