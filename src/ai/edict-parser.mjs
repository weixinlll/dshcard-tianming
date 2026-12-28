import { supplyTarget } from './fiscal-dialogue.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';

/**
 * Deterministic classical/vernacular Edict Parser covering all 8 domains.
 */
export function interpretFreeformEdictOffline(text, perceivedView) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const proposedOps = [];

  if (/抄家|籍没|抄没/.test(raw)) {
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name) || (m.hookStrength !== 'none' && !m.hookConsumed && /贪|外戚|勋戚/.test(raw))) {
        proposedOps.push({ type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: m.id });
        proposedOps.push({ type: 'CONSUME_MINISTER_HOOK', ministerId: m.id });
        break;
      }
    }
  }
  if (/暗查|密查|锦衣卫|镇抚司|缇骑|皇城司|亲事官/.test(raw)) {
    let matchedAny = false;
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name)) {
        proposedOps.push({ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: m.id });
        matchedAny = true;
      }
    }
    if (!matchedAny && /清查账|核账|黄册|太仓/.test(raw)) {
      proposedOps.push({ type: 'TIGHTEN_AUDIT_SWEEP' });
    }
  }
  if (/清查账|突击查账|核对黄册/.test(raw) && !proposedOps.some(o => o.type === 'TIGHTEN_AUDIT_SWEEP')) {
    proposedOps.push({ type: 'TIGHTEN_AUDIT_SWEEP' });
  }
  if (/内帑|发内库|私库济边/.test(raw)) {
    proposedOps.push({
      type: 'TRANSFER_INNER_TREASURY',
      amount: Math.min(200000, Math.max(50000, perceivedView.fiscalView.innerTreasury)),
    });
  }
  if (/考成|磨勘法/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'kaocheng' });
  }
  if (/清丈|丈量田亩/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'land_survey' });
  }
  if (/红夷|火器|大炮|床弩|佛郎机/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'red_barbarian_cannon' });
  }
  if (/禁海|片板不许|禁止通商|不许开海|重申海禁|严守海禁/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'strict' });
  } else if (/开海|通商|弛禁|解除海禁|月港给引|开放市舶/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' });
  } else if (/海禁/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'strict' });
  }
  if (/挑浚|疏浚|运河|漕运/.test(raw)) {
    proposedOps.push({ type: 'DREDGE_GRAND_CANAL' });
  }
  if (/议和|议款|马市|休兵/.test(raw)) {
    proposedOps.push({ type: 'SIGN_FRONTIER_TRUCE' });
  }
  if (/招抚|流民归农|安抚饥民/.test(raw)) {
    proposedOps.push({ type: 'RESETTLE_VAGRANTS' });
  }
  if (/裁抑宗禄|核减宗禄|裁减宗藩/.test(raw)) {
    proposedOps.push({ type: 'CURB_CLAN_STIPEND' });
  }
  if (/经筵|东宫讲学|教习皇嗣/.test(raw)) {
    proposedOps.push({ type: 'TUTOR_IMPERIAL_HEIR' });
  }
  if (/减税|轻徭薄赋|宽农|蠲免/.test(raw)) {
    proposedOps.push({
      type: 'ADJUST_FISCAL_LEVER',
      lever: 'landTaxRate',
      value: Math.max(10, perceivedView.fiscalView.levers.landTaxRate - 10),
    });
  }
  if (/加派|加税|催科|辽饷/.test(raw)) {
    proposedOps.push({
      type: 'ADJUST_FISCAL_LEVER',
      lever: 'landTaxRate',
      value: Math.min(90, perceivedView.fiscalView.levers.landTaxRate + 10),
    });
  }
  if (/发粮|调粮|运粮|拨粮|赈济|驰援|军粮/.test(raw)) {
    const matched = supplyTarget(perceivedView, raw);
    if (matched) {
      proposedOps.push({ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: matched.id });
    }
  }
  if (/革职|罢官|下狱|诏狱|申饬/.test(raw)) {
    const severity = /下狱|诏狱/.test(raw) ? 'imprisoned' : /革职|罢官/.test(raw) ? 'dismissed' : 'reprimanded';
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name)) {
        proposedOps.push({ type: 'PUNISH_MINISTER', ministerId: m.id, severity });
      }
    }
  }

  if (proposedOps.length === 0) {
    proposedOps.push({
      type: 'QUEUE_EDICT',
      title: raw.slice(0, 60),
      cabinetStance: 'neutral',
    });
  }

  return proposedOps;
}

export async function interpretFreeformEdict(text, perceivedView, { agent, acceptAgent, aiConfig = null } = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ops: [], source: 'empty' };

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const ministerRoster = Object.values(perceivedView.courtView.ministers).map(m => ({
        id: m.id,
        name: m.name,
        officeId: m.officeId,
        hooked: m.hookStrength !== 'none' && !m.hookConsumed,
      }));
      const garrisonIds = Object.keys(perceivedView.militaryView.garrisons || {});
      const system = [
        '你是《天命·山河》司礼监拟旨解析器。将皇帝口谕解析为合法的 StateOp JSON 对象：{"ops":[...]}，禁止输出 Markdown。',
        '允许的 op.type：',
        '- ADJUST_FISCAL_LEVER {lever:"landTaxRate"|"frontierStipendRate"|"reliefBudget"|"espionageBudget", value:0..100}',
        '- TRANSFER_INNER_TREASURY {amount:正整数}',
        '- CONFISCATE_ILLICIT_ESTATE {ministerId}',
        '- START_REFORM {reformId:"single_whip"|"kaocheng"|"land_survey"|"maritime_trade"|"red_barbarian_cannon"}',
        '- DISPATCH_JINYIWEI_INVESTIGATION {targetMinisterId}',
        '- TIGHTEN_AUDIT_SWEEP {}',
        '- PUNISH_MINISTER {ministerId, severity:"reprimanded"|"dismissed"|"imprisoned"}',
        '- BLACKMAIL_MINISTER {ministerId}',
        '- ALLOCATE_EMERGENCY_SUPPLY {garrisonId}',
        '- DREDGE_GRAND_CANAL {}',
        '- BOOST_GARRISON_MORALE {bonus:8}',
        '- SET_SEA_BAN_POLICY {policy:"strict"|"licensed_trade"}',
        '- SIGN_FRONTIER_TRUCE {}',
        '- RESETTLE_VAGRANTS {}',
        '- CURB_CLAN_STIPEND {}',
        '- TUTOR_IMPERIAL_HEIR {}',
        '- QUEUE_EDICT {title, handlerId?, cabinetStance?:"endorse"|"neutral"|"oppose"}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: 'imperial-edict-interpreter',
          system,
          prompt: JSON.stringify({ digest, ministerRoster, garrisonIds, emperorDecree: cleanText }),
          aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (Array.isArray(parsed?.ops) && parsed.ops.length > 0) {
        acceptAgent?.(response);
        return { ops: parsed.ops, source: 'llm' };
      }
    } catch {
      // Fall through cleanly to deterministic offline engine
    }
  }

  return {
    ops: interpretFreeformEdictOffline(cleanText, perceivedView),
    source: 'offline_rule',
  };
}
