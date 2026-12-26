import { conveneCouncil } from './joint-council.mjs';
import { writeScene } from './writing-strategies.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { fiscalAnswer, fiscalTopic } from './fiscal-dialogue.mjs';
import {
  setLastAiError,
  getLastAiError,
  formatAiErrorMessage,
  buildStylePromptSuffix,
  resolveTrackSelection,
  normalizeDshAgentId,
  cleanPureProseText,
  extractJsonObject,
 } from './agent-runtime.mjs';
import { mergeDialogueSafeOps } from './prose-metadata.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';
import { interpretFreeformEdictOffline } from './edict-parser.mjs';
import { sanitizeAiOps, summarizeOpsInChinese } from './operation-guard.mjs';

function selectMorningCourtSpeakers(playerSpeech, perceivedView) {
  const clean = String(playerSpeech || '');
  const allMinisters = Object.values(perceivedView?.courtView?.ministers || {});
  const active = allMinisters.filter(m => m.officeId);
  const pool = active.length > 0 ? active : allMinisters;

  const findBy = fn => pool.find(fn) || null;
  const grandSec = findBy(m => m.officeId === 'grand_secretary');
  const revMin = findBy(m => m.officeId === 'ministry_revenue');
  const warMin = findBy(m => m.officeId === 'ministry_war');
  const censor = findBy(m => m.officeId === 'censorate' || m.officeId === 'jinyiwei_commander');
  const eunuch = findBy(m => m.officeId === 'ceremonial_eunuch' || m.factionId === 'eunuch');
  const ritesOrWorks = findBy(m => m.officeId === 'ministry_rites' || m.officeId === 'ministry_works');
  const qingliu = findBy(m => m.factionId === 'qingliu' && m.id !== grandSec?.id);

  const arrears = Number(perceivedView?.fiscalView?.arrearsReported || 0);
  const garrisons = Object.values(perceivedView?.militaryView?.garrisons || {});
  const frontierUrgent = garrisons.some(g => (g.supplyDays ?? 60) < 35 || (g.arrearsMonths ?? 0) >= 2);

  let ordered;
  if (/兵|战|辽|边|军|炮|剿|北伐|出兵|军饷|将|防/.test(clean)) {
    ordered = [warMin, revMin, grandSec, censor || eunuch];
  } else if (/银|钱|税|赋|加派|减税|内帑|太仓|盐|商|海|开海|宗禄|捐/.test(clean)) {
    ordered = [revMin, grandSec, eunuch || censor || qingliu];
  } else if (/贪|查|抄|杀|斩|下狱|诏狱|锦衣卫|厂卫|考成|弹劾|罢官|斥|肃/.test(clean)) {
    ordered = [censor || eunuch, grandSec, revMin];
  } else if (/民|赈|粮|荒|灾|流民|运河|漕|赦|免|农/.test(clean)) {
    ordered = [grandSec, revMin, ritesOrWorks || censor || qingliu];
  } else if (/后宫|选秀|立储|东宫|皇嗣|祭天|礼|科举|恩科|罢朝/.test(clean)) {
    ordered = [grandSec, ritesOrWorks || qingliu, eunuch || censor];
  } else if (frontierUrgent && arrears > 100000) {
    ordered = [grandSec, warMin, revMin];
  } else {
    ordered = [grandSec, arrears > 100000 ? revMin : warMin, censor || eunuch || warMin];
  }

  const nominations = pool.map(person => {
    const department = person.officeTitle?.match(/^(户部|兵部|工部|吏部|礼部|刑部|内阁|司礼监)/)?.[0];
    const position = person.name && clean.includes(person.name) ? clean.indexOf(person.name)
      : department ? clean.indexOf(department) : -1;
    return { person, position };
  });
  const named = nominations.filter(item => item.position >= 0)
    .sort((a, b) => a.position - b.position).map(item => item.person);
  const picked = [];
  const seen = new Set();
  for (const m of [...named, ...ordered, ...pool]) {
    if (!m || seen.has(m.id)) continue;
    seen.add(m.id);
    picked.push(m);
    if (picked.length >= 3) break;
  }
  return picked;
}

function extractMorningCourtSemanticOps(playerSpeech, perceivedView) {
  const clean = String(playerSpeech || '').trim();
  const canonical = interpretFreeformEdictOffline(clean, perceivedView);
  const hasRealCanonical = !(canonical.length === 1 && canonical[0].type === 'QUEUE_EDICT');
  const rawOps = hasRealCanonical ? [...canonical] : [];

  if (/减税|免税|蠲免|赈|恤民|宽农|招抚|放粮/.test(clean)) {
    rawOps.push({ type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6, vagrantToYeoman: 60 });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 3, mood: '清朗', reason: '早朝颁布仁政安民' });
  }
  if (/加税|加派|逼捐|捐输|抄|追赃|筹银|筹饷|补库|征银|搜刮/.test(clean)) {
    rawOps.push({
      type: 'APPLY_FISCAL_OUTCOME',
      treasuryDelta: 65000,
      corruptionDelta: -2,
      reason: '早朝当廷督责筹银补库',
    });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', dreadDelta: 3, reason: '当廷雷霆筹饷' });
  }
  if (/出兵|练兵|北伐|犒赏|平辽|杀敌|整军|军饷|红夷|火器/.test(clean)) {
    rawOps.push({ type: 'BOOST_GARRISON_MORALE', bonus: 7 });
    rawOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      prestigeDelta: 2,
      talentKey: 'martial',
      talentDelta: 2,
      reason: '早朝议兵振奋三军',
    });
  }
  if (/斥|滚|斩|贪|渎|考成|肃贪|严查|查账|拿问|下狱|廷杖/.test(clean)) {
    rawOps.push({ type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '早朝当廷严词肃贪' });
    rawOps.push({
      type: 'APPLY_EMPEROR_DELTA',
      dreadDelta: 4,
      prestigeDelta: 2,
      talentKey: 'statecraft',
      talentDelta: 2,
      mood: '威严',
      reason: '早朝立威整肃朝纲',
    });
  }
  if (/退朝|散朝|罢了|休养|交内阁|代批|垂拱/.test(clean)) {
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', stressDelta: -6, mood: '舒泰', reason: '早朝从容处断减压' });
  }

  if (rawOps.length === 0 && clean.length >= 4) {
    rawOps.push({ type: 'QUEUE_EDICT', title: clean.slice(0, 60), cabinetStance: 'neutral' });
    rawOps.push({ type: 'APPLY_EMPEROR_DELTA', prestigeDelta: 1, talentKey: 'statecraft', talentDelta: 1, reason: '御门听政乾纲独运' });
  }

  return mergeDialogueSafeOps(rawOps, perceivedView);
}

/**
 * Solemn Morning Court Live Speech & Minister Remonstrance (`generateMorningCourtAudience`)
 * Powers live Golden Hall decrees where 2-3 active ministers support, fiercely remonstrate (`叩首苦谏`),
 * or debate each other in direct response to `playerSpeech` and live empire conditions.
 */
export async function generateMorningCourtAudience({
  council = false,
  useConversation = false,
  consultOnly = false,
  playerSpeech = '',
  perceivedView,
  history = [],
  gameId = 'local',
  agent = null,
  acceptAgent = null,
  aiConfig = null,
  hostStoryPrefix = '',
} = {}) {
  const cleanSpeech = String(playerSpeech || '').trim().slice(0, 400);
  const effectiveSpeech = cleanSpeech || '诸卿奏明今月太仓、九边与四海民情虚实。';
  const cal = perceivedView?.calendar || {};
  const fis = perceivedView?.fiscalView || {};
  const psi = perceivedView?.strataView?.psiEstimate || { low: 45, high: 55 };
  const popularMorale = clamp(Math.round(100 - (psi.low + psi.high) / 2), 0, 100);
  const garrisons = Object.values(perceivedView?.militaryView?.garrisons || {});
  const worstGarrison =
    [...garrisons].sort((a, b) => (a.supplyDays ?? 60) - (b.supplyDays ?? 60) || (b.arrearsMonths ?? 0) - (a.arrearsMonths ?? 0))[0] || {
      name: '辽东宁锦镇',
      supplyDays: 38,
      arrearsMonths: 2,
      morale: 55,
    };

  const speakers = selectMorningCourtSpeakers(effectiveSpeech, perceivedView);
  if (council) {
    return conveneCouncil({
      agent, acceptAgent, useConversation, config: aiConfig || {}, speakers, hostStoryPrefix,
      question: effectiveSpeech, view: perceivedView, history,
    });
  }
  const baseSafeOps = consultOnly ? [] : extractMorningCourtSemanticOps(effectiveSpeech, perceivedView);
  let aiError = null;

  if (typeof agent === 'function' && speakers.length >= 1) {
    const cfg = aiConfig || perceivedView?.emperorView?.aiConfig || {};
    const writerSel = resolveTrackSelection(cfg, 'writer');
    const styleDirective = buildStylePromptSuffix({
      narrativeStyle: cfg.narrativeStyle || 'chronicle',
      proseLength: cfg.proseLength || 'standard',
      writerPreset: cfg.writerPreset || '',
      customAuthorNote: cfg.customAuthorNote || '',
      hostStoryPrefix,
    });
    const digest = buildScopedStateDigest(perceivedView, { viewerRole: 'emperor' });
    const roster = speakers.map(m => ({
      speakerId: m.id,
      speaker: m.name,
      officeTitle: m.officeTitle || '朝堂重臣',
      factionName: m.factionName || '内阁六部',
      bio: m.bio || '朝中重臣，各怀主张',
    }));
    const recentCourt = (Array.isArray(history) ? history : []).slice(-3).map(h => ({
      emperor: String(h?.playerSpeech || h?.emperorLine || '').slice(0, 260),
      replies: (h.speeches || []).slice(0, 3).map(s => [s.speaker, String(s.text || '').slice(-100)]),
      effects: h.effectsSummary?.slice(0, 3),
      summary: String(h?.outcomeSummary || h?.topicSummary || '').slice(0, 120),
    }));

    const system = [
      `你是《天命·山河》奉天殿早朝临场剧作导演。此刻${cal.dynastyName || '大明'}${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月，钟鼓三响，文武百官肃立金銮殿丹陛之下。`,
      '天子当廷亲口发话/颁旨，请让出班的 2~3 位真实在任重臣紧扣天子原话与当前真实国库、边镇、民心数据正面回应：既有赞襄附议者，也必须有敢于犯颜直谏、叩首苦谏或当廷争辩利害者，写出真实明代大朝堂的庄严感、压迫感与派系暗流！',
      styleDirective,
      '篇幅要求按每人分别计算。天子有点名时只由点到的在场大臣作答。先报取舍，后一人须针对前者一句实话补充或反驳。',
      consultOnly ? '本轮只问策，议案尚待裁决。仅陈利弊、代价和下一步，禁止声称已执行，safeOps 和 effectsSummary 必须为空。' : '本轮为正式宣谕。',
      '追问时由先前发言的当事人答复，引用上回承诺并说明进展。分清垂询、否决与下旨，单纯问策时 safeOps 留空。',
      '严格返回纯 JSON（不要 Markdown 代码块，严禁英文术语）：',
      '{"topicSummary":"8~20字早朝议题概括","emperorLine":"天子当廷原话润色（30~80字）","speeches":[{"speakerId":"大臣id","speaker":"姓名","officeTitle":"官职","stance":"力赞圣断|叩首苦谏|当廷辩难|密察献策","emotion":"激昂|叩首泣谏|忧愤|沉稳|凛然","text":"100~240字庄严传神的出班奏对正文"}],"outcomeSummary":"45~120字金銮殿此番朝议的定调、百官震动与后续暗流","safeOps":[...],"effectsSummary":["太仓实银 +6.5万两"]}',
      'safeOps 仅限使用合法有界指令：APPLY_FISCAL_OUTCOME, APPLY_STRATA_SHOCK, SHIFT_COURT_FACTION, APPLY_EMPEROR_DELTA, BOOST_GARRISON_MORALE, ADJUST_FISCAL_LEVER, TRANSFER_INNER_TREASURY, TIGHTEN_AUDIT_SWEEP, ALLOCATE_EMERGENCY_SUPPLY, DREDGE_GRAND_CANAL, SET_SEA_BAN_POLICY, SIGN_FRONTIER_TRUCE, RESETTLE_VAGRANTS, CURB_CLAN_STIPEND, QUEUE_EDICT。',
    ].join('\n');

    const callArgs = {
      id: normalizeDshAgentId('morning-court-audience', 'court'),
      track: 'writer',
      system,
      prompt: JSON.stringify({
        emperorSpeech: effectiveSpeech,
        digest,
        liveMetrics: {
          treasuryWan: Number(((fis.treasuryReported ?? 0) / 10000).toFixed(1)),
          innerTreasuryWan: Number(((fis.innerTreasury ?? 0) / 10000).toFixed(1)),
          arrearsWan: Number(((fis.arrearsReported ?? 0) / 10000).toFixed(1)),
          popularMorale,
          garrisons: garrisons.map(({ name, supplyDays, arrearsMonths }) => ({ name, supplyDays, arrearsMonths })),
          worstGarrison: {
            name: worstGarrison.name,
            supplyDays: worstGarrison.supplyDays,
            arrearsMonths: worstGarrison.arrearsMonths,
            morale: worstGarrison.morale,
          },
        },
        speakers: roster,
        recentCourtHistory: recentCourt,
      }),
      ...(writerSel ? { selection: writerSel } : {}),
    };

    try {
      setLastAiError(agent, null);
      const response = await writeScene(agent, callArgs, { scene: 'court', config: cfg, timeout: 75000 });
      const rawText = typeof response?.text === 'string' ? response.text.trim() : '';
      if (rawText.length >= 16) {
        let parsed = null;
        try {
          parsed = extractJsonObject(rawText);
        } catch {
          parsed = null;
        }

        if (parsed && Array.isArray(parsed.speeches) && parsed.speeches.length >= 1) {
          const normalizedSpeeches = parsed.speeches
            .filter(s => s && typeof s.text === 'string' && s.text.trim().length >= 8)
            .slice(0, 3)
            .map((s, idx) => {
              const matched =
                speakers.find(m => m.id === s.speakerId || m.name === s.speaker) ||
                speakers[idx % speakers.length];
              return {
                speakerId: matched?.id || String(s.speakerId || `m_${idx + 1}`),
                speaker: String(matched?.name || s.speaker || '廷臣').trim().slice(0, 20),
                officeTitle: String(matched?.officeTitle || s.officeTitle || '朝堂重臣').trim().slice(0, 24),
                stance: String(s.stance || (idx === 1 ? '叩首苦谏' : '出班奏对')).trim().slice(0, 12),
                emotion: String(s.emotion || '沉稳').trim().slice(0, 12),
                text: s.text.trim().slice(0, 720),
              };
            });

          if (normalizedSpeeches.length >= 1) {
            acceptAgent?.(response);
            const llmOps = consultOnly ? [] : sanitizeAiOps(parsed.safeOps || [], perceivedView);
            const llmTypes = new Set(llmOps.map(o => o.type));
            const finalOps =
              llmOps.length > 0
                ? [...llmOps, ...baseSafeOps.filter(o => !llmTypes.has(o.type))].slice(0, 5)
                : baseSafeOps;
            const parsedEffects = Array.isArray(parsed.effectsSummary)
              ? parsed.effectsSummary.map(x => String(x).trim().slice(0, 56)).filter(Boolean)
              : [];
            const derivedEffects = summarizeOpsInChinese(finalOps, perceivedView);
            const effectsSummary = [...new Set([...parsedEffects, ...derivedEffects])].slice(0, 5);

            return {
              topicSummary: String(parsed.topicSummary || effectiveSpeech.slice(0, 20)).trim().slice(0, 48),
              emperorLine: String(parsed.emperorLine || effectiveSpeech).trim().slice(0, 220),
              speeches: normalizedSpeeches,
              outcomeSummary: String(
                parsed.outcomeSummary || '金銮殿群臣议毕俯首待旨，圣心已定今日朝纲方向。'
              )
                .trim()
                .slice(0, 320),
              safeOps: finalOps,
              effectsSummary: consultOnly ? [] : effectsSummary,
              source: 'llm',
              aiError: null,
            };
          }
        }

        // Graceful fallback if writer model returned rich non-JSON Golden Hall prose!
        const prose = cleanPureProseText(rawText, 3600);
        if (prose.length >= 40) {
          acceptAgent?.(response);
          const paragraphs = prose
            .split(/\n{2,}|\n/)
            .map(p => p.trim())
            .filter(p => p.length >= 10);
          const speeches = speakers.slice(0, Math.min(3, Math.max(1, paragraphs.length))).map((m, idx) => {
            const matchedPara = paragraphs.find(p => p.includes(m.name));
            const chunk = matchedPara || paragraphs[idx] || prose;
            return {
              speakerId: m.id,
              speaker: m.name,
              officeTitle: m.officeTitle || '朝堂重臣',
              stance: idx === 1 ? '叩首苦谏' : idx === 2 ? '折中献策' : '出班奏对',
              emotion: idx === 1 ? '叩首泣谏' : '激昂',
              text: chunk.slice(0, 720),
            };
          });
          const effectsSummary = summarizeOpsInChinese(baseSafeOps, perceivedView);
          return {
            topicSummary: effectiveSpeech.slice(0, 22),
            emperorLine: effectiveSpeech,
            speeches,
            outcomeSummary: `奉天殿百官闻圣谕「${effectiveSpeech.slice(0, 24)}」激辩良久，终俯伏听候乾纲独断。`,
            safeOps: baseSafeOps,
            effectsSummary: consultOnly ? [] : effectsSummary,
            source: 'llm',
            aiError: null,
          };
        }
        aiError = getLastAiError(agent) || '模型未返回有效早朝奏对正文';
      } else {
        aiError = getLastAiError(agent) || '模型返回空内容，已切本地朝议兜底';
      }
    } catch (err) {
      aiError = formatAiErrorMessage(err, 75000);
      setLastAiError(agent, aiError);
    }
  }

  // Rich, context-aware offline multi-minister remonstrance reacting directly to `playerSpeech` & live empire numbers!
  const treasuryWan = ((fis.treasuryReported ?? 0) / 10000).toFixed(1);
  const arrearsWan = ((fis.arrearsReported ?? 0) / 10000).toFixed(1);
  const innerWan = ((fis.innerTreasury ?? 0) / 10000).toFixed(1);
  const snippet = effectiveSpeech.slice(0, 38);
  const m1 = speakers[0] || { id: 'm_grand', name: '内阁首辅', officeTitle: '内阁首辅' };
  const m2 = speakers[1] || { id: 'm_rev', name: '户部尚书', officeTitle: '户部尚书' };
  const m3 = speakers[2] || { id: 'm_censor', name: '左都御史', officeTitle: '都察院左都御史' };

  let speeches;
  let outcomeSummary;

  if (consultOnly && fiscalTopic(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id, speaker: m1.name, officeTitle: m1.officeTitle,
        stance: '核实钱粮', emotion: '沉稳',
        text: '臣据最近奏报核算，' + fiscalAnswer(perceivedView, effectiveSpeech),
      },
      {
        speakerId: m2.id, speaker: m2.name, officeTitle: m2.officeTitle,
        stance: '缓急之议', emotion: '忧虑',
        text: `臣请先看各镇缓急。${worstGarrison.name}所报存粮尚支 ${worstGarrison.supplyDays} 日。眼下若再向农户催征，恐伤来岁春耕。可先清核虚冒军籍，免得新饷又落入空名。`,
      },
    ];
  } else if (/加税|加派|逼捐|征银|搜刮|筹银|筹饷/.test(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '户部尚书',
        stance: '度支陈难',
        emotion: '忧虑',
        text: `陛下垂询「${snippet}」，臣实不敢隐瞒！目下太仓奏报仅余 ${treasuryWan} 万两，九边尚积欠 ${arrearsWan} 万两（内帑存银 ${innerWan} 万两）。若不急辟财源，${worstGarrison.name}存粮仅足 ${worstGarrison.supplyDays} 日，恐有哗变之虞！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '内阁首辅',
        stance: '叩首苦谏',
        emotion: '叩首泣谏',
        text: `臣伏阙叩首死谏！方今四海民心已跌至 ${popularMorale}，陕北中原灾民易子而食！${m1.name}只见太仓空虚，岂不见加派催科正驱良民为盗？陛下宁可清查豪强隐田、核减宗禄，万万不可再向穷苦百姓加派分毫啊！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '都察院/司礼监',
        stance: '严缉中饱',
        emotion: '凛然',
        text: `二位堂官且息争！臣敢直言：太仓缺银并非天下无银，而是全漏进了江南大商、盐官与京中勋戚的私囊！请陛下准以考成法配合缇骑核账，先拿两家巨贪开刀补库，既得现银又不伤穷民！`,
      },
    ];
    outcomeSummary = `丹陛之下户部催饷与清流苦谏针锋相对，终以「清核贪蠹补库」折中定调，百官各怀震悚退班。`;
  } else if (/兵|战|辽|边|军|炮|剿|北伐|出兵|杀敌/.test(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '兵部尚书',
        stance: '慨然请战',
        emotion: '激昂',
        text: `陛下垂询「${snippet}」，臣以为，${worstGarrison.name}将士苦寒荷戈（目下存粮 ${worstGarrison.supplyDays} 日、军心 ${worstGarrison.morale ?? 55}），只要粮械到位、辅以红夷巨炮，臣愿立军令状痛击来犯敌骑！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '户部尚书',
        stance: '叩首苦谏',
        emotion: '忧愤',
        text: `兵凶战危，臣不得不冒死泼一盆冷水！大军一动日费万金，如今太仓账面才 ${treasuryWan} 万两、旧饷犹欠 ${arrearsWan} 万两，若贸然浪战挫锐，非但丧师辱国，更恐京畿震动！臣请先稳守关城、积粮铸炮，待饷足再议大举！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '内阁首辅',
        stance: '稳守图进',
        emotion: '沉稳',
        text: `兵部锐气可嘉，户部忧虑亦中肯綮。臣请圣上先降旨犒军振奋士气、严查边镇吃空饷积弊，一面发粮固守${worstGarrison.name}，一面遣精骑袭扰敌军粮道，进退俱在吾掌中！`,
      },
    ];
    outcomeSummary = `奉天殿主战与慎战两派激烈交锋，圣旨既鼓舞九边军心，亦责成户兵二部联手核查军粮实数。`;
  } else if (/减税|免税|蠲免|赈|恤民|宽农|招抚|放粮/.test(effectiveSpeech)) {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '内阁首辅',
        stance: '力赞仁政',
        emotion: '激昂',
        text: `陛下所议「${snippet}」，诚有尧舜之仁！方今四海民心约 ${popularMorale}，州县饥民翘首盼恩，若能施行，流民或可归田、社稷根本立稳，胜过十万雄师征剿！`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '户部尚书',
        stance: '叩首苦谏',
        emotion: '忧虑',
        text: `陛下施仁于民，臣岂敢阻挠？然臣执掌度支不得不叩首直陈：太仓现仅存 ${treasuryWan} 万两、欠饷 ${arrearsWan} 万两，骤然蠲免赋税，下月${worstGarrison.name}边饷从何处支应？乞陛下同时准予裁减冗费或开海征商银以补亏空！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '都察院/司礼监',
        stance: '督赈防贪',
        emotion: '凛然',
        text: `启禀皇爷：免税赈灾最怕州县胥吏「上头免三成、下头仍照旧催征」落入私囊！请旨令六科给事中与御史分巡张榜，敢有截留恩免者立拿诏狱严办！`,
      },
    ];
    outcomeSummary = `群臣盛赞天子宽仁之诏，同时议定严防地方胥吏截留恩惠，并令户部另筹节流之法以固边饷。`;
  } else {
    speeches = [
      {
        speakerId: m1.id,
        speaker: m1.name,
        officeTitle: m1.officeTitle || '内阁首辅',
        stance: '出班奏对',
        emotion: '沉稳',
        text: `臣恭聆圣谕「${snippet}」。方今${cal.eraName || '崇祯'}${cal.eraYear || 1}年${cal.month || 1}月，太仓奏报 ${treasuryWan} 万两、欠饷 ${arrearsWan} 万两、四海民心 ${popularMorale}。臣请各部先列明经手之人与所费钱粮，候陛下裁夺。`,
      },
      {
        speakerId: m2.id,
        speaker: m2.name,
        officeTitle: m2.officeTitle || '户部/兵部尚书',
        stance: '叩首苦谏',
        emotion: '叩首泣谏',
        text: `臣冒死出班补充一言！此议立意虽高，然目下${worstGarrison.name}存粮仅 ${worstGarrison.supplyDays} 日、朝野积弊盘根错节，若单凭一纸公文下发，州县势必阳奉阴违！恳请陛下明定赏罚限期，并斟酌钱粮实数，方免美意落空！`,
      },
      {
        speakerId: m3.id,
        speaker: m3.name,
        officeTitle: m3.officeTitle || '都察院/司礼监',
        stance: '肃纪奉行',
        emotion: '凛然',
        text: `二位大人所言极是。臣请旨由六科与厂卫并轨稽察：凡奉「${snippet.slice(0, 18)}」雷厉风行者记功升擢，凡推诿扯皮、暗中作梗者即刻参奏拿问！`,
      },
    ];
    outcomeSummary = `奉天殿就圣谕「${snippet.slice(0, 22)}」展开激辩，既有老臣苦谏利弊，亦有台谏请命督办，御旨已入六科施行。`;
  }

  if (consultOnly) outcomeSummary = '群臣已陈利弊，候陛下裁决。';
  const effectsSummary = summarizeOpsInChinese(baseSafeOps, perceivedView);

  return {
    topicSummary: snippet.slice(0, 24),
    emperorLine: effectiveSpeech,
    speeches,
    outcomeSummary,
    safeOps: baseSafeOps,
    effectsSummary: consultOnly ? [] : effectsSummary,
    source: 'offline_court',
    aiError,
  };
}
