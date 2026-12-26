import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';

/**
 * Golden Hall Three-Minister Court Debate Orchestrator (`04 金銮廷议·三立轴争鸣`)
 */
export async function generateCourtDebate({
  topic,
  perceivedView,
  gameId = 'local',
  agent,
  acceptAgent,
  aiConfig = null,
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
        `今为${digest.era}，官职与人名依当朝名册。皇帝就议题「${cleanTopic}」召三位重臣当廷辩难。`,
        '请让三位大臣各自站在其官职与党派利害立场上针锋相对（先说主张，再点明由谁承担代价，每人60~130字），并给出3个可供皇帝一键圣裁的方案。',
        '严格返回 JSON（不要 Markdown）：',
        '{"speeches":[{"speaker":"姓名","officeTitle":"官职","factionName":"党派","stance":"主抚/主剿/主变法等四字标签","text":"奏对正文","emotion":"激昂|忧虑|沉稳"}],"rulings":[{"id":"r1","label":"圣裁方案名","rescript":"朱批圣旨原文","ops":[{"type":"..."}]}]}',
        'ops 仅限使用合法指令：ADJUST_FISCAL_LEVER, TRANSFER_INNER_TREASURY, START_REFORM, TIGHTEN_AUDIT_SWEEP, ALLOCATE_EMERGENCY_SUPPLY, DREDGE_GRAND_CANAL, SET_SEA_BAN_POLICY, SIGN_FRONTIER_TRUCE, RESETTLE_VAGRANTS, CURB_CLAN_STIPEND, QUEUE_EDICT。',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:golden-hall-debate`,
          system,
          prompt: JSON.stringify({ topic: cleanTopic, digest, debaters: roster }),
          aiConfig,
        }),
        45000
      );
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
    speeches: eraTemplate(perceivedView.meta?.scenarioId, speeches),
    rulings: eraTemplate(perceivedView.meta?.scenarioId, rulings),
  };
}
