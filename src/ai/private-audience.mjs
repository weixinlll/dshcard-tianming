import { previousAudience } from './reign-recall.mjs';
import { letterSummary } from '../kernel/letter-summary.mjs';
import { assignmentsFor } from '../kernel/order-terms.mjs';
import { petitionContext, petitionAnswer } from './petition-dialogue.mjs';
import { assignmentReply } from './first-assignment.mjs';
import { writeScene } from './writing-strategies.mjs';
import { debtStatement, reportWithAdvice, fiscalAnswer, fiscalCounsel, fiscalTopic, supplyTarget } from './fiscal-dialogue.mjs';
import { buildCharacterRecall } from './context-builder.mjs';
import {
  resolveProseLength,
  buildStylePromptSuffix,
  buildPersonaCallArgs,
  tryExtractLegacyJson,
  cleanPureProseText,
 } from './agent-runtime.mjs';
import { inferMoodFromProse } from './prose-metadata.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';

function audienceCounsel(subject, isConsort, perceivedView, text) {
  if (/暂缓|不必|不要|不准|不可|不得|无须|且慢/.test(text)) return null;
  if (!isConsort && fiscalTopic(text)) return fiscalCounsel(perceivedView, text);
  if (isConsort && (!perceivedView.haremView.heirs?.length || !/宫中|皇嗣|储君|皇子|读书|教习|东宫/.test(text))) return null;
  if (isConsort) {
    const heirs = perceivedView.haremView.heirs;
    const candidates = heirs.filter(child => heirs.length === 1 || text.includes(child.name));
    if (candidates.length !== 1 || candidates[0].talent >= 100) return null;
    const child = candidates[0];
    return {
      label: '准奏 · 开经筵教习' + child.name,
      ops: [{ type: 'TUTOR_IMPERIAL_HEIR', heirId: child.id }],
    };
  }
  switch (subject.officeId) {
    case 'ministry_revenue':
      if (!/饷|银|宗禄|筹款|税/.test(text)) return null;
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
      if (!/粮|军需/.test(text)) return null;
      const g = supplyTarget(perceivedView, text);
      return g
        ? {
            label: `准其密策：八百里加急调拨军粮赴${g.name}`,
            ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: g.id }],
          }
        : null;
    }
    case 'ministry_rites':
      if (!/开海|海禁|通商/.test(text)) return null;
      return {
        label: '准其密策：弛月港海禁通商引器',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' }],
      };
    case 'ministry_works':
      if (!/漕|运河|疏浚/.test(text)) return null;
      return {
        label: '准其密策：募饥民挑浚京杭漕运水道',
        ops: [{ type: 'DREDGE_GRAND_CANAL' }],
      };
    case 'jinyiwei_commander':
      if (!/核查|贪腐|查账/.test(text)) return null;
      return {
        label: '准其密策：厂卫突击核查太仓实银黄册',
        ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }],
      };
    default:
      if (!/考成|流民|政务|国策/.test(text)) return null;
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
  petitionFocus,
  alternative,
  perceivedView,
  gameId = 'local',
  agent,
  acceptAgent,
  useConversation = false,
  aiConfig = null,
  hostStoryPrefix = '',
} = {}) {
  const isConsort = subjectKind === 'consort';
  const subject = isConsort
    ? perceivedView.haremView.consorts?.[subjectId]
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

  const petition = petitionContext(perceivedView, subject.id, petitionFocus);
  const letters = subject.evening?.cases || [];
  const letter = letters.findLast(item => playerText.includes(item.title) ||
    (item.storyId === 'silk' && /那匹绸|绸缎|织户|工钱|二十三两|采办|借据|停织/.test(playerText))) ||
    (/旧笺|旧信|上次的家书|那笔垫款|当初的留话/.test(playerText) && letters.at(-1));
  if (letter) return { speaker: subject.name, reply: letterSummary(letter), emotion: '回忆', suggestion: null };
  const tasks = assignmentsFor(perceivedView.emperorView, subject.id);
  const assignment = tasks.find(task => playerText.includes(task.title)) || tasks[0];
  const askingAssignment = assignment && (alternative ||
    petition?.title.includes(assignment.title) || playerText.includes(assignment.title) ||
    /初任|首任|第一件差事|上次的请示|那道朱批|复命|验收|那件差事|上次的差事|当初怎么批|如今办得如何|补议|半额|另一半|原款|拨了多少|上回朕怎么批|凭据在哪|交接复核/.test(playerText)
  );
  const assignmentFacts = askingAssignment ? assignmentReply(assignment, playerText) : '';
  const statement = alternative ? assignment.report.payment + '。' + (/凭据|作证|证据|验明/.test(playerText) ? assignment.report.evidence : '')
    : assignmentFacts || (!askingAssignment && !petition && !isConsort && debtStatement(perceivedView, playerText));
  const family = isConsort && subject.familyNews;
  const askingFamily = family && /外家|娘家|外戚|家中|族人|家人|牵连|抄没/.test(playerText);
  const recallOrder = !isConsort && !askingAssignment && !petition && previousAudience(perceivedView.chapter, subject.id, playerText);
  const suggestion = askingFamily || askingAssignment || petition || recallOrder ? null : audienceCounsel(subject, isConsort, perceivedView, playerText);

  if (typeof agent === 'function') {
    try {
      const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
      const lengthSpec = resolveProseLength(cfg.proseLength || 'concise');
      const roleTitle = isConsort ? subject.title || '宫妃' : subject.officeTitle || '朝臣';
      const memoryHint = isConsort && digest.clanKinDisgraced
        ? '注意：你的前朝外戚族人近期已被皇帝惩处革职，你心中惶恐悲戚。'
        : !isConsort && digest.isUnderSecretBlackmail
          ? '注意：皇帝手中握有锦衣卫查实的你的贪墨黑档且留中未发，你对皇上既畏惧又极力表忠。'
          : '';
      const styleDirective = buildStylePromptSuffix({
        useConversation,
        narrativeStyle: cfg.narrativeStyle || (isConsort ? 'palace_romance' : 'chronicle'),
        proseLength: cfg.proseLength || 'concise',
        writerPreset: cfg.writerPreset || '',
        customAuthorNote: cfg.customAuthorNote || '',
        hostStoryPrefix,
      });
      const system = [
        `你是${perceivedView.calendar.dynastyName}${roleTitle}「${subject.name}」（${subject.bio || '朝廷重臣'}）。`,
        '先回答眼下的问话。若在追问前议，接续你本人的答话与承诺，说明缘由和可行的下一步，勿替皇帝作决定。',
        styleDirective,
        petition && '御案尚未批红。针对勾选的批法回答；未勾选则比较两条路。用日常能听懂的话讲清谁得益、谁担代价、怎样验明。不得代批、调钱或宣称已办。',
        alternative && '只提本人补议，说明具体做法和谁承担代价，别复述前案。原拨款已由账房说明。用两三句话，不报数，不得假装皇帝已经应允。',
        assignmentFacts && !alternative && '下方核实的复命将由程序先原样呈上，你只补一句本人的打算或顾虑，回应追问。请勿重复人名、数字与案情。已经结案的事，照着最后的批示说后续，不得重新请款。',
        statement && !assignmentFacts && '户部已按真实账簿向天子报数，只补充你本人的意见，用短句说明接下来向谁核实、可能出什么差错。不复述数字，不再扣减。',
        '请直接以角色第一/第三人称古风奏对正文作答（不要输出 JSON 或 Markdown 代码块，严禁出现英文术语）。',
      ]
        .filter(Boolean)
        .join('\n');
      const callArgs = buildPersonaCallArgs({
        gameId,
        seed: perceivedView.meta.seed,
        hostStoryPrefix,
        personId: subject.personaId || subject.id,
        personName: subject.name,
        roleTitle,
        chapter: `${perceivedView.calendar.eraName}${perceivedView.calendar.eraYear}年 · 暖阁召对`,
        system,
        prompt: JSON.stringify({
          scene: '暖阁独召',
          本人所议与最后批复: recallOrder || undefined,
          近旨: perceivedView.chapter?.decisions.slice(-3).map(row => [row.label, row.rescript, row.result, row.followUp?.ruling]),
          此前御前奏对: perceivedView.chapter?.exchanges.filter(row => perceivedView.meta.scenarioId + '.' + row.person === subject.id)
            .slice(-3).map(row => [row.question, row.reply]),
          currentConcern: memoryHint || undefined,
          家中近况: family ? family.eraLabel + '，' + family.cause : undefined,
          本人补议: alternative?.pledge,
          已核实复命: assignmentFacts || undefined,
          report: !askingAssignment && !isConsort && fiscalTopic(playerText) ? fiscalAnswer(perceivedView, playerText) : undefined,
          digest,
          御案原折: petition || undefined,
          recall: buildCharacterRecall(perceivedView, subject.id),
          可呈请的办法: suggestion?.label,
          核验: '先对照上次的裁决和今日奏报。已准行的毋须再次申请，相同的办法若需追加请说明。',
          emperorWords: playerText,
        }),
        useConversation,
        aiConfig: cfg,
      });
      const scene = isConsort ? 'palace' : 'audience';
      // The assignment already supplies the character's evidence, motive and constrained offer.
      const auto = (!cfg.writingMode || cfg.writingMode === 'auto') && !cfg.writingChoices?.[scene] && !cfg.writingScores?.[scene];
      const response = await writeScene(agent, callArgs, {
        scene, config: cfg, strategy: assignmentFacts && auto ? 'character' : undefined,
        timeout: Math.min(lengthSpec.timeoutMs, 24000),
      });
      const legacy = tryExtractLegacyJson(response?.text);
      if (typeof legacy?.reply === 'string' && legacy.reply.trim()) {
        acceptAgent?.(response);
        return {
          speaker: subject.name,
          reply: reportWithAdvice(statement, legacy.reply.trim().slice(0, lengthSpec.maxChars)),
          emotion: String(legacy.emotion || '平静').slice(0, 24),
          suggestion,
          source: 'llm',
        };
      }
      const pureProse = cleanPureProseText(response?.text, lengthSpec.maxChars);
      if (pureProse.length >= 10) {
        acceptAgent?.(response);
        return {
          speaker: subject.name,
          reply: reportWithAdvice(statement, pureProse),
          emotion: inferMoodFromProse(pureProse, '温言抚慰', isConsort),
          suggestion,
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline classical response
    }
  }

  if (alternative) {
    return { speaker: subject.name, reply: statement + alternative.pledge, emotion: '请命', suggestion: null };
  }
  if (askingAssignment) {
    return { speaker: subject.name, reply: assignmentReply(assignment, playerText), emotion: '郑重', suggestion };
  }
  if (petition) {
    return { speaker: subject.name, reply: petitionAnswer(petition), emotion: '陈情', suggestion };
  }
  if (recallOrder) return { speaker: subject.name, reply: recallOrder, emotion: '郑重', suggestion: null };
  let reply;
  let emotion = '恳切';
  if (isConsort) {
    if (askingFamily) {
      reply = family.cause + '的事，我已经听说了。' + (family.favorDelta < 0
        ? '家里若有错，我不敢求情。只怕旁人借着办案，连没经手的族人也一道算进去。能不能只问署过名、领过银的人？'
        : '我最怕家里人以为有了靠山，日后来我这里走门路。陛下若要考他的实绩，先从经手的头一笔钱粮问起。');
      emotion = family.favorDelta < 0 ? '不安' : '郑重';
    } else if (digest.clanKinDisgraced) {
      reply = `妾身叩见陛下……外家${digest.clanKinNames.join('、')}不肖，上负圣恩获罪前朝，妾身日夜惶悚泣涕，不敢乞陛下枉祖宗之法，唯愿陛下念结发微情，稍宽其残年，妾身在佛前日夜为圣躬祈福。`;
      emotion = '惶恐';
    } else {
      const { matter, letter, invitation } = subject.evening || {};
      const memory = subject.bedchamberMemories?.at(-1)?.note;
      if (matter && /回信|查得|心事|家事|办得|进展|打算/.test(playerText)) {
        reply = matter.message + (matter.promise ? '你当时说「' + matter.promise + '」，我记着。' : '');
      } else if (memory && /记得|上回|上次|那晚|约定/.test(playerText)) {
        reply = '那晚的事我记得。' + memory + '。' + (letter || '');
      } else {
        reply = letter || invitation || '今夜我只想同陛下说说家常。';
      }
      emotion = subject.favor >= 75 ? '欣慰' : '平静';
    }
  } else if (digest.isUnderSecretBlackmail) {
    reply = `罪臣${subject.name}叩首流涕！蒙陛下天高地厚之恩，将北镇抚司黑档留中不发，臣肝脑涂地亦难报万一！陛下但有所命，纵刀山火海、得罪满朝清议，臣亦万死奉行，断不敢有半分欺隐！`;
    emotion = '惶恐';
  } else if (fiscalTopic(playerText)) {
    reply = `臣${subject.name}谨奏，${fiscalAnswer(perceivedView, playerText)}`;
    emotion = '沉稳';
  } else if (/饷|银|税|太仓|内帑|宗禄/.test(playerText)) {
    reply = `臣${subject.name}顿首谨奏：目下户部奏报太仓银约 ${(digest.treasuryReported / 10000).toFixed(1)} 万两，积欠边饷 ${(digest.arrearsReported / 10000).toFixed(1)} 万两。依臣愚见，徒加田赋恐驱良民为盗，不若清查账目、裁抑冗禄并暂发内帑以固根本。`;
    emotion = '忧虑';
  } else if (perceivedView.chapter && /辽|边|军|兵|战|炮|北伐|粮道|蓟镇|渡/.test(playerText)) {
    const troops = Object.values(perceivedView.militaryView.garrisons);
    const front = troops.find(g => g.front.personaId === subject.id) || troops[0];
    reply = '臣' + subject.name + '奏，' + front.name + '尚有粮' + front.supplyDays + '日。' +
      (front.front.block || (front.enemyPressure >= 75 ? '敌情紧急，请先守' + front.front.posts[0] + '。' : '请先探明敌情，再定进退。'));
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
