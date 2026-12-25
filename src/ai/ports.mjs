/**
 * Layer 3 AI Bridge Ports & Deterministic Classical Dual-Engine Fallback
 * Powers:
 * 1. Scoped Information-Fog StateDigests (with Clan & Chronicle Memory)
 * 2. Dual-Engine Imperial Edict Semantic Parser (16+ StateOp verbs)
 * 3. Golden Hall Three-Minister Live Court Debate (`generateCourtDebate`)
 * 4. Warm Pavilion / Kunning Palace Persona Audience with Actionable Secret Counsel (`generateAudienceResponse`)
 * 5. Royal Historian Month-End Veritable Record Appraisal (`generateHistorianPolish`)
 */

export function buildScopedStateDigest(
  perceivedView,
  { viewerRole = 'emperor', ministerId = null, consortId = null } = {}
) {
  const cal = perceivedView.calendar;
  const fis = perceivedView.fiscalView;
  const latestChronicle = perceivedView.chronicleView?.entries?.at(-1);
  const recentProse = latestChronicle?.literaryProse || '';

  const baseDigest = {
    era: `${cal.dynastyName}·${cal.eraName}${cal.eraYear}年${cal.month}月（${cal.season}）`,
    treasuryReported: fis.treasuryReported,
    arrearsReported: fis.arrearsReported,
    granaryReported: fis.granaryReported,
    psiRange: perceivedView.strataView.psiEstimate,
    seaBanPolicy: perceivedView.diplomacyView.seaBanPolicy,
    recentCourtAnnals: recentProse,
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
    const kinMinisters = Object.values(perceivedView.courtView.ministers || {}).filter(
      m => consort?.clanId && m.clanId === consort.clanId
    );
    const kinDisgraced = kinMinisters.some(m => !m.officeId);
    return Object.freeze({
      ...baseDigest,
      viewerConsortId: consortId,
      consortName: consort?.name || '',
      consortTitle: consort?.title || '',
      favor: consort?.favor ?? 50,
      clanKinNames: kinMinisters.map(k => k.name),
      clanKinDisgraced: kinDisgraced,
    });
  }

  const minister = ministerId ? perceivedView.courtView.ministers?.[ministerId] : null;
  return Object.freeze({
    ...baseDigest,
    viewerMinisterId: ministerId,
    ministerName: minister?.name || '',
    officeTitle: minister?.officeTitle || '',
    factionName: minister?.factionName || '',
    isUnderSecretBlackmail: Boolean(minister?.blackmailed),
  });
}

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
  if (/暗查|密查|锦衣卫|镇抚司|缇骑/.test(raw)) {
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
  if (/考成/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'kaocheng' });
  }
  if (/清丈|丈量田亩/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'land_survey' });
  }
  if (/红夷|火器|大炮/.test(raw)) {
    proposedOps.push({ type: 'START_REFORM', reformId: 'red_barbarian_cannon' });
  }
  if (/开海|通商|月港/.test(raw)) {
    proposedOps.push({ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' });
  }
  if (/禁海|海禁|片板不许/.test(raw)) {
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
  if (/发粮|赈济|驰援|军粮/.test(raw)) {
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
 * Golden Hall Three-Minister Court Debate Orchestrator (`04 金銮廷议·三立轴争鸣`)
 */
export async function generateCourtDebate({
  topic,
  perceivedView,
  gameId = 'local',
  agent,
  acceptAgent,
} = {}) {
  const cleanTopic = String(topic || '军国大计筹饷定策').trim().slice(0, 120);
  const activeMinisters = Object.values(perceivedView.courtView.ministers || {}).filter(m => m.officeId);
  const grandSec =
    activeMinisters.find(m => m.officeId === 'grand_secretary') || activeMinisters[0];
  const revOrWar =
    activeMinisters.find(m =>
      /海|炮|边|兵|辽/.test(cleanTopic) ? m.officeId === 'ministry_war' : m.officeId === 'ministry_revenue'
    ) ||
    activeMinisters[1] ||
    grandSec;
  const innerOrCensor =
    activeMinisters.find(
      m =>
        (m.officeId === 'ceremonial_eunuch' || m.officeId === 'jinyiwei_commander' || m.officeId === 'ministry_works') &&
        m.id !== grandSec?.id &&
        m.id !== revOrWar?.id
    ) ||
    activeMinisters[2] ||
    grandSec;

  const debaters = [grandSec, revOrWar, innerOrCensor].filter(Boolean);

  if (typeof agent === 'function' && debaters.length >= 2) {
    try {
      const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'minister', ministerId: grandSec.id });
      const roster = debaters.map(d => ({
        id: d.id,
        name: d.name,
        officeTitle: d.officeTitle,
        factionName: d.factionName,
        bio: d.bio,
      }));
      const system = [
        `你是《天命·山河》皇极门廷议编排器。皇帝就议题「${cleanTopic}」召三位重臣当廷辩难。`,
        '请让三位大臣各自站在其官职与党派利害立场上针锋相对（古雅明代朝堂奏对文风，每人60~130字），并给出3个可供皇帝一键圣裁的方案。',
        '严格返回 JSON（不要 Markdown）：',
        '{"speeches":[{"speaker":"姓名","officeTitle":"官职","factionName":"党派","stance":"主抚/主剿/主变法等四字标签","text":"奏对正文","emotion":"激昂|忧虑|沉稳"}],"rulings":[{"id":"r1","label":"圣裁方案名","rescript":"朱批圣旨原文","ops":[{"type":"..."}]}]}',
        'ops 仅限使用合法指令：ADJUST_FISCAL_LEVER, TRANSFER_INNER_TREASURY, START_REFORM, TIGHTEN_AUDIT_SWEEP, ALLOCATE_EMERGENCY_SUPPLY, DREDGE_GRAND_CANAL, SET_SEA_BAN_POLICY, SIGN_FRONTIER_TRUCE, RESETTLE_VAGRANTS, CURB_CLAN_STIPEND, QUEUE_EDICT。',
      ].join('\n');

      const response = await agent({
        id: `${gameId}:golden-hall-debate`,
        system,
        prompt: JSON.stringify({ topic: cleanTopic, digest, debaters: roster }),
      });
      const parsed = extractJsonObject(response?.text);
      if (Array.isArray(parsed?.speeches) && parsed.speeches.length >= 2 && Array.isArray(parsed?.rulings)) {
        acceptAgent?.(response);
        return {
          topic: cleanTopic,
          source: 'llm',
          speeches: parsed.speeches.slice(0, 3),
          rulings: parsed.rulings.slice(0, 3),
        };
      }
    } catch {
      // Fall back to rich classical debate synthesizer
    }
  }

  // Deterministic, topic-sensitive Three-Scroll Classical Debate Synthesizer
  const isMaritime = /海|舶|洋|炮|商/.test(cleanTopic);
  const isBandit = /流民|寇|匪|赈|荒|剿|抚/.test(cleanTopic);
  const firstGarrison = Object.values(perceivedView.militaryView.garrisons || {})[0];

  let speeches;
  let rulings;

  if (isMaritime) {
    speeches = [
      {
        speaker: grandSec?.name || '内阁首辅',
        officeTitle: grandSec?.officeTitle || '内阁首辅',
        factionName: grandSec?.factionName || '东林清流',
        stance: '慎改祖制',
        emotion: '沉稳',
        text: '祖宗设海禁以防倭警，倘一旦尽撤藩篱，恐沿海豪强勾连番舶，非惟正赋难稽，抑且震动东南海防，臣请慎之。',
      },
      {
        speaker: revOrWar?.name || '户兵堂官',
        officeTitle: revOrWar?.officeTitle || '六部尚书',
        factionName: revOrWar?.factionName || '经世派',
        stance: '开海铸炮',
        emotion: '激昂',
        text: '首辅此言差矣！今私商下海百禁不止，利尽归豪右而害归朝廷。不若于月港公开给引征银，更引西洋红夷巨炮以固九边城防！',
      },
      {
        speaker: innerOrCensor?.name || '司礼内臣',
        officeTitle: innerOrCensor?.officeTitle || '内廷重臣',
        factionName: innerOrCensor?.factionName || '司礼内廷',
        stance: '市舶归公',
        emotion: '恳切',
        text: '奴婢伏思：开海果有巨万番银，当由市舶司与厂卫会同稽核，半入太仓济边、半充御用内帑，庶免外臣上下其手。',
      },
    ];
    rulings = [
      {
        id: 'ruling_open_sea',
        label: '圣裁：准月港开海颁引，岁收番银济边',
        rescript: '海舶既难禁绝，不若因势利导！着即弛月港海禁颁引征税，钦此。',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
      },
      {
        id: 'ruling_strict_sea',
        label: '圣裁：恪守太祖海禁成宪，整饬沿海卫所',
        rescript: '祖制不可轻摇，着申严沿海寸板下海之禁，违者以通倭论，钦此。',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'strict' }, { type: 'BOOST_GARRISON_MORALE', bonus: 6 }],
      },
      {
        id: 'ruling_audit_customs',
        label: '圣裁：开海与厂卫稽账并行，提解番银入内帑',
        rescript: '准开月港互市，并着北镇抚司突击稽核税银羡余解京，钦此。',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }, { type: 'COLLECT_MARITIME_CUSTOMS' }],
      },
    ];
  } else if (isBandit) {
    speeches = [
      {
        speaker: grandSec?.name || '内阁首辅',
        officeTitle: grandSec?.officeTitle || '内阁首辅',
        factionName: grandSec?.factionName || '东林清流',
        stance: '宽农招抚',
        emotion: '忧虑',
        text: '盗贼本皆完粮赤子，只缘岁饥催科过急，挺而走险。臣请速发赈银招抚编户，少宽夏秋田赋，乱源可不战自消！',
      },
      {
        speaker: revOrWar?.name || '兵部尚书',
        officeTitle: revOrWar?.officeTitle || '兵部尚书',
        factionName: revOrWar?.factionName || '九边勋贵',
        stance: '剿抚立威',
        emotion: '激昂',
        text: '竖旗掠城岂可徒恃姑息！彼既尝劫掠甜头，朝抚夕叛耳。必先调精兵痛加惩创，再分良莠安插，方保中原腹心！',
      },
      {
        speaker: innerOrCensor?.name || '厂卫重臣',
        officeTitle: innerOrCensor?.officeTitle || '都察厂卫',
        factionName: innerOrCensor?.factionName || '天子孤臣',
        stance: '查赈防贪',
        emotion: '沉稳',
        text: '无论言剿言抚，州县有司侵吞赈银、克扣行粮乃是病根。请先遣缇骑清查账册，再发粮安民，方免肉包子打狗。',
      },
    ];
    rulings = [
      {
        id: 'ruling_resettle',
        label: '圣裁：开仓招抚流民复业，轻减夏秋田赋',
        rescript: '民不聊生朕甚悯焉！着即招抚流民归农，田赋算珠下调半成，钦此。',
        ops: [
          { type: 'RESETTLE_VAGRANTS' },
          {
            type: 'ADJUST_FISCAL_LEVER',
            lever: 'landTaxRate',
            value: Math.max(20, perceivedView.fiscalView.levers.landTaxRate - 5),
          },
        ],
      },
      {
        id: 'ruling_suppress',
        label: '圣裁：颁五省合剿严旨，拨军粮壮边兵声威',
        rescript: '着五省总督严限进剿敢战顽寇，先发太仓军粮济师，钦此。',
        ops: [
          ...(firstGarrison ? [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: firstGarrison.id }] : []),
          { type: 'QUEUE_EDICT', title: '五省总督限期合围平寇诏', cabinetStance: 'endorse' },
        ],
      },
      {
        id: 'ruling_audit_and_resettle',
        label: '圣裁：厂卫督赈严查贪墨，一面招抚一面清账',
        rescript: '着锦衣卫巡视灾区核对黄册，敢有侵欺赈粮者立拿诏狱，钦此。',
        ops: [{ type: 'RESETTLE_VAGRANTS' }, { type: 'TIGHTEN_AUDIT_SWEEP' }],
      },
    ];
  } else {
    speeches = [
      {
        speaker: grandSec?.name || '内阁首辅',
        officeTitle: grandSec?.officeTitle || '内阁首辅',
        factionName: grandSec?.factionName || '东林清流',
        stance: '考成节流',
        emotion: '沉稳',
        text: '生财有大道，生之者众、食之者寡。与其骤加田赋惊扰黎庶，不若申明六科《考成法》并裁抑宗藩溢禄，岁省何止数十万！',
      },
      {
        speaker: revOrWar?.name || '户部尚书',
        officeTitle: revOrWar?.officeTitle || '户部尚书',
        factionName: revOrWar?.factionName || '度支实务',
        stance: '内帑济急',
        emotion: '忧虑',
        text: '远水难救近火！今九边将士枵腹荷戈，变法非数月可成，伏乞皇上先发内帑二十万两清偿欠饷，再徐图清丈隐田。',
      },
      {
        speaker: innerOrCensor?.name || '厂卫统领',
        officeTitle: innerOrCensor?.officeTitle || '内廷厂卫',
        factionName: innerOrCensor?.factionName || '天子鹰犬',
        stance: '严缉侵欺',
        emotion: '激昂',
        text: '太仓何以常亏？皆因勋戚巨室诡寄田粮、部曹胥吏虚报冒领！请容北镇抚司突击查核账册，拿一巨贪即可抵一省加派！',
      },
    ];
    rulings = [
      {
        id: 'ruling_inner_and_supply',
        label: '圣裁：发内帑二十万两清偿积欠，加急运粮安边',
        rescript: '边军苦寒，朕岂惜内库之藏！着即拨内帑二十万两入太仓济饷，钦此。',
        ops: [
          {
            type: 'TRANSFER_INNER_TREASURY',
            amount: Math.min(200000, Math.max(50000, perceivedView.fiscalView.innerTreasury || 100000)),
          },
        ],
      },
      {
        id: 'ruling_curb_clan',
        label: '圣裁：核减宗藩勋戚冗禄二成，永纾太仓岁出',
        rescript: '着宗人府会同户部核减远支宗藩溢额岁禄，以充边防正用，钦此。',
        ops: [{ type: 'CURB_CLAN_STIPEND' }],
      },
      {
        id: 'ruling_audit_sweep',
        label: '圣裁：命厂卫六科突击核对太仓黄册，重振纪纲',
        rescript: '着北镇抚司会同六科给事中彻查部库实银，廓清虚报积弊，钦此。',
        ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
      },
    ];
  }

  return {
    topic: cleanTopic,
    source: 'offline_synthesizer',
    speeches,
    rulings,
  };
}

function buildOfflineCounselForSubject(subject, isConsort, perceivedView) {
  if (isConsort) {
    return {
      label: '准奏：开文华殿经筵教习东宫皇嗣',
      ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }],
    };
  }
  switch (subject.officeId) {
    case 'ministry_revenue':
      return perceivedView.fiscalView.innerTreasury >= 100000
        ? {
            label: '准其密策：发内帑十万两贴补太仓急饷',
            ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: 100000 }],
          }
        : {
            label: '准其密策：核减宗藩勋戚冗禄二成',
            ops: [{ type: 'CURB_CLAN_STIPEND' }],
          };
    case 'ministry_war': {
      const g = Object.values(perceivedView.militaryView.garrisons || {})[0];
      return g
        ? {
            label: `准其密策：八百里加急调拨军粮赴${g.name}`,
            ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: g.id }],
          }
        : null;
    }
    case 'ministry_rites':
      return {
        label: '准其密策：弛月港海禁通商引器',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
      };
    case 'ministry_works':
      return {
        label: '准其密策：募饥民挑浚京杭漕运水道',
        ops: [{ type: 'DREDGE_GRAND_CANAL' }],
      };
    case 'jinyiwei_commander':
      return {
        label: '准其密策：厂卫突击核查太仓实银黄册',
        ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
      };
    default:
      return !perceivedView.fiscalView.reforms?.kaocheng?.unlocked &&
        (perceivedView.fiscalView.reforms?.kaocheng?.progress ?? 0) === 0
        ? {
            label: '准其密策：颁诏重开《考成法》整肃百司',
            ops: [{ type: 'START_REFORM', reformId: 'kaocheng' }],
          }
        : {
            label: '准其密策：开仓招抚四境流民归农',
            ops: [{ type: 'RESETTLE_VAGRANTS' }],
          };
  }
}

/**
 * Warm Pavilion / Kunning Palace Audience Dialogue Generator (with Clan Memory & Actionable Counsel!)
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
      suggestion: null,
    };
  }

  const digest = buildScopedStateDigest(perceivedView, {
    viewerRole: isConsort ? 'consort' : 'minister',
    ministerId: isConsort ? null : subject.id,
    consortId: isConsort ? subject.id : null,
  });

  const suggestion = buildOfflineCounselForSubject(subject, isConsort, perceivedView);

  if (typeof agent === 'function') {
    try {
      const roleTitle = isConsort ? subject.title || '宫妃' : subject.officeTitle || '朝臣';
      const memoryHint = isConsort && digest.clanKinDisgraced
        ? '注意：你的前朝外戚族人近期已被皇帝惩处革职，你心中惶恐悲戚。'
        : !isConsort && digest.isUnderSecretBlackmail
          ? '注意：皇帝手中握有锦衣卫查实的你的贪墨黑档且留中未发，你对皇上既畏惧又极力表忠。'
          : '';
      const system = `你是${perceivedView.calendar.dynastyName}${roleTitle}「${subject.name}」（${subject.bio || '朝廷重臣'}）。${memoryHint}皇上正在暖阁独召你。只根据你被允许知晓的朝局摘要与皇上问话作答，保持明代古雅奏对口吻（60~180字）。只返回 JSON：{"reply":"奏对正文","emotion":"平静|忧虑|恳切|惶恐|欣慰"}，不要 Markdown。`;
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
          suggestion,
        };
      }
    } catch {
      // Fall through cleanly to offline classical response
    }
  }

  let reply;
  let emotion = '恳切';
  if (isConsort) {
    if (digest.clanKinDisgraced) {
      reply = `妾身叩见陛下……外家${digest.clanKinNames.join('、')}不肖，上负圣恩获罪前朝，妾身日夜惶悚泣涕，不敢乞陛下枉祖宗之法，唯愿陛下念结发微情，稍宽其残年，妾身在佛前日夜为圣躬祈福。`;
      emotion = '惶恐';
    } else {
      reply = `妾身叩见陛下。今岁六宫脂粉用度已遵旨俭省三成，听闻前朝军国浩繁，陛下宵衣旰食，万望保重龙体。${
        subject.favor >= 75 ? '东宫皇嗣近日习字大进，妾身已备参汤候驾。' : '宫闱静谧，惟仰圣裁。'
      }`;
      emotion = subject.favor >= 75 ? '欣慰' : '平静';
    }
  } else if (digest.isUnderSecretBlackmail) {
    reply = `罪臣${subject.name}叩首流涕！蒙陛下天高地厚之恩，将北镇抚司黑档留中不发，臣肝脑涂地亦难报万一！陛下但有所命，纵刀山火海、得罪满朝清议，臣亦万死奉行，断不敢有半分欺隐！`;
    emotion = '惶恐';
  } else if (/饷|银|税|太仓|内帑|宗禄/.test(playerText)) {
    reply = `臣${subject.name}顿首谨奏：目下户部奏报太仓银约 ${(digest.treasuryReported / 10000).toFixed(1)} 万两，积欠边饷 ${(digest.arrearsReported / 10000).toFixed(1)} 万两。依臣愚见，徒加田赋恐驱良民为盗，不若清查账目、裁抑冗禄并暂发内帑以固根本。`;
    emotion = '忧虑';
  } else if (/辽|边|军|兵|战|炮/.test(playerText)) {
    reply = `臣${subject.name}伏惟圣鉴：九边将士苦寒荷戈，军心全系粮道畅通与火器精良。当务之急在疏通京杭漕脉、星夜解粮关宁，辅以红夷巨炮凭城固守，切戒浪战。`;
    emotion = '忧虑';
  } else {
    reply = `臣${subject.name}恭聆圣谕。方今${digest.era}，${digest.recentCourtAnnals || '百司庶务千头万绪'}臣敢不竭股肱之力，谨献一策以佐圣明裁夺！`;
  }

  return {
    speaker: subject.name,
    reply,
    emotion,
    suggestion,
  };
}

/**
 * Optional Month-End AI Royal Historian Polish (`国史馆太史公月度史评`)
 */
export async function generateHistorianPolish(settledPerceivedView, { gameId = 'local', agent, acceptAgent } = {}) {
  if (typeof agent !== 'function') return null;
  const lastEntry = settledPerceivedView.chronicleView?.entries?.at(-1);
  if (!lastEntry || lastEntry.factCount < 2) return null;

  try {
    const system =
      '你是国史馆修撰（明实录体裁）。根据本月已发生的真实政要纪事，撰写一段凝练深沉的文言「史臣曰」月度评赞（40~90字，不可捏造未发生之事）。只返回 JSON：{"commentary":"史臣曰：..."}，不要 Markdown。';
    const response = await agent({
      id: `${gameId}:royal-historian`,
      system,
      prompt: JSON.stringify({
        eraLabel: lastEntry.eraLabel,
        annalsProse: lastEntry.literaryProse,
        psiRange: settledPerceivedView.strataView.psiEstimate,
      }),
    });
    const parsed = extractJsonObject(response?.text);
    if (typeof parsed?.commentary === 'string' && parsed.commentary.trim()) {
      acceptAgent?.(response);
      return parsed.commentary.trim();
    }
  } catch {
    // Keep deterministic compiler appraisal on error
  }
  return null;
}
