import { MING_MACRO_MAP } from '../data/index.mjs';
import { clamp } from '../kernel/invariants.mjs';

/* ============================================================================
 * Emergent Randomness, Mandate-Twist Engine & Monthly Drama Director
 * ============================================================================ */

const AI_SAFE_BOUNDED_OPS = new Set([
  'APPLY_EMPEROR_DELTA',
  'APPLY_FISCAL_OUTCOME',
  'APPLY_STRATA_SHOCK',
  'SHIFT_COURT_FACTION',
  'APPLY_HAREM_TWIST',
  'SEND_WORLD_ENVOY',
  'UPDATE_WORLD_REGION',
  'BOOST_GARRISON_MORALE',
  'ADJUST_FISCAL_LEVER',
  'TRANSFER_INNER_TREASURY',
  'COLLECT_MARITIME_CUSTOMS',
  'START_REFORM',
  'DISPATCH_JINYIWEI_INVESTIGATION',
  'TIGHTEN_AUDIT_SWEEP',
  'PUNISH_MINISTER',
  'ALLOCATE_EMERGENCY_SUPPLY',
  'DREDGE_GRAND_CANAL',
  'SET_SEA_BAN_POLICY',
  'SIGN_FRONTIER_TRUCE',
  'RESETTLE_VAGRANTS',
  'CURB_CLAN_STIPEND',
  'TUTOR_IMPERIAL_HEIR',
  'QUEUE_EDICT',
]);

export function buildDynastyContext(perceivedView, rng) {
  const cal = perceivedView.calendar || {};
  const ministers = Object.values(perceivedView.courtView?.ministers || {});
  const activeMinisters = ministers.filter(m => m.officeId);
  const grandSec =
    activeMinisters.find(m => m.officeId === 'grand_secretary') || activeMinisters[0] || ministers[0] || null;
  const revMin =
    activeMinisters.find(m => m.officeId === 'ministry_revenue') || activeMinisters[1] || grandSec;
  const warMin =
    activeMinisters.find(m => m.officeId === 'ministry_war') || activeMinisters[2] || grandSec;

  const rivalPool = ministers.filter(
    m => m.id !== grandSec?.id && (m.factionId === 'consort_kin' || m.factionId === 'eunuch' || m.factionId !== grandSec?.factionId)
  );
  const rivalMin =
    (rivalPool.length > 0 ? rng.pick(rivalPool) : ministers.find(m => m.id !== grandSec?.id)) || grandSec;

  const consorts = Object.values(perceivedView.haremView?.consorts || {});
  const consort = consorts.length > 0 ? rng.pick(consorts) : null;
  const garrisons = Object.values(perceivedView.militaryView?.garrisons || {});
  const garrison = garrisons.length > 0 ? rng.pick(garrisons) : null;
  const regionList = perceivedView.mapView?.regions || MING_MACRO_MAP.regions || [];
  const region = regionList.length > 0 ? rng.pick(regionList) : { name: '南直隶·应天' };
  const factionIds = Object.keys(perceivedView.courtView?.factions || {});
  const factionId = factionIds.length > 0 ? rng.pick(factionIds) : 'qingliu';

  return {
    dynasty: cal.dynastyName || '大明',
    era: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年`,
    eraLabel: `${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月`,
    season: cal.season || '冬',
    grandSecretary: grandSec?.name || '内阁首辅',
    grandSecretaryId: grandSec?.id || null,
    revenueMinister: revMin?.name || '户部尚书',
    revenueMinisterId: revMin?.id || null,
    warMinister: warMin?.name || '兵部尚书',
    warMinisterId: warMin?.id || null,
    minister: grandSec?.name || '内阁重臣',
    ministerId: grandSec?.id || null,
    rivalMinister: rivalMin?.name || '勋戚权臣',
    rivalMinisterId: rivalMin?.id || grandSec?.id || null,
    consort: consort?.name || '贵妃',
    consortId: consort?.id || null,
    garrison: garrison?.name || '辽东镇',
    garrisonId: garrison?.id || null,
    province: region.name.split('·')[0],
    factionId,
  };
}

export function interpolateTemplateText(text, ctx) {
  if (typeof text !== 'string') return '';
  return text
    .replaceAll('{{dynasty}}', ctx.dynasty)
    .replaceAll('{{era}}', ctx.era)
    .replaceAll('{{minister}}', ctx.minister)
    .replaceAll('{{grandSecretary}}', ctx.grandSecretary)
    .replaceAll('{{revenueMinister}}', ctx.revenueMinister)
    .replaceAll('{{warMinister}}', ctx.warMinister)
    .replaceAll('{{rivalMinister}}', ctx.rivalMinister)
    .replaceAll('{{consort}}', ctx.consort)
    .replaceAll('{{garrison}}', ctx.garrison)
    .replaceAll('{{province}}', ctx.province);
}

export function resolveOpPlaceholders(rawOp, ctx, perceivedView) {
  if (!rawOp || typeof rawOp !== 'object' || !AI_SAFE_BOUNDED_OPS.has(rawOp.type)) return null;
  const op = structuredClone(rawOp);

  const replaceToken = val => {
    if (val === '__MINISTER_ID__') return ctx.ministerId;
    if (val === '__RIVAL_MINISTER_ID__') return ctx.rivalMinisterId;
    if (val === '__CONSORT_ID__') return ctx.consortId;
    if (val === '__GARRISON_ID__') return ctx.garrisonId;
    if (val === '__FACTION_ID__') return ctx.factionId;
    return val;
  };

  if (op.ministerId) op.ministerId = replaceToken(op.ministerId);
  if (op.targetMinisterId) op.targetMinisterId = replaceToken(op.targetMinisterId);
  if (op.consortId) op.consortId = replaceToken(op.consortId);
  if (op.garrisonId) op.garrisonId = replaceToken(op.garrisonId);
  if (op.factionId) op.factionId = replaceToken(op.factionId);
  if (typeof op.reason === 'string') op.reason = interpolateTemplateText(op.reason, ctx).slice(0, 80);
  if (typeof op.title === 'string') op.title = interpolateTemplateText(op.title, ctx).slice(0, 80);

  return sanitizeSingleAiOp(op, perceivedView);
}

export function sanitizeSingleAiOp(rawOp, perceivedView) {
  if (!rawOp || typeof rawOp !== 'object' || !AI_SAFE_BOUNDED_OPS.has(rawOp.type)) return null;
  const ministers = perceivedView?.courtView?.ministers || {};
  const factions = perceivedView?.courtView?.factions || {};
  const consorts = perceivedView?.haremView?.consorts || {};
  const garrisons = perceivedView?.militaryView?.garrisons || {};
  const groups = perceivedView?.strataView?.groups || {};
  for (const [field, roster] of [['ministerId', ministers], ['targetMinisterId', ministers], ['consortId', consorts],
    ['factionId', factions], ['garrisonId', garrisons], ['polityId', perceivedView?.diplomacyView?.polities || {}]]) {
    if (rawOp[field] != null && !Object.hasOwn(roster, rawOp[field])) return null;
  }
  if (rawOp.groupId && rawOp.groupId !== 'all' && !Object.hasOwn(groups, rawOp.groupId)) return null;
  if (rawOp.heirId != null && !perceivedView?.haremView?.heirs?.some(child => child.id === rawOp.heirId)) return null;

  switch (rawOp.type) {
    case 'APPLY_EMPEROR_DELTA': {
      const cleaned = { type: 'APPLY_EMPEROR_DELTA' };
      let hasAny = false;
      const bounds = [
        ['healthDelta', -15, 15],
        ['stressDelta', -20, 20],
        ['prestigeDelta', -12, 12],
        ['dreadDelta', -12, 12],
      ];
      for (const [k, lo, hi] of bounds) {
        if (typeof rawOp[k] === 'number' && Number.isFinite(rawOp[k]) && rawOp[k] !== 0) {
          cleaned[k] = clamp(Math.round(rawOp[k]), lo, hi);
          hasAny = true;
        }
      }
      const validTalents = ['statecraft', 'learning', 'martial', 'mysticism'];
      if (
        validTalents.includes(rawOp.talentKey) &&
        typeof rawOp.talentDelta === 'number' &&
        Number.isFinite(rawOp.talentDelta) &&
        rawOp.talentDelta !== 0
      ) {
        cleaned.talentKey = rawOp.talentKey;
        cleaned.talentDelta = clamp(Math.round(rawOp.talentDelta), -6, 8);
        hasAny = true;
      }
      if (typeof rawOp.mood === 'string' && rawOp.mood.trim()) {
        cleaned.mood = rawOp.mood.trim().slice(0, 16);
        hasAny = true;
      }
      if (!hasAny) return null;
      if (rawOp.reason) cleaned.reason = String(rawOp.reason).trim().slice(0, 80);
      return cleaned;
    }

    case 'SEND_WORLD_ENVOY': {
      const regionId = String(rawOp.regionId || '').trim().slice(0, 32);
      const validMissions = ['explore', 'trade', 'ally', 'pressure'];
      if (!regionId) return null;
      return {
        type: 'SEND_WORLD_ENVOY',
        regionId,
        missionKind: validMissions.includes(rawOp.missionKind) ? rawOp.missionKind : 'explore',
        ...(typeof rawOp.attitudeDelta === 'number' && Number.isFinite(rawOp.attitudeDelta)
          ? { attitudeDelta: clamp(Math.round(rawOp.attitudeDelta), -25, 25) }
          : {}),
        ...(rawOp.note ? { note: String(rawOp.note).trim().slice(0, 80) } : {}),
      };
    }

    case 'UPDATE_WORLD_REGION': {
      const regionId = String(rawOp.regionId || '').trim().slice(0, 32);
      if (!regionId) return null;
      const validLevels = ['unknown', 'heard', 'embassy', 'trade', 'hostile', 'ally'];
      return {
        type: 'UPDATE_WORLD_REGION',
        regionId,
        attitudeDelta: clamp(Math.round(Number(rawOp.attitudeDelta) || 0), -25, 25),
        ...(validLevels.includes(rawOp.contactLevel) ? { contactLevel: rawOp.contactLevel } : {}),
        ...(typeof rawOp.tradeActive === 'boolean' ? { tradeActive: rawOp.tradeActive } : {}),
        ...(rawOp.summary ? { summary: String(rawOp.summary).trim().slice(0, 96) } : {}),
      };
    }

    case 'APPLY_FISCAL_OUTCOME': {
      const cleaned = { type: 'APPLY_FISCAL_OUTCOME' };
      let hasDelta = false;
      const bounds = [
        ['treasuryDelta', -250000, 250000],
        ['innerTreasuryDelta', -180000, 180000],
        ['granaryDelta', -400000, 400000],
        ['arrearsDelta', -200000, 200000],
        ['corruptionDelta', -12, 12],
      ];
      for (const [k, lo, hi] of bounds) {
        if (typeof rawOp[k] === 'number' && Number.isFinite(rawOp[k]) && rawOp[k] !== 0) {
          cleaned[k] = clamp(Math.round(rawOp[k]), lo, hi);
          hasDelta = true;
        }
      }
      if (!hasDelta) return null;
      if (cleaned.treasuryDelta < 0 || cleaned.innerTreasuryDelta < 0 || cleaned.granaryDelta < 0) cleaned.requireFunds = true;
      if (rawOp.payArrearsFirst) cleaned.payArrearsFirst = true;
      if (rawOp.reason) cleaned.reason = String(rawOp.reason).trim().slice(0, 80);
      return cleaned;
    }

    case 'APPLY_STRATA_SHOCK': {
      const cleaned = { type: 'APPLY_STRATA_SHOCK' };
      let hasAny = false;
      if (rawOp.groupId && (rawOp.groupId === 'all' || groups[rawOp.groupId])) {
        cleaned.groupId = rawOp.groupId;
      }
      if (typeof rawOp.satisfactionDelta === 'number' && Number.isFinite(rawOp.satisfactionDelta) && rawOp.satisfactionDelta !== 0) {
        cleaned.satisfactionDelta = clamp(Math.round(rawOp.satisfactionDelta), -18, 18);
        hasAny = true;
      }
      if (typeof rawOp.wealthDelta === 'number' && Number.isFinite(rawOp.wealthDelta) && rawOp.wealthDelta !== 0) {
        cleaned.wealthDelta = clamp(Math.round(rawOp.wealthDelta), -12, 12);
        hasAny = true;
      }
      if (typeof rawOp.vagrantToYeoman === 'number' && Number.isFinite(rawOp.vagrantToYeoman) && rawOp.vagrantToYeoman !== 0) {
        cleaned.vagrantToYeoman = clamp(Math.round(rawOp.vagrantToYeoman), -300, 300);
        hasAny = true;
      }
      if (rawOp.groupDeltas && typeof rawOp.groupDeltas === 'object') {
        const cleanMap = {};
        for (const [gid, d] of Object.entries(rawOp.groupDeltas)) {
          if (!groups[gid] || !d || typeof d !== 'object') continue;
          const entry = {};
          if (typeof d.satisfactionDelta === 'number' && Number.isFinite(d.satisfactionDelta) && d.satisfactionDelta !== 0) {
            entry.satisfactionDelta = clamp(Math.round(d.satisfactionDelta), -18, 18);
          }
          if (typeof d.wealthDelta === 'number' && Number.isFinite(d.wealthDelta) && d.wealthDelta !== 0) {
            entry.wealthDelta = clamp(Math.round(d.wealthDelta), -12, 12);
          }
          if (Object.keys(entry).length > 0) {
            cleanMap[gid] = entry;
            hasAny = true;
          }
        }
        if (Object.keys(cleanMap).length > 0) cleaned.groupDeltas = cleanMap;
      }
      return hasAny ? cleaned : null;
    }

    case 'SHIFT_COURT_FACTION': {
      const cleaned = { type: 'SHIFT_COURT_FACTION' };
      let hasTarget = false;
      if (rawOp.factionId && factions[rawOp.factionId]) {
        cleaned.factionId = rawOp.factionId;
        cleaned.powerDelta = clamp(Math.round(Number(rawOp.powerDelta) || 0), -20, 20);
        hasTarget = true;
      }
      if (rawOp.ministerId && ministers[rawOp.ministerId]) {
        cleaned.ministerId = rawOp.ministerId;
        if (typeof rawOp.loyaltyDelta === 'number' && Number.isFinite(rawOp.loyaltyDelta)) {
          cleaned.loyaltyDelta = clamp(Math.round(rawOp.loyaltyDelta), -20, 20);
        }
        if (typeof rawOp.prestigeDelta === 'number' && Number.isFinite(rawOp.prestigeDelta)) {
          cleaned.prestigeDelta = clamp(Math.round(rawOp.prestigeDelta), -20, 20);
        }
        if (typeof rawOp.ambitionDelta === 'number' && Number.isFinite(rawOp.ambitionDelta)) {
          cleaned.ambitionDelta = clamp(Math.round(rawOp.ambitionDelta), -20, 20);
        }
        if (typeof rawOp.integrityDelta === 'number' && Number.isFinite(rawOp.integrityDelta)) {
          cleaned.integrityDelta = clamp(Math.round(rawOp.integrityDelta), -20, 20);
        }
        hasTarget = true;
      }
      if (typeof rawOp.balanceDelta === 'number' && Number.isFinite(rawOp.balanceDelta) && rawOp.balanceDelta !== 0) {
        cleaned.balanceDelta = clamp(Math.round(rawOp.balanceDelta), -20, 20);
        hasTarget = true;
      }
      return hasTarget ? cleaned : null;
    }

    case 'APPLY_HAREM_TWIST': {
      const cleaned = { type: 'APPLY_HAREM_TWIST' };
      if (rawOp.consortId) cleaned.consortId = rawOp.consortId;
      else if (rawOp.favorDelta || rawOp.healthDelta || rawOp.schemingDelta || rawOp.birthHeir) return null;
      if (rawOp.heirId) cleaned.heirId = rawOp.heirId;
      else if (rawOp.heirTalentDelta) return null;
      let hasAny = false;
      const bounds = [
        ['favorDelta', -20, 20],
        ['healthDelta', -15, 15],
        ['schemingDelta', -15, 15],
        ['clanStipendDelta', -80000, 80000],
        ['heirTalentDelta', -10, 15],
      ];
      for (const [k, lo, hi] of bounds) {
        if (typeof rawOp[k] === 'number' && Number.isFinite(rawOp[k]) && rawOp[k] !== 0) {
          cleaned[k] = clamp(Math.round(rawOp[k]), lo, hi);
          hasAny = true;
        }
      }
      if (rawOp.birthHeir === true) {
        cleaned.birthHeir = true;
        hasAny = true;
      }
      if (!hasAny) return null;
      if (rawOp.reason) cleaned.reason = String(rawOp.reason).trim().slice(0, 80);
      return cleaned;
    }

    case 'BOOST_GARRISON_MORALE':
      if (rawOp.garrisonId ? rawOp.scope != null : rawOp.scope !== 'all') return null;
      return {
        type: 'BOOST_GARRISON_MORALE',
        bonus: clamp(Math.round(Number(rawOp.bonus) || 6), 1, 20),
        ...(rawOp.garrisonId ? { garrisonId: rawOp.garrisonId } : { scope: 'all' }),
      };

    case 'ADJUST_FISCAL_LEVER': {
      const levers = perceivedView?.fiscalView?.levers || {};
      if (!(rawOp.lever in levers) || typeof rawOp.value !== 'number' || !Number.isFinite(rawOp.value)) return null;
      return { type: 'ADJUST_FISCAL_LEVER', lever: rawOp.lever, value: clamp(Math.round(rawOp.value), 0, 100) };
    }

    case 'TRANSFER_INNER_TREASURY': {
      const amount = rawOp.amount;
      return Number.isSafeInteger(amount) && amount > 0 && amount <= (perceivedView?.fiscalView?.innerTreasury ?? 0)
        ? { type: 'TRANSFER_INNER_TREASURY', amount } : null;
    }

    case 'DISPATCH_JINYIWEI_INVESTIGATION':
      return rawOp.targetMinisterId && ministers[rawOp.targetMinisterId]
        ? { type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: rawOp.targetMinisterId }
        : null;

    case 'PUNISH_MINISTER':
      return rawOp.ministerId &&
        ministers[rawOp.ministerId] &&
        ['reprimanded', 'dismissed', 'imprisoned'].includes(rawOp.severity)
        ? { type: 'PUNISH_MINISTER', ministerId: rawOp.ministerId, severity: rawOp.severity }
        : null;

    case 'ALLOCATE_EMERGENCY_SUPPLY': {
      const gid = rawOp.garrisonId;
      return gid ? { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: gid } : null;
    }

    case 'SET_SEA_BAN_POLICY':
      return ['strict', 'licensed_trade'].includes(rawOp.policy)
        ? { type: 'SET_SEA_BAN_POLICY', policy: rawOp.policy }
        : null;

    case 'START_REFORM': {
      const ref = perceivedView?.fiscalView?.reforms?.[rawOp.reformId];
      if (!ref || ref.unlocked || ref.progress > 0) return null;
      return { type: 'START_REFORM', reformId: rawOp.reformId };
    }

    case 'QUEUE_EDICT': {
      const title = String(rawOp.title || '').trim().slice(0, 80);
      if (!title) return null;
      return {
        type: 'QUEUE_EDICT',
        title,
        cabinetStance: ['endorse', 'neutral', 'oppose'].includes(rawOp.cabinetStance)
          ? rawOp.cabinetStance
          : 'neutral',
      };
    }

    case 'SIGN_FRONTIER_TRUCE':
      return rawOp.polityId ? { type: rawOp.type, polityId: rawOp.polityId } : null;
    case 'TUTOR_IMPERIAL_HEIR':
      return rawOp.heirId ? { type: rawOp.type, heirId: rawOp.heirId } : null;
    case 'COLLECT_MARITIME_CUSTOMS':
    case 'TIGHTEN_AUDIT_SWEEP':
    case 'DREDGE_GRAND_CANAL':
    case 'RESETTLE_VAGRANTS':
    case 'CURB_CLAN_STIPEND':
      return { type: rawOp.type };

    default:
      return null;
  }
}

export function sanitizeAiOps(rawOps, perceivedView) {
  if (!Array.isArray(rawOps)) return [];
  const out = [];
  for (const raw of rawOps.slice(0, 5)) {
    const clean = sanitizeSingleAiOp(raw, perceivedView);
    if (clean) out.push(clean);
  }
  return out;
}

export function validateAndSanitizeMemorial(candidate, perceivedView, source = 'llm') {
  if (!candidate || typeof candidate !== 'object') return null;
  const title = String(candidate.title || '').trim().slice(0, 96);
  const excerpt = String(candidate.excerpt || '').trim().slice(0, 550);
  if (!title || excerpt.length < 12) return null;
  if (!Array.isArray(candidate.options) || candidate.options.length === 0) return null;

  const options = [];
  for (let i = 0; i < Math.min(3, candidate.options.length); i++) {
    const opt = candidate.options[i];
    if (!opt || typeof opt !== 'object') continue;
    const label = String(opt.label || '').trim().slice(0, 110);
    if (!label) continue;
    const ops = sanitizeAiOps(opt.ops || [], perceivedView);
    if (opt.ops && opt.ops.length !== ops.length) continue;
    options.push({
      id: String(opt.id || `ai_opt_${i + 1}`).slice(0, 48),
      label,
      rescriptText: String(opt.rescriptText || '知道了，着依议办理，钦此。').trim().slice(0, 180),
      ops,
    });
  }
  if (options.length === 0) return null;

  const ministers = perceivedView?.courtView?.ministers || {};
  const authorId = candidate.authorId && ministers[candidate.authorId] ? candidate.authorId : null;
  const authorObj = authorId ? ministers[authorId] : null;
  const authorName = String(
    candidate.authorName || (authorObj ? `${authorObj.officeTitle}·${authorObj.name}` : '通政司八百里急递')
  )
    .trim()
    .slice(0, 48);

  return {
    id: `mem_${source}_t${perceivedView?.meta?.turn || 1}_${title.length}_${options.length}`,
    templateId: String(candidate.templateId || `ai_twist_t${perceivedView?.meta?.turn || 1}`).slice(0, 64),
    category: String(candidate.category || 'emergent_twist').slice(0, 36),
    authorId,
    authorName,
    urgency: ['urgent', 'high', 'normal'].includes(candidate.urgency) ? candidate.urgency : 'high',
    title: title.startsWith('《') ? title : `《${title}》`,
    excerpt,
    cabinetDraft: String(candidate.cabinetDraft || '内阁票拟：此事变起仓促，伏候圣明乾纲独断。')
      .trim()
      .slice(0, 220),
    secretWhisper: String(
      candidate.secretWhisper || '厂卫密夹签：此奏牵动朝野多方暗利，请圣上权衡银粮与人心。'
    )
      .trim()
      .slice(0, 240),
    emergent: true,
    source,
    options,
  };
}

export function summarizeOpsInChinese(ops, perceivedView) {
  const summary = [];
  const ministers = perceivedView?.courtView?.ministers || {};
  const factions = perceivedView?.courtView?.factions || {};
  const consorts = perceivedView?.haremView?.consorts || {};

  for (const op of ops) {
    if (!op) continue;
    switch (op.type) {
      case 'APPLY_EMPEROR_DELTA': {
        if (op.healthDelta) summary.push(`龙体 ${op.healthDelta > 0 ? '+' : ''}${op.healthDelta}`);
        if (op.stressDelta) summary.push(`劳心 ${op.stressDelta > 0 ? '+' : ''}${op.stressDelta}`);
        if (op.prestigeDelta) summary.push(`圣望 ${op.prestigeDelta > 0 ? '+' : ''}${op.prestigeDelta}`);
        if (op.dreadDelta) summary.push(`帝威 ${op.dreadDelta > 0 ? '+' : ''}${op.dreadDelta}`);
        const tNames = { statecraft: '心术', learning: '圣学', martial: '武略', mysticism: '玄修' };
        if (op.talentKey && op.talentDelta) {
          summary.push(`${tNames[op.talentKey] || '修为'} ${op.talentDelta > 0 ? '+' : ''}${op.talentDelta}`);
        }
        break;
      }
      case 'APPLY_FISCAL_OUTCOME':
        if (op.treasuryDelta) summary.push(`太仓实银 ${op.treasuryDelta > 0 ? '+' : ''}${(op.treasuryDelta / 10000).toFixed(1)}万两`);
        if (op.innerTreasuryDelta) summary.push(`御用内帑 ${op.innerTreasuryDelta > 0 ? '+' : ''}${(op.innerTreasuryDelta / 10000).toFixed(1)}万两`);
        if (op.granaryDelta) summary.push(`京通仓粮 ${op.granaryDelta > 0 ? '+' : ''}${(op.granaryDelta / 10000).toFixed(1)}万石`);
        if (op.corruptionDelta) summary.push(`吏治贪腐 ${op.corruptionDelta > 0 ? '+' : ''}${op.corruptionDelta}`);
        break;
      case 'APPLY_STRATA_SHOCK':
        if (op.vagrantToYeoman) {
          summary.push(op.vagrantToYeoman > 0 ? `流民归农 +${op.vagrantToYeoman} 户` : `失地流民 +${Math.abs(op.vagrantToYeoman)} 户`);
        }
        if (op.satisfactionDelta) summary.push(`天下民心 ${op.satisfactionDelta > 0 ? '+' : ''}${op.satisfactionDelta}`);
        if (op.groupDeltas) {
          const gNames = { gentry: '士绅', yeoman: '自耕农', merchant: '盐海商', military_household: '军户', vagrant: '流民', royal_clan: '宗室' };
          for (const [gid, d] of Object.entries(op.groupDeltas)) {
            if (d.satisfactionDelta) summary.push(`${gNames[gid] || gid}民心 ${d.satisfactionDelta > 0 ? '+' : ''}${d.satisfactionDelta}`);
          }
        }
        break;
      case 'SHIFT_COURT_FACTION':
        if (op.factionId && op.powerDelta) {
          summary.push(`${factions[op.factionId]?.name || op.factionId}势力 ${op.powerDelta > 0 ? '+' : ''}${op.powerDelta}`);
        }
        if (op.ministerId) {
          const mName = ministers[op.ministerId]?.name || '重臣';
          if (op.loyaltyDelta) summary.push(`${mName}忠诚 ${op.loyaltyDelta > 0 ? '+' : ''}${op.loyaltyDelta}`);
          if (op.prestigeDelta) summary.push(`${mName}威望 ${op.prestigeDelta > 0 ? '+' : ''}${op.prestigeDelta}`);
        }
        break;
      case 'APPLY_HAREM_TWIST': {
        const cName = (op.consortId && consorts[op.consortId]?.name) || '后宫';
        if (op.favorDelta) summary.push(`${cName}圣眷 ${op.favorDelta > 0 ? '+' : ''}${op.favorDelta}`);
        if (op.clanStipendDelta) summary.push(`宗藩岁禄 ${op.clanStipendDelta > 0 ? '+' : ''}${(op.clanStipendDelta / 10000).toFixed(1)}万两`);
        if (op.birthHeir) summary.push('六宫喜诞皇嗣');
        break;
      }
      case 'BOOST_GARRISON_MORALE':
        summary.push(`九边士气 +${op.bonus || 8}`);
        break;
      case 'START_REFORM':
        summary.push('开启红梅变法新政');
        break;
      case 'SET_SEA_BAN_POLICY':
        summary.push(op.policy === 'licensed_trade' ? '准月港开海通商' : '申严沿海海禁');
        break;
      case 'TRANSFER_INNER_TREASURY':
        summary.push(`内帑济边 ${(op.amount / 10000).toFixed(1)}万两`);
        break;
      case 'SIGN_FRONTIER_TRUCE':
        summary.push('边镇关市休兵议款');
        break;
      case 'DREDGE_GRAND_CANAL':
        summary.push('挑浚京杭漕运金脉');
        break;
      case 'RESETTLE_VAGRANTS':
        summary.push('开仓招抚流民复业');
        break;
      case 'TIGHTEN_AUDIT_SWEEP':
        summary.push('厂卫突击核账廓清迷雾');
        break;
      case 'QUEUE_EDICT':
        summary.push(`颁诏《${op.title}》交六科销号`);
        break;
      default:
        break;
    }
  }
  return summary.slice(0, 6);
}
