/**
 * Layer 3 AI Bridge Ports & Deterministic Offline Dual-Engine Fallback
 * LLMs NEVER mutate WorldState directly — they consume scoped StateDigests
 * and return candidate StateOp[] validated by Layer 1 CommandBus.
 */

export function buildScopedStateDigest(perceivedView, { viewerRole = 'emperor', ministerId = null, consortId = null } = {}) {
  const cal = perceivedView.calendar;
  const fis = perceivedView.fiscalView;
  const baseDigest = {
    era: `${cal.dynastyName}·${cal.eraName}${cal.eraYear}年${cal.month}月（${cal.season}）`,
    treasuryReported: fis.treasuryReported,
    granaryReported: fis.granaryReported,
    psiRange: perceivedView.strataView.psiEstimate,
    seaBanPolicy: perceivedView.diplomacyView.seaBanPolicy,
  };

  if (viewerRole === 'emperor') {
    return Object.freeze({
      ...baseDigest,
      innerTreasury: fis.innerTreasury,
      treasuryAuditedEstimate: fis.treasuryAuditedEstimate,
      activeAgents: `${perceivedView.espionageView.agentsActive}/${perceivedView.espionageView.agentsTotal}`,
    });
  }

  if (viewerRole === 'consort' && consortId) {
    const consort = perceivedView.haremView.consorts?.[consortId] || null;
    return Object.freeze({
      ...baseDigest,
      viewerConsortId: consortId,
      consortName: consort?.name || '',
      consortTitle: consort?.title || '',
      favor: consort?.favor ?? 50,
    });
  }

  const minister = ministerId ? perceivedView.courtView.ministers?.[ministerId] : null;
  return Object.freeze({
    ...baseDigest,
    viewerMinisterId: ministerId,
    ministerName: minister?.name || '',
    officeTitle: minister?.officeTitle || '',
    factionName: minister?.factionName || '',
  });
}

/**
 * Deterministic keyword fallback interpreter when playing offline or without an LLM provider.
 */
export function interpretFreeformEdictOffline(text, perceivedView) {
  const raw = String(text || '').trim();
  if (!raw) return [];
  const proposedOps = [];

  if (/暗查|密查|锦衣卫|镇抚司|缇骑/.test(raw)) {
    for (const m of Object.values(perceivedView.courtView.ministers)) {
      if (raw.includes(m.name)) {
        proposedOps.push({ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: m.id });
      }
    }
  }
  if (/内帑|发内库|私库济边/.test(raw)) {
    proposedOps.push({
      type: 'TRANSFER_INNER_TREASURY',
      amount: Math.min(200000, Math.max(50000, perceivedView.fiscalView.innerTreasury)),
    });
  }
  if (/考成/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'kaocheng' });
  }
  if (/清丈|丈量田亩/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'land_survey' });
  }
  if (/开海|通商|月港/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' });
  }
  if (/禁海|海禁|片板不许/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'strict' });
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
  if (/发粮|赈济|驰援辽东|军粮/.test(raw)) {
    const garrisons = Object.values(perceivedView.militaryView.garrisons || {});
    const matched = garrisons.find(g => raw.includes(g.name.slice(0, 2))) || garrisons[0];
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

  // Always allow queueing a formal imperial edict if no specific numeric lever matched
  if (proposedOps.length === 0) {
    proposedOps.push({
      type: 'QUEUE_EDICT',
      title: raw.slice(0, 60),
      cabinetStance: 'neutral',
    });
  }

  return proposedOps;
}

function extractJsonObject(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

/**
 * Dual-engine Edict Semantic Interpreter (LLM Agent when available -> deterministic offline fallback).
 */
export async function interpretFreeformEdict(text, perceivedView, { agent, acceptAgent } = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return { ops: [], source: 'empty' };

  if (typeof agent === 'function') {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
      const ministerRoster = Object.values(perceivedView.courtView.ministers).map(m => ({
        id: m.id,
        name: m.name,
        officeId: m.officeId,
      }));
      const garrisonIds = Object.keys(perceivedView.militaryView.garrisons || {});
      const system = [
        '你是《天命·山河》司礼监拟旨解析器。将皇帝口谕解析为合法的 StateOp JSON 对象：{"ops":[...]}，禁止输出 Markdown 解释。',
        '允许的 op.type 仅限：',
        '1. ADJUST_FISCAL_LEVER {lever:"landTaxRate"|"frontierStipendRate"|"reliefBudget"|"espionageBudget", value:0..100}',
        '2. TRANSFER_INNER_TREASURY {amount:正整数}',
        '3. START_REFORM {reformId:"single_whip"|"kaocheng"|"land_survey"|"maritime_trade"|"red_barbarian_cannon"}',
        '4. DISPATCH_JINYIWEI_INVESTIGATION {targetMinisterId}',
        '5. PUNISH_MINISTER {ministerId, severity:"reprimanded"|"dismissed"|"imprisoned"}',
        '6. ALLOCATE_EMERGENCY_SUPPLY {garrisonId}',
        '7. SET_SEA_BAN_POLICY {policy:"strict"|"licensed_trade"}',
        '8. QUEUE_EDICT {title, handlerId?, cabinetStance?:"endorse"|"neutral"|"oppose"}',
      ].join('\n');

      const response = await agent({
        id: 'imperial-edict-interpreter',
        system,
        prompt: JSON.stringify({ digest, ministerRoster, garrisonIds, emperorDecree: cleanText }),
      });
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

/**
 * Warm Pavilion / Kunning Palace Audience Dialogue Generator (LLM Subagent + Offline Classical Persona Fallback).
 */
export async function generateAudienceResponse({
  subjectKind = 'minister',
  subjectId,
  playerText,
  perceivedView,
  gameId = 'local',
  agent,
  acceptAgent,
  useConversation = false,
} = {}) {
  const isConsort = subjectKind === 'consort';
  const subject = isConsort
    ? perceivedView.haremView.consorts?.[subjectId] || Object.values(perceivedView.haremView.consorts || {})[0]
    : perceivedView.courtView.ministers?.[subjectId] || Object.values(perceivedView.courtView.ministers || {})[0];

  if (!subject) {
    return {
      speaker: '司礼监秉笔',
      reply: '启奏皇爷，传召之人目下不在宫禁之内。',
      emotion: '平静',
    };
  }

  const digest = buildScopedStateDigest(perceivedView, {
    viewerRole: isConsort ? 'consort' : 'minister',
    ministerId: isConsort ? null : subject.id,
    consortId: isConsort ? subject.id : null,
  });

  if (typeof agent === 'function') {
    try {
      const roleTitle = isConsort ? subject.title || '宫妃' : subject.officeTitle || '朝臣';
      const system = `你是${perceivedView.calendar.dynastyName}${roleTitle}「${subject.name}」（简介：${subject.bio || '朝廷重臣'}）。皇上正在暖阁召见你。只根据你被允许知晓的朝局摘要与皇上问话作答，保持明代古雅奏对奏章口吻（60~180字）。只返回 JSON：{"reply":"奏对正文","emotion":"平静|忧虑|恳切|惶恐|欣慰"}，不要 Markdown。`;
      const callArgs = {
        id: `${gameId}:${perceivedView.meta.seed}:persona:${subject.id}`,
        system,
        prompt: JSON.stringify({ digest, emperorWords: playerText }),
      };
      if (useConversation) {
        callArgs.conversation = {
          title: `${roleTitle}·${subject.name}`,
          chapter: `${perceivedView.calendar.eraName}${perceivedView.calendar.eraYear}年`,
        };
      }
      const response = await agent(callArgs);
      const parsed = extractJsonObject(response?.text);
      if (typeof parsed?.reply === 'string' && parsed.reply.trim()) {
        acceptAgent?.(response);
        return {
          speaker: subject.name,
          reply: parsed.reply.trim().slice(0, 1200),
          emotion: String(parsed.emotion || '平静').slice(0, 24),
        };
      }
    } catch {
      // Fall through cleanly to offline classical response
    }
  }

  // Deterministic, context-aware classical Chinese fallback so Warm Pavilion works 100% offline
  let reply;
  let emotion = '恳切';
  if (isConsort) {
    reply = `妾身叩见陛下。今岁宫中用度已遵旨俭省三成，听闻前朝军国浩繁，陛下宵衣旰食，万望保重龙体。${
      subject.favor >= 75 ? '妾身已命尚宫局备下参汤，愿分圣心一二。' : '六宫静谧，惟仰圣裁。'
    }`;
    emotion = subject.favor >= 75 ? '欣慰' : '平静';
  } else if (/饷|银|税|太仓|内帑/.test(playerText)) {
    reply = `臣${subject.name}顿首谨奏：目下户部奏报太仓银约 ${(digest.treasuryReported / 10000).toFixed(1)} 万两，然九边催饷羽书日夜不绝。依臣愚见，徒加田赋恐驱良民为盗，不若核查隐漏、节流考成以固根本。`;
    emotion = '忧虑';
  } else if (/辽|边|军|兵|战/.test(playerText)) {
    reply = `臣${subject.name}伏惟圣鉴：边镇将士苦寒欠饷，士气系于粮道畅通。当务之急在固守关宁要冲、星夜解运漕粮，切不可轻率浪战。`;
    emotion = '忧虑';
  } else {
    reply = `臣${subject.name}恭聆圣谕。方今${digest.era}，百司庶务千头万绪，臣敢不竭股肱之力，恪遵圣明裁夺，以安天下苍生！`;
  }

  return {
    speaker: subject.name,
    reply,
    emotion,
  };
}
