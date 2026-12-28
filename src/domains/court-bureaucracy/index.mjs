import { eraTemplate } from '../../data/scenarios/reign-language.mjs';
import { requiresImperialReview } from '../../kernel/order-terms.mjs';
import { MEMORIAL_CATALOG, MING_FRAMEWORK } from '../../data/index.mjs';
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 1: court-bureaucracy (朝堂官制、奏折朱批、动态因果章奏生成、把柄敲打与委托代理执行度)
 * Owned Slice: 'court'
 * Cross-domain coupling: ZERO (communicates strictly via FactEvents).
 */

const OFFICE_TITLE_MAP = Object.fromEntries(MING_FRAMEWORK.offices.map(o => [o.id, o.title]));
const MAX_EXAM_MINISTERS = 12;

function clampExamStat(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? clamp(Math.round(num), 20, 95) : fallback;
}

const SAFE_EMERGENT_OPTION_OPS = new Set([
  'ADJUST_FISCAL_LEVER',
  'TRANSFER_INNER_TREASURY',
  'COLLECT_MARITIME_CUSTOMS',
  'START_REFORM',
  'APPLY_FISCAL_OUTCOME',
  'SHIFT_COURT_FACTION',
  'PUNISH_MINISTER',
  'QUEUE_EDICT',
  'APPLY_STRATA_SHOCK',
  'RESETTLE_VAGRANTS',
  'DISPATCH_JINYIWEI_INVESTIGATION',
  'TIGHTEN_AUDIT_SWEEP',
  'ALLOCATE_EMERGENCY_SUPPLY',
  'DREDGE_GRAND_CANAL',
  'BOOST_GARRISON_MORALE',
  'SET_SEA_BAN_POLICY',
  'SIGN_FRONTIER_TRUCE',
  'BESTOW_HAREM_FAVOR',
  'CURB_CLAN_STIPEND',
  'TUTOR_IMPERIAL_HEIR',
  'APPLY_HAREM_TWIST',
]);

function makeRoomForMemorial(court, index) {
  const [removed] = court.pendingMemorials.splice(index, 1);
  if (requiresImperialReview(removed)) {
    court.scheduledMemorials ??= [];
    court.scheduledMemorials.unshift(removed);
  }
}

function sanitizeEmergentMemorialInput(raw, state, seq) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, 96);
  const excerpt = String(raw.excerpt || '').trim().slice(0, 600);
  if (!title || !excerpt) return null;
  if (!Array.isArray(raw.options) || raw.options.length === 0) return null;

  const urgency = ['urgent', 'high', 'normal'].includes(raw.urgency) ? raw.urgency : 'high';
  const options = [];
  for (let i = 0; i < Math.min(4, raw.options.length); i++) {
    const opt = raw.options[i];
    if (!opt || typeof opt !== 'object') continue;
    const label = String(opt.label || '').trim().slice(0, 120);
    if (!label) continue;
    const rescriptText = String(opt.rescriptText || '知道了，着该部遵旨办理，钦此。').trim().slice(0, 200);
    const ops = Array.isArray(opt.ops)
      ? opt.ops
          .filter(o => o && typeof o === 'object' && SAFE_EMERGENT_OPTION_OPS.has(o.type))
          .slice(0, 4)
          .map(o => structuredClone(o))
      : [];
    options.push({
      id: String(opt.id || `em_opt_${i + 1}`).slice(0, 48),
      label,
      rescriptText,
      ops,
    });
  }
  if (options.length === 0) return null;

  const validAuthorId =
    raw.authorId && state.court.ministers[raw.authorId] ? raw.authorId : null;
  const authorName = String(raw.authorName || '通政司急递').trim().slice(0, 48);

  return {
    id: String(raw.id || `mem_emergent_t${state.meta.turn}_${seq}`).slice(0, 64),
    templateId: raw.templateId ? String(raw.templateId).slice(0, 64) : `emergent_t${state.meta.turn}_${seq}`,
    category: String(raw.category || 'emergent_twist').slice(0, 40),
    authorId: validAuthorId,
    authorName,
    urgency,
    title,
    excerpt,
    cabinetDraft: String(raw.cabinetDraft || '内阁票拟：此事突如其来，请旨乾纲独断。').trim().slice(0, 260),
    secretWhisper: raw.secretWhisper
      ? String(raw.secretWhisper).trim().slice(0, 260)
      : '厂卫密夹签：此疏来势蹊跷，背后恐有党派或银粮暗手，宜慎察利害。',
    emergent: true,
    source: String(raw.source || 'emergent').slice(0, 32),
    options,
  };
}

function buildAutonomousIntrigueMemorial(schemer, rival, state, turn) {
  const factionName = state.court.factions[schemer.factionId]?.name || '私党';
  const officeTitle = schemer.officeId ? OFFICE_TITLE_MAP[schemer.officeId] || '重臣' : '勋戚';
  const rivalName = rival?.name || '清流言官';
  const rivalId = rival?.id || schemer.id;

  return {
    id: `mem_t${turn}_intrigue_${schemer.id}`,
    templateId: `intrigue_${schemer.id}`,
    category: 'court_intrigue',
    authorId: schemer.id,
    authorName: `${officeTitle}·${schemer.name}`,
    urgency: 'high',
    emergent: true,
    source: 'autonomous_intrigue',
    title: `《暗流急奏：${schemer.name}联结${factionName}密劾${rivalName}争权疏》`,
    excerpt: `近日${officeTitle}·${schemer.name}暗中串联${factionName}门生故吏，借题发难弹劾${rivalName}误国失职，更借机请掌要害差遣，满朝暗潮汹涌！`,
    cabinetDraft: `内阁票拟：朝臣各怀私心互噬，恐误军国大政，伏候圣裁抑扬。`,
    secretWhisper: `厂卫密夹签：${schemer.name}野心日炽（心怀异志），此番发难实为扩充私党羽翼；若纵容之，日后政令恐受其掣肘。`,
    options: [
      {
        id: 'curb_schemer',
        label: `朱批：当廷严斥${schemer.name}结党营私，削其党羽气焰`,
        rescriptText: `朕最恶朋党倾轧！着严饬${schemer.name}安分守职，再敢妄兴风波定不轻饶！`,
        ops: [
          {
            type: 'SHIFT_COURT_FACTION',
            ministerId: schemer.id,
            ambitionDelta: -10,
            prestigeDelta: -8,
            loyaltyDelta: -3,
            factionId: schemer.factionId,
            powerDelta: -6,
          },
        ],
      },
      {
        id: 'appease_schemer',
        label: `朱批：温旨安抚${schemer.name}，顺水推舟借其党力办事`,
        rescriptText: `${schemer.name}所陈亦有可采，着宽心任事，毋与同僚置气，钦此。`,
        ops: [
          {
            type: 'SHIFT_COURT_FACTION',
            ministerId: schemer.id,
            loyaltyDelta: 12,
            factionId: schemer.factionId,
            powerDelta: 5,
          },
        ],
      },
      {
        id: 'pit_factions_against_each_other',
        label: `朱批：两不相帮、反抬${rivalName}制衡，坐收帝王权术之利`,
        rescriptText: `弹章留中！着${schemer.name}与${rivalName}各呈实政考绩，能者居上！`,
        ops: [
          { type: 'SHIFT_COURT_FACTION', ministerId: rivalId, loyaltyDelta: 8, prestigeDelta: 5 },
          { type: 'SHIFT_COURT_FACTION', factionId: 'imperial_loyalist', powerDelta: 6 },
        ],
      },
    ],
  };
}

export function computeEdictExecutionRate(
  minister,
  emperorDread,
  { cabinetStance = 'neutral', kaochengUnlocked = false } = {},
  execCfg
) {
  const w = execCfg.weights;
  const ministerMod = clamp(
    w.governance * (minister.governance - execCfg.baselineStat) +
      w.loyalty * (minister.loyalty - execCfg.baselineStat) +
      w.integrity * (minister.integrity - execCfg.baselineStat) +
      w.dread * (emperorDread - execCfg.baselineDread),
    execCfg.minMinisterMod,
    execCfg.maxMinisterMod
  );

  const cabDelta =
    cabinetStance === 'endorse'
      ? execCfg.cabinetEndorseBonus
      : cabinetStance === 'oppose'
        ? execCfg.cabinetOpposePenalty
        : 0;
  const kaochengBonus = kaochengUnlocked ? execCfg.kaochengReformBonus : 0;
  const blackmailBonus = minister.blackmailed ? execCfg.hookBlackmailExecBonus || 0 : 0;

  return Number(
    clamp(
      execCfg.baseExecRate * (1 + ministerMod) + cabDelta + kaochengBonus + blackmailBonus,
      execCfg.minExecRate,
      execCfg.maxExecRate
    ).toFixed(4)
  );
}

function findEligibleHookedMinisterId(state) {
  for (const [mId, hk] of Object.entries(state.espionage.hooks || {})) {
    if (hk?.investigated && !hk?.consumed && state.court.ministers[mId]) {
      return mId;
    }
  }
  return null;
}

function evaluateMemorialTrigger(trigger, state) {
  switch (trigger) {
    case 'has_strong_hook':
      return Boolean(findEligibleHookedMinisterId(state));
    case 'winter_canal_freeze':
      return state.calendar.season === '冬' && state.military.canalIntegrity < 0.92;
    case 'sea_open_or_maritime_reform':
      return (
        state.diplomacy.seaBanPolicy === 'licensed_trade' ||
        Boolean(state.fiscal.reforms?.maritime_trade?.unlocked)
      );
    case 'high_corruption_or_clan_burden':
      return state.fiscal.corruptionIndex >= 52 || state.harem.annualClanStipendLoad >= 350000;
    case 'frontier_well_supplied':
      return Object.values(state.military.garrisons || {}).some(
        g => g.supplyDays >= 35 && g.morale >= 55 && g.arrearsMonths <= 2
      );
    case 'high_psi_or_vagrants':
      return state.strata.psi >= 52 || (state.strata.groups.vagrant?.population ?? 0) >= 900;
    case 'always_available':
      return true;
    default:
      return false;
  }
}

const PENALTY_LABEL = { reprimanded: '申斥', dismissed: '革职', imprisoned: '下狱' };

function instantiateDynamicMemorial(template, state, turn) {
  const tpl = eraTemplate(state.meta.scenarioId, template);
  if (state.meta.scenarioId === 'song_1140') {
    if (tpl.id === 'tpl_portuguese_cannon_surprise') {
      tpl.title = '《请试制守城床弩》';
      tpl.excerpt = '襄阳守军献旧弩式，泉州商舶愿以坚木易茶。若在军器监试造，可射及城壕之外。';
      tpl.cabinetDraft = '拟先制样弩，较射及格再发各军。';
      tpl.options[0].label = '令军器监试造床弩，犒赏沿淮守军';
      tpl.options[0].rescriptText = '先造床弩，较其远近，听军中验收。';
    }
    if (tpl.id === 'tpl_frontier_victory_or_standoff') {
      tpl.title = '《沿淮守军请定赏格与和议》';
      tpl.excerpt = '斥候报金骑探渡，守卒据栅拒之。金使又请互市，先行犒赏还是暂定休兵，请旨。';
    }
    if (tpl.id === 'tpl_little_ice_age_canal') {
      tpl.title = '《淮上冰合，粮舟阻滞请旨疏》';
      tpl.excerpt = '运粮船阻于汊口。请雇渡头饥民破冰通船，使守军得粮，百姓得工。';
    }
  }
  const holderId = state.court.offices[tpl.authorOffice];
  const author = holderId ? state.court.ministers[holderId] : Object.values(state.court.ministers)[0];
  const officeTitle = author?.originalOffice === tpl.authorOffice && author?.postTitle
    ? author.postTitle : eraTemplate(state.meta.scenarioId, OFFICE_TITLE_MAP[tpl.authorOffice] || tpl.fallbackAuthorName);
  const hookedId = findEligibleHookedMinisterId(state);
  const removed = state.court.ministers[hookedId]?.disgraced;
  const topConsort = Object.values(state.harem.consorts || {})[0];
  const cannonReady =
    Boolean(state.fiscal.reforms?.maritime_trade?.unlocked) &&
    !state.fiscal.reforms?.red_barbarian_cannon?.unlocked &&
    (state.fiscal.reforms?.red_barbarian_cannon?.progress ?? 0) === 0;

  const options = tpl.options.map(opt => {
    let ops = opt.ops ? structuredClone(opt.ops) : [];
    if (opt.opsTemplate === 'CONFISCATE_HOOKED_MINISTER' && hookedId) {
      ops = [
        { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: hookedId },
        { type: 'CONSUME_MINISTER_HOOK', ministerId: hookedId },
      ];
      if (!removed) ops.push({ type: 'PUNISH_MINISTER', ministerId: hookedId, severity: 'dismissed' });
    } else if (opt.opsTemplate === 'BLACKMAIL_HOOKED_MINISTER' && hookedId) {
      ops = [
        { type: 'BLACKMAIL_MINISTER', ministerId: hookedId },
        { type: 'CONSUME_MINISTER_HOOK', ministerId: hookedId },
      ];
    } else if (opt.opsTemplate === 'PROMOTE_CANNON_AND_GARRISON') {
      ops = cannonReady
        ? [{ type: 'START_REFORM', reformId: 'red_barbarian_cannon' }, { type: 'BOOST_GARRISON_MORALE', bonus: 6 }]
        : [{ type: 'BOOST_GARRISON_MORALE', bonus: 8 }];
    } else if (opt.opsTemplate === 'CONSOLE_TOP_CONSORT' && topConsort) {
      ops = [{ type: 'BESTOW_HAREM_FAVOR', consortId: topConsort.id }];
    }
    return {
      id: opt.id,
      label: opt.id === 'confiscate_estate' ? (removed ? '抄没私庄' : '抄没私庄并革职') : opt.label,
      rescriptText: opt.id === 'confiscate_estate' ? '着追缴私庄窖银，先偿积欠，余银解入太仓。' : opt.rescriptText,
      ops,
    };
  });

  const hookedName = hookedId ? state.court.ministers[hookedId]?.name : null;
  const dynamicTitle =
    tpl.id === 'tpl_hook_confiscation' && hookedName
      ? `《北镇抚司密奏查实「${hookedName}」私庄窖银请旨抄没或留中握柄疏》`
      : tpl.title;

  return {
    id: `mem_t${turn}_${tpl.id}`,
    templateId: tpl.id,
    category: tpl.category,
    authorId: author?.id || null,
    authorName: author ? `${officeTitle}·${author.name}` : officeTitle,
    urgency: tpl.urgency,
    title: dynamicTitle,
    excerpt: tpl.id === 'tpl_hook_confiscation' && state.espionage.hooks[hookedId]?.strength === 'weak'
      ? '缇骑查获私受馈赠的凭据。可追还私产，或留中示警，使其戴罪办事。' : tpl.excerpt,
    cabinetDraft: tpl.cabinetDraft,
    secretWhisper: tpl.secretWhisper || null,
    options,
  };
}

export const CourtBureaucracyModule = Object.freeze({
  id: 'court-bureaucracy',
  ownedSlices: ['court'],

  // Closing the case at the bureau or in audience also retires its outstanding request for a ruling.
  charges: {
    CONSUME_MINISTER_HOOK: {
      validate: () => ({ ok: true }),
      apply(state, op) {
        const court = state.court;
        const pendingMemorials = court.pendingMemorials.filter(item =>
          item.templateId !== 'tpl_hook_confiscation' || !item.options.some(option =>
            option.ops.some(order => order.type === 'CONSUME_MINISTER_HOOK' && order.ministerId === op.ministerId)));
        return { slicePatches: { court: { ...court, pendingMemorials } } };
      },
    },
  },

  operations: {
    APPOINT_OFFICE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        if (minister.officeId === op.officeId) return { ok: false, reason: minister.name + '已任此职' };
        if (!(op.officeId in state.court.offices)) return { ok: false, code: 'OFFICE_NOT_FOUND', reason: '查无此官职' };
        const title = OFFICE_TITLE_MAP[op.officeId] || op.officeId;
        return { ok: true, summary: `拟授 ${minister.name} 任 ${title}` };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const prevHolderId = court.offices[op.officeId];
        if (prevHolderId && court.ministers[prevHolderId]) {
          court.ministers[prevHolderId].officeId = null;
        }
        const targetMinister = court.ministers[op.ministerId];
        if (targetMinister.officeId && court.offices[targetMinister.officeId] === op.ministerId) {
          court.offices[targetMinister.officeId] = null;
        }
        court.offices[op.officeId] = op.ministerId;
        targetMinister.officeId = op.officeId;
        targetMinister.disgraced = false;
        targetMinister.imprisoned = false;
        targetMinister.loyalty = clamp100(targetMinister.loyalty + 5);
        const title = OFFICE_TITLE_MAP[op.officeId] || op.officeId;

        return {
          slicePatches: { court },
          summary: `诏授 ${targetMinister.name} 任 ${title}`,
          events: [
            {
              type: 'MINISTER_APPOINTED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                ministerId: op.ministerId,
                ministerName: targetMinister.name,
                clanId: targetMinister.clanId,
                officeId: op.officeId,
                officeTitle: title,
              },
            },
          ],
        };
      },
    },

    PUNISH_MINISTER: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        if (minister.disgraced && (op.severity === 'dismissed' || minister.imprisoned)) return { ok: false, reason: minister.name + '已被处置' };
        const validSeverities = ['reprimanded', 'dismissed', 'imprisoned'];
        if (!validSeverities.includes(op.severity)) {
          return { ok: false, code: 'INVALID_SEVERITY', reason: '未知惩处等级' };
        }
        return { ok: true, summary: `拟将${minister.name}${PENALTY_LABEL[op.severity]}` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const minister = court.ministers[op.ministerId];
        const hookStrength = state.espionage.hooks[op.ministerId]?.strength || 'none';
        const suppression = balanceConfig.espionage.hookSuppression[hookStrength] ?? 0;
        const factionPower = court.factions[minister.factionId]?.power ?? 30;
        const backlash = Math.round(factionPower * (minister.prestige / 100) * (1 - suppression));

        if (op.severity !== 'reprimanded') {
          minister.disgraced = true;
          // The minister can be removed while the separate estate petition is still awaiting a ruling.
          for (const memorial of court.pendingMemorials) {
            if (memorial.templateId !== 'tpl_hook_confiscation') continue;
            const ruling = memorial.options.find(option => option.id === 'confiscate_estate');
            if (ruling?.ops.some(order => order.type === 'PUNISH_MINISTER' && order.ministerId === minister.id)) {
              ruling.ops = ruling.ops.filter(order => order.type !== 'PUNISH_MINISTER');
              ruling.label = '抄没私庄';
            }
          }
        }
        if (op.severity === 'imprisoned') minister.imprisoned = true;
        if (op.severity !== 'reprimanded' && minister.officeId) {
          if (court.offices[minister.officeId] === minister.id) {
            court.offices[minister.officeId] = null;
          }
          minister.officeId = null;
        }
        if (court.factions[minister.factionId]) {
          court.factions[minister.factionId].power = clamp100(
            court.factions[minister.factionId].power - (op.severity === 'imprisoned' ? 6 : 3)
          );
        }

        return {
          slicePatches: { court },
          summary: `${minister.name}被${PENALTY_LABEL[op.severity]}，朝堂反弹 ${backlash}`,
          previewImpact: { courtBacklash: backlash, hookUsed: hookStrength },
          events: [
            {
              type: 'MINISTER_PUNISHED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                ministerId: minister.id,
                ministerName: minister.name,
                clanId: minister.clanId,
                factionId: minister.factionId,
                severity: op.severity,
                backlash,
              },
            },
          ],
        };
      },
    },

    BLACKMAIL_MINISTER: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        if (!state.espionage.hooks[op.ministerId]?.investigated || state.espionage.hooks[op.ministerId].consumed) {
          return { ok: false, code: 'HOOK_REQUIRED', reason: '须先由锦衣卫查获该臣阴私把柄方可留中敲打' };
        }
        return { ok: true, summary: `暖阁独召 ${minister.name} 示以黑档留中不发，收其死力` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const minister = court.ministers[op.ministerId];
        minister.loyalty = Math.max(minister.loyalty, balanceConfig.espionage.blackmailLoyaltyFloor);
        minister.blackmailed = true;

        return {
          slicePatches: { court },
          summary: `${minister.name} 汗出如浆叩谢不杀之恩，嗣后奉旨执行率跃升`,
          events: [
            {
              type: 'MINISTER_BLACKMAILED',
              visibility: VISIBILITY_LEVELS.SECRET,
              payload: { ministerId: minister.id, ministerName: minister.name },
            },
          ],
        };
      },
    },

    RESOLVE_MEMORIAL: {
      allowedRoles: [ACTOR_ROLES.PLAYER],
      validate(state, op) {
        const mem = (state.court.pendingMemorials || []).find(m => m.id === op.memorialId);
        if (!mem) return { ok: false, code: 'MEMORIAL_NOT_FOUND', reason: '该本章已批阅或不存在' };
        return { ok: true, summary: `御笔朱批 ${mem.title}` };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const idx = court.pendingMemorials.findIndex(m => m.id === op.memorialId);
        const [mem] = court.pendingMemorials.splice(idx, 1);
        const chosen = mem.options?.find(o => o.id === op.optionId) || null;
        const rescriptText = op.rescriptText || chosen?.rescriptText || '知道了，该部知道。';

        return {
          slicePatches: { court },
          summary: `批红本章 ${mem.title}：「${rescriptText}」`,
          events: [
            {
              type: 'MEMORIAL_RESCRIPTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                memorialId: mem.id,
                title: mem.title,
                optionId: op.optionId || 'custom',
                rescriptText,
              },
            },
          ],
        };
      },
    },

    QUEUE_EDICT: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const title = String(op.title || '').trim();
        if (!title || title.length > 120) {
          return { ok: false, code: 'INVALID_EDICT_TITLE', reason: '诏旨标题需在 1~120 字之间' };
        }
        const handlerId = op.handlerId || state.court.offices.grand_secretary;
        const handler = state.court.ministers[handlerId] || Object.values(state.court.ministers)[0];
        if (!handler) {
          return { ok: false, code: 'NO_HANDLER_MINISTER', reason: '朝堂无可用承办堂官' };
        }
        return { ok: true, summary: `颁降圣旨《${title}》，交 ${handler.name} 奉行` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const title = String(op.title).trim();
        const handlerId = op.handlerId || court.offices.grand_secretary;
        const handler = court.ministers[handlerId] || Object.values(court.ministers)[0];
        const cabinetStance = ['endorse', 'neutral', 'oppose'].includes(op.cabinetStance)
          ? op.cabinetStance
          : 'neutral';
        const kaochengUnlocked = Boolean(state.fiscal.reforms?.kaocheng?.unlocked);
        const expectedExecRate = computeEdictExecutionRate(
          handler,
          state.emperor.dread,
          { cabinetStance, kaochengUnlocked },
          balanceConfig.execution
        );

        const edict = {
          id: `edict_t${state.meta.turn}_${court.queuedEdicts.length + 1}`,
          title,
          handlerId: handler.id,
          handlerName: handler.name,
          cabinetStance,
          expectedExecRate,
        };
        court.queuedEdicts.push(edict);

        return {
          slicePatches: { court },
          summary: `用宝颁诏《${title}》，预计政令执行率 ${Math.round(expectedExecRate * 100)}%`,
          previewImpact: { expectedExecRate, handlerName: handler.name },
          events: [
            {
              type: 'EDICT_QUEUED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: edict,
            },
          ],
        };
      },
    },

    SUPPLEMENT_ASSIGNMENT_RETURN: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const item = state.court.pendingMemorials.find(m => m.id === op.memorialId);
        if (item?.category !== 'assignment_return' || item.options.some(o => o.id === 'personal')) {
          return { ok: false, reason: '复命折已批或已有补议' };
        }
        if (op.option?.id !== 'personal' || !op.option.ops?.every(o => SAFE_EMERGENT_OPTION_OPS.has(o.type))) {
          return { ok: false, reason: '补议条款无效' };
        }
        return { ok: true };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const item = court.pendingMemorials.find(m => m.id === op.memorialId);
        item.options.push(structuredClone(op.option));
        return { slicePatches: { court }, summary: '御案添议 · ' + op.option.label, events: [] };
      },
    },

    INJECT_EMERGENT_MEMORIAL: {
      allowedRoles: [ACTOR_ROLES.SYSTEM, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const sanitized = sanitizeEmergentMemorialInput(
          op.memorial,
          state,
          (state.court.pendingMemorials?.length || 0) + 1
        );
        if (!sanitized) {
          return { ok: false, code: 'INVALID_EMERGENT_MEMORIAL', reason: '突发奇遇奏折格式不完整或无有效选项' };
        }
        return { ok: true, summary: `急递呈上突发奇遇奏折 ${sanitized.title}` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const maxCap = balanceConfig.court?.maxPendingMemorials ?? 5;
        const seq = (court.pendingMemorials?.length || 0) + 1;
        const cleanMem = sanitizeEmergentMemorialInput(op.memorial, state, seq);

        if (op.nextMonth) {
          court.scheduledMemorials ??= [];
          court.scheduledMemorials.push(cleanMem);
          return { slicePatches: { court }, summary: '下月呈递' + cleanMem.title, events: [] };
        }

        // Deduplicate by templateId or title
        const existingIdx = court.pendingMemorials.findIndex(
          m => (cleanMem.templateId && m.templateId === cleanMem.templateId) || m.title === cleanMem.title
        );
        if (existingIdx >= 0) {
          court.pendingMemorials.splice(existingIdx, 1);
        }

        // Preserve urgent Jinyiwei hook confiscation memorial above all else when evicting at cap
        while (court.pendingMemorials.length >= maxCap) {
          let dropIdx = -1;
          for (let i = court.pendingMemorials.length - 1; i >= 0; i--) {
            const m = court.pendingMemorials[i];
            if (m.templateId !== 'tpl_hook_confiscation' && m.urgency !== 'urgent' && !requiresImperialReview(m)) {
              dropIdx = i;
              break;
            }
          }
          if (dropIdx < 0) {
            for (let i = court.pendingMemorials.length - 1; i >= 0; i--) {
              if (court.pendingMemorials[i].templateId !== 'tpl_hook_confiscation' && !requiresImperialReview(court.pendingMemorials[i])) {
                dropIdx = i;
                break;
              }
            }
          }
          makeRoomForMemorial(court, dropIdx >= 0 ? dropIdx : court.pendingMemorials.length - 1);
        }

        court.pendingMemorials.unshift(cleanMem);

        return {
          slicePatches: { court },
          summary: `突发奇遇奏折《${cleanMem.title}》已置顶呈上御案`,
          previewImpact: { memorialId: cleanMem.id, title: cleanMem.title },
          events: [
            {
              type: 'EMERGENT_MEMORIAL_INJECTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                memorialId: cleanMem.id,
                title: cleanMem.title,
                category: cleanMem.category,
                source: cleanMem.source,
              },
            },
          ],
        };
      },
    },

    SHIFT_COURT_FACTION: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const hasFaction = Boolean(op.factionId && state.court.factions[op.factionId]);
        const hasMinister = Boolean(op.ministerId && state.court.ministers[op.ministerId]);
        const hasBalance = typeof op.balanceDelta === 'number' && Number.isFinite(op.balanceDelta);
        if (!hasFaction && !hasMinister && !hasBalance) {
          return { ok: false, code: 'INVALID_COURT_SHIFT_TARGET', reason: '未指定有效的朝堂党派、大臣或制衡项' };
        }
        return { ok: true, summary: '调整朝堂党派势力与臣工忠望' };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const notes = [];
        const payload = {};

        if (op.factionId && court.factions[op.factionId]) {
          const delta = clamp(Math.round(Number(op.powerDelta) || 0), -20, 20);
          const f = court.factions[op.factionId];
          f.power = clamp100(f.power + delta);
          payload.factionId = f.id;
          payload.factionName = f.name;
          payload.powerDelta = delta;
          if (delta !== 0) notes.push(`${f.name}势力 ${delta > 0 ? '+' : ''}${delta}`);
        }

        if (op.ministerId && court.ministers[op.ministerId]) {
          const m = court.ministers[op.ministerId];
          const loyaltyDelta = clamp(Math.round(Number(op.loyaltyDelta) || 0), -20, 20);
          const prestigeDelta = clamp(Math.round(Number(op.prestigeDelta) || 0), -20, 20);
          const ambitionDelta = clamp(Math.round(Number(op.ambitionDelta) || 0), -20, 20);
          const integrityDelta = clamp(Math.round(Number(op.integrityDelta) || 0), -20, 20);

          if (loyaltyDelta) {
            m.loyalty = clamp100(m.loyalty + loyaltyDelta);
            notes.push(`${m.name}忠诚 ${loyaltyDelta > 0 ? '+' : ''}${loyaltyDelta}`);
          }
          if (prestigeDelta) {
            m.prestige = clamp100(m.prestige + prestigeDelta);
            notes.push(`${m.name}威望 ${prestigeDelta > 0 ? '+' : ''}${prestigeDelta}`);
          }
          if (ambitionDelta) {
            m.ambition = clamp100((m.ambition ?? 40) + ambitionDelta);
            notes.push(`${m.name}野心 ${ambitionDelta > 0 ? '+' : ''}${ambitionDelta}`);
          }
          if (integrityDelta) {
            m.integrity = clamp100((m.integrity ?? 60) + integrityDelta);
          }
          payload.ministerId = m.id;
          payload.ministerName = m.name;
          payload.loyaltyDelta = loyaltyDelta;
          payload.prestigeDelta = prestigeDelta;
        }

        if (typeof op.balanceDelta === 'number' && Number.isFinite(op.balanceDelta)) {
          const bDelta = clamp(Math.round(op.balanceDelta), -20, 20);
          court.cabinetVsEunuchBalance = clamp100(court.cabinetVsEunuchBalance + bDelta);
          payload.balanceDelta = bDelta;
          if (bDelta !== 0) notes.push(`内外廷天平 ${bDelta > 0 ? '偏内阁+' : '偏司礼'}${bDelta}`);
        }

        const summary = notes.length ? `朝局变动：${notes.join('，')}` : '朝堂暗流微澜';
        payload.summary = summary;

        return {
          slicePatches: { court },
          summary,
          previewImpact: payload,
          events: [
            {
              type: 'COURT_FACTION_SHIFTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload,
            },
          ],
        };
      },
    },

    FORCE_SET_COURT_BALANCE: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate() {
        return { ok: true };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        court.cabinetVsEunuchBalance = clamp(op.value, 0, 100);
        return { slicePatches: { court }, events: [] };
      },
    },

    RECRUIT_EXAM_MINISTER: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const name = String(op.name || '').trim();
        if (!name || name.length > 24) {
          return { ok: false, code: 'INVALID_MINISTER_NAME', reason: '新科进士姓名须在 1~24 字之间' };
        }
        const examCount = Object.keys(state.court.ministers || {}).filter(id => id.startsWith('m_exam_')).length;
        if (examCount >= MAX_EXAM_MINISTERS) {
          return {
            ok: false,
            code: 'EXAM_MINISTER_LIMIT_REACHED',
            reason: `殿试新入朝臣工已满 ${MAX_EXAM_MINISTERS} 名上限，请先裁冗汰换`,
          };
        }
        if (op.officeId && !(op.officeId in state.court.offices)) {
          return { ok: false, code: 'OFFICE_NOT_FOUND', reason: '查无此官职' };
        }
        const targetTitle = op.officeId ? OFFICE_TITLE_MAP[op.officeId] || op.officeId : '侍读学士·候补清流';
        return { ok: true, summary: `殿试钦点「${name}」入朝，拟授${targetTitle}` };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const name = String(op.name).trim().slice(0, 24);
        let seq = Object.keys(court.ministers || {}).filter(id => id.startsWith('m_exam_')).length + 1;
        while (court.ministers[`m_exam_${String(seq).padStart(3, '0')}`]) {
          seq += 1;
        }
        const id = `m_exam_${String(seq).padStart(3, '0')}`;

        const factionId =
          op.factionId && court.factions[op.factionId]
            ? op.factionId
            : court.factions.imperial_loyalist
              ? 'imperial_loyalist'
              : court.factions.qingliu
                ? 'qingliu'
                : Object.keys(court.factions)[0] || 'qingliu';

        const governance = clampExamStat(op.governance, 78);
        const loyalty = clampExamStat(op.loyalty, 80);
        const integrity = clampExamStat(op.integrity, 82);
        const ambition = clampExamStat(op.ambition, 35);
        const prestige = clampExamStat(op.prestige, 68);
        const specialty = String(op.specialty || '策论经世').trim().slice(0, 32) || '策论经世';
        const examEssay = String(op.examEssay || '').trim().slice(0, 300);
        const clanId = op.clanId ? String(op.clanId).trim().slice(0, 48) : null;

        let assignedOfficeId = null;
        let replacedMinisterId = null;
        let replacedMinisterName = null;
        if (op.officeId && op.officeId in court.offices) {
          const currentHolderId = court.offices[op.officeId];
          const allowReplace = op.replaceExisting !== false;
          if (!currentHolderId || allowReplace) {
            if (currentHolderId && court.ministers[currentHolderId]) {
              replacedMinisterId = currentHolderId;
              replacedMinisterName = court.ministers[currentHolderId].name;
              court.ministers[currentHolderId].officeId = null;
            }
            court.offices[op.officeId] = id;
            assignedOfficeId = op.officeId;
          }
        }

        const officeTitle = assignedOfficeId
          ? OFFICE_TITLE_MAP[assignedOfficeId] || assignedOfficeId
          : '侍读学士·候补清流';
        const eraPrefix = `${state.calendar.eraName}${state.calendar.eraYear}年`;
        const minister = {
          id,
          name,
          spriteKey: op.spriteKey || undefined,
          courtesy: '新科进士',
          officeId: assignedOfficeId,
          reserveTitle: assignedOfficeId ? null : '侍读学士·候补清流',
          clanId,
          factionId,
          governance,
          loyalty,
          integrity,
          ambition,
          prestige,
          specialty,
          examEssay,
          examRecruited: true,
          personaId: String(op.personaId || id).trim().slice(0, 64) || id,
          examTurn: state.meta.turn,
          bio: examEssay
            ? `${eraPrefix}殿试钦点，擅${specialty}：「${examEssay.slice(0, 90)}」`
            : `${eraPrefix}殿试钦点，以${specialty}见长，${officeTitle}。`,
        };
        court.ministers[id] = minister;

        const replaceNote = replacedMinisterName ? `（替下原任${replacedMinisterName}）` : '';
        return {
          slicePatches: { court },
          summary: `钦点状元「${name}」入朝，授${officeTitle}${replaceNote}`,
          previewImpact: {
            ministerId: id,
            officeId: assignedOfficeId,
            officeTitle,
            governance,
            loyalty,
            integrity,
            ambition,
            prestige,
            replacedMinisterId,
          },
          events: [
            {
              type: 'EXAM_MINISTER_RECRUITED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                ministerId: id,
                ministerName: name,
                officeId: assignedOfficeId,
                officeTitle,
                replacedMinisterId,
                replacedMinisterName,
                factionId,
                factionName: court.factions[factionId]?.name || factionId,
                governance,
                loyalty,
                integrity,
                ambition,
                prestige,
                specialty,
                clanId,
              },
            },
          ],
        };
      },
    },

    SET_GOVERNANCE_MODE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const valid = ['personal', 'chancellor', 'eunuch'];
        if (!valid.includes(op.mode)) {
          return { ok: false, code: 'INVALID_GOVERNANCE_MODE', reason: '无效的治国理政模式' };
        }
        return { ok: true, summary: `调整治国方式为 ${op.mode}` };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const prevMode = court.governanceMode || 'personal';
        court.governanceMode = op.mode;
        if (op.mode === 'personal') {
          court.delegatedMonths = 0;
        } else if (prevMode === 'personal') {
          court.delegatedMonths = Math.max(1, Number(court.delegatedMonths || 0));
        }
        if (op.mode === 'chancellor') {
          court.cabinetVsEunuchBalance = clamp100((court.cabinetVsEunuchBalance ?? 50) + 8);
        } else if (op.mode === 'eunuch') {
          court.cabinetVsEunuchBalance = clamp100((court.cabinetVsEunuchBalance ?? 50) - 10);
        }
        const modeLabel =
          op.mode === 'chancellor' ? '全权委政内阁首辅' : op.mode === 'eunuch' ? '司礼监秉笔代批' : '乾纲独断 · 皇帝亲政';
        return {
          slicePatches: { court },
          summary: `朝政模式切换：${modeLabel}`,
          previewImpact: { governanceMode: op.mode, delegatedMonths: court.delegatedMonths },
          events: [
            {
              type: 'GOVERNANCE_MODE_CHANGED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { prevMode, mode: op.mode, modeLabel },
            },
          ],
        };
      },
    },

    DELEGATE_RESOLVE_MEMORIALS: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const office = op.delegateRole === 'eunuch' ? 'ceremonial_eunuch' : 'grand_secretary';
        if (!state.court.ministers[state.court.offices[office]]) return { ok: false, reason: '此职空缺，请先任命' };
        if (!['chancellor', 'eunuch'].includes(op.delegateRole)) {
          return { ok: false, code: 'INVALID_DELEGATE_ROLE', reason: '须指定首辅或司礼监代为批阅' };
        }
        return { ok: true, summary: '委任重臣代批御案积压奏折' };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const isEunuch = op.delegateRole === 'eunuch';
        const officeKey = isEunuch ? 'ceremonial_eunuch' : 'grand_secretary';
        const holderId = court.offices?.[officeKey];
        const delegate = court.ministers[holderId];
        const pending = Array.isArray(court.pendingMemorials) ? court.pendingMemorials : [];
        const resolvedTitles = pending.filter(m => !requiresImperialReview(m)).map(m => m.title);
        court.pendingMemorials = pending.filter(requiresImperialReview);

        if (delegate) {
          const faction = court.factions?.[delegate.factionId];
          if (faction) {
            faction.power = clamp100(faction.power + (isEunuch ? 6 : 5));
          }
          delegate.ambition = clamp100((delegate.ambition ?? 40) + 3);
          delegate.prestige = clamp100((delegate.prestige ?? 60) + 4);
        }
        court.cabinetVsEunuchBalance = clamp100((court.cabinetVsEunuchBalance ?? 50) + (isEunuch ? -6 : 6));

        const roleLabel = isEunuch ? '司礼监掌印' : '内阁首辅';
        const holderName = delegate?.name || roleLabel;
        return {
          slicePatches: { court },
          summary: `${roleLabel}·${holderName}已代批御案奏折 ${resolvedTitles.length} 份`,
          previewImpact: {
            delegateRole: op.delegateRole,
            delegateName: holderName,
            resolvedCount: resolvedTitles.length,
            resolvedTitles,
          },
          events: [
            {
              type: 'DELEGATE_GOVERNANCE_REPORT',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                delegateRole: op.delegateRole,
                roleLabel,
                delegateName: holderName,
                resolvedCount: resolvedTitles.length,
                resolvedTitles,
                delegatedMonths: court.delegatedMonths,
              },
            },
          ],
        };
      },
    },

    DISMISS_MEMORIAL_BY_RESCRIPT: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const idx = (state.court.pendingMemorials || []).findIndex(m => m.id === op.memorialId);
        if (idx < 0) {
          return { ok: false, code: 'MEMORIAL_NOT_FOUND', reason: '该奏折已批结归档' };
        }
        return { ok: true, summary: '御笔手写朱批归档' };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const idx = court.pendingMemorials.findIndex(m => m.id === op.memorialId);
        const [mem] = court.pendingMemorials.splice(idx, 1);
        return {
          slicePatches: { court },
          summary: `御笔亲批《${mem.title}》已用印颁行`,
          previewImpact: { memorialId: mem.id, title: mem.title },
          events: [
            {
              type: 'MEMORIAL_RESCRIPTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                memorialId: mem.id,
                title: mem.title,
                rescriptText: String(op.rescriptText || '钦此').slice(0, 180),
                handwritten: true,
              },
            },
          ],
        };
      },
    },
  },

  phases: {
    edict_execution({ state, balanceConfig }) {
      const court = structuredClone(state.court);
      const events = [];
      const kaochengUnlocked = Boolean(state.fiscal.reforms?.kaocheng?.unlocked);

      for (const edict of court.queuedEdicts) {
        const handler = court.ministers[edict.handlerId] || Object.values(court.ministers)[0];
        const execRate = computeEdictExecutionRate(
          handler,
          state.emperor.dread,
          { cabinetStance: edict.cabinetStance, kaochengUnlocked },
          balanceConfig.execution
        );
        events.push({
          type: 'EDICT_EXECUTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: {
            edictId: edict.id,
            title: edict.title,
            handlerId: handler.id,
            handlerName: handler.name,
            execRate,
          },
        });
      }
      court.queuedEdicts = [];
      // If Emperor has delegated court governance (全权委政首辅 / 司礼监代批), simulate monthly regent drift!
      const govMode = court.governanceMode || 'personal';
      if (govMode === 'chancellor' || govMode === 'eunuch') {
        const isEunuch = govMode === 'eunuch';
        const officeKey = isEunuch ? 'ceremonial_eunuch' : 'grand_secretary';
        const holderId = court.offices?.[officeKey];
        const holder = court.ministers[holderId];
        if (!holder) {
          court.governanceMode = 'personal';
          court.delegatedMonths = 0;
          return { slicePatches: { court }, events };
        }
        court.delegatedMonths = Number(court.delegatedMonths || 0) + 1;
        const autoHandledCount = Math.min(2, court.pendingMemorials.length);
        const autoTitles = [];
        for (let i = 0; i < autoHandledCount; i++) {
          const dropIdx = court.pendingMemorials.findIndex(m => m.urgency !== 'urgent' && !requiresImperialReview(m));
          if (dropIdx >= 0) {
            const [removed] = court.pendingMemorials.splice(dropIdx, 1);
            if (removed?.title) autoTitles.push(removed.title);
          }
        }
        if (holder) {
          const f = court.factions?.[holder.factionId];
          if (f) f.power = clamp100(f.power + 3);
          holder.ambition = clamp100((holder.ambition ?? 40) + 2);
          holder.prestige = clamp100((holder.prestige ?? 60) + 2);
        }
        events.push({
          type: 'DELEGATE_GOVERNANCE_REPORT',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: {
            delegateRole: govMode,
            roleLabel: isEunuch ? '司礼监掌印' : '内阁首辅',
            delegateName: holder?.name || (isEunuch ? '司礼监' : '首辅'),
            resolvedCount: autoTitles.length,
            resolvedTitles: autoTitles,
            delegatedMonths: court.delegatedMonths,
          },
        });
      }

      return { slicePatches: { court }, events };
    },

    events_and_chronicle({ state, turn, rng, turnEvents, balanceConfig }) {
      const court = structuredClone(state.court);
      const maxCap = balanceConfig.court?.maxPendingMemorials ?? 5;
      const spawnTarget = balanceConfig.court?.monthlyMemorialSpawnCount ?? 2;
      const existingTemplates = new Set((court.pendingMemorials || []).map(m => m.templateId));

      const candidates = MEMORIAL_CATALOG.templates.filter(
        tpl => !existingTemplates.has(tpl.id) && evaluateMemorialTrigger(tpl.trigger, state)
      );

      const events = [];
      let spawned = 0;
      const pool = [...candidates];

      // Guarantee newly acquired Jinyiwei hook secret report preempts routine memorials immediately!
      const hookJustAcquired = (turnEvents || []).some(e => e.type === 'HOOK_ACQUIRED');
      const hookIdx = hookJustAcquired ? pool.findIndex(t => t.id === 'tpl_hook_confiscation') : -1;
      if (hookIdx >= 0) {
        const [urgentHookTpl] = pool.splice(hookIdx, 1);
        if (court.pendingMemorials.length >= maxCap) {
          const dropIdx = court.pendingMemorials.findIndex(m => m.urgency !== 'urgent' && !requiresImperialReview(m));
          makeRoomForMemorial(court, dropIdx >= 0 ? dropIdx : 0);
        }
        const mem = instantiateDynamicMemorial(urgentHookTpl, state, turn + 1);
        court.pendingMemorials.unshift(mem);
        spawned += 1;
        events.push({
          type: 'DYNAMIC_MEMORIAL_SUBMITTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: { memorialId: mem.id, title: mem.title, category: mem.category },
        });
      }

      // New appointments receive a first assignment before routine paperwork.
      while (court.scheduledMemorials?.length) {
        if (court.pendingMemorials.length >= maxCap) {
          const routine = court.pendingMemorials.findLastIndex(m => m.urgency !== 'urgent' && !requiresImperialReview(m));
          if (routine < 0) break;
          court.pendingMemorials.splice(routine, 1);
        }
        const memorial = court.scheduledMemorials.shift();
        court.pendingMemorials.unshift(memorial);
        events.push({
          type: 'DYNAMIC_MEMORIAL_SUBMITTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: { memorialId: memorial.id, title: memorial.title, category: memorial.category },
        });
      }

      while (court.pendingMemorials.length < maxCap && spawned < spawnTarget && pool.length > 0) {
        const totalWeight = pool.reduce((s, c) => s + (c.weight || 50), 0);
        let ticket = rng.nextFloat() * totalWeight;
        let chosenIdx = 0;
        for (let i = 0; i < pool.length; i++) {
          ticket -= pool[i].weight || 50;
          if (ticket <= 0) {
            chosenIdx = i;
            break;
          }
        }
        const [pickedTpl] = pool.splice(chosenIdx, 1);
        const mem = instantiateDynamicMemorial(pickedTpl, state, turn + 1);
        court.pendingMemorials.push(mem);
        spawned += 1;
        events.push({
          type: 'DYNAMIC_MEMORIAL_SUBMITTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: { memorialId: mem.id, title: mem.title, category: mem.category },
        });
      }

      // Autonomous court undercurrents: high-ambition, low-loyalty ministers stir faction intrigue!
      const intrigueRng = rng.fork('autonomous_intrigue');
      const schemers = Object.values(court.ministers)
        .filter(
          m =>
            !m.blackmailed &&
            !state.espionage.hooks?.[m.id]?.investigated &&
            (m.ambition ?? 0) >= 50 &&
            (m.loyalty ?? 100) <= 75
        )
        .sort((a, b) => (b.ambition - b.loyalty) - (a.ambition - a.loyalty) || a.id.localeCompare(b.id));

      if (schemers.length > 0) {
        const schemer = schemers[0];
        const intrigueProb = clamp(
          ((schemer.ambition - 40) / 100) * (1 - schemer.loyalty / 115) + 0.1,
          0.08,
          0.34
        );
        if (intrigueRng.chance(intrigueProb)) {
          const faction = court.factions[schemer.factionId];
          const powerGain = intrigueRng.nextInt(3, 6);
          if (faction) {
            faction.power = clamp100(faction.power + powerGain);
          }
          const rivals = Object.values(court.ministers)
            .filter(m => m.id !== schemer.id && m.officeId && m.factionId !== schemer.factionId)
            .sort((a, b) => a.id.localeCompare(b.id));
          const rival = rivals.length > 0 ? intrigueRng.pick(rivals) : null;
          if (rival && court.factions[rival.factionId]) {
            court.factions[rival.factionId].power = clamp100(court.factions[rival.factionId].power - 2);
          }

          const intrigueTplId = `intrigue_${schemer.id}`;
          const alreadyHasIntrigue = court.pendingMemorials.some(m => m.templateId === intrigueTplId);
          if (!alreadyHasIntrigue) {
            const intrigueMem = buildAutonomousIntrigueMemorial(schemer, rival, { ...state, court }, turn + 1);
            if (court.pendingMemorials.length < maxCap) {
              court.pendingMemorials.push(intrigueMem);
            } else {
              const dropIdx = court.pendingMemorials.findIndex(
                m => m.templateId !== 'tpl_hook_confiscation' && m.urgency === 'normal'
              );
              if (dropIdx >= 0) {
                court.pendingMemorials.splice(dropIdx, 1);
                court.pendingMemorials.push(intrigueMem);
              }
            }
          }

          events.push({
            type: 'MINISTER_INTRIGUE_ERUPTED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: {
              ministerId: schemer.id,
              ministerName: schemer.name,
              factionId: schemer.factionId,
              factionName: faction?.name || schemer.factionId,
              rivalName: rival?.name || null,
              powerGain,
            },
          });
        }
      }

      return { slicePatches: { court }, events };
    },
  },
});
