import { sanitizeAiOps } from './operation-guard.mjs';
import { supplyTarget } from './fiscal-dialogue.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';
import { buildScopedStateDigest } from './state-digest.mjs';

const DEBATE_ORDERS = [
  'ADJUST_FISCAL_LEVER', 'TRANSFER_INNER_TREASURY', 'START_REFORM', 'TIGHTEN_AUDIT_SWEEP',
  'ALLOCATE_EMERGENCY_SUPPLY', 'DREDGE_GRAND_CANAL', 'SET_SEA_BAN_POLICY', 'SIGN_FRONTIER_TRUCE',
  'RESETTLE_VAGRANTS', 'CURB_CLAN_STIPEND',
];

function debateRuling(ruling, view) {
  if (!ruling?.label || !ruling.ops?.length || !Array.isArray(ruling.ops)) return null;
  const ops = sanitizeAiOps(ruling.ops, view);
  if (ops.length !== ruling.ops.length || ops.some((op, index) => !DEBATE_ORDERS.includes(op.type) ||
      (op.garrisonId && op.garrisonId !== ruling.ops[index].garrisonId))) return null;
  return { label: String(ruling.label).slice(0, 70), ops };
}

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
        '发言人须与名册同序。每人的发言与同一顺序的裁决严格对应，不宣称已施行。ops 仅限：' + DEBATE_ORDERS.join(', '),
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
        const speeches = parsed.speeches.slice(0, debaters.length).map((speech, index) => {
          const person = debaters.find(item => item.name === speech.speaker) || debaters[index];
          return { speakerId: person.id, speaker: person.name, officeTitle: person.officeTitle,
            factionName: person.factionName, text: String(speech.text || '').trim().slice(0, 360),
            stance: String(speech.stance || '廷议').slice(0, 8), emotion: speech.emotion };
        });
        if (speeches.some(item => !item.text)) throw new Error('廷议缺少奏词');
        acceptAgent?.(response);
        return {
          topic: cleanTopic,
          source: 'llm',
          speeches,
          rulings: speeches.map((_, index) => parsed.rulings.length === speeches.length
            ? debateRuling(parsed.rulings[index], perceivedView) : null),
        };
      }
    } catch {
      // Fall back to rich classical debate synthesizer
    }
  }

  // A proposal and the speech advocating it travel together, including in offline play.
  const song = perceivedView.meta.scenarioId === 'song_1140';
  const port = song || perceivedView.meta.scenarioId === 'ming_1542_jiajing' ? '泉州' : '月港';
  const town = supplyTarget(perceivedView, cleanTopic);
  const { levers, innerTreasury, arrearsReported } = perceivedView.fiscalView;
  const amount = Math.min(200000, Math.max(50000, innerTreasury));
  const audit = { type: 'TIGHTEN_AUDIT_SWEEP' };
  const supply = { type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: town.id };
  const trade = { type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' };
  const speeches = [];
  const rulings = [];
  function propose(person, stance, text, label, ops) {
    if (!person) return;
    speeches.push({
      speakerId: person.id, speaker: person.name, officeTitle: person.officeTitle,
      factionName: person.factionName, stance, text, emotion: ['沉稳', '忧虑', '恳切'][speeches.length],
    });
    rulings.push({ id: 'proposal_' + rulings.length, label, rescript: '依议，' + label + '。', ops });
  }
  if (/开海|海禁|海贸|市舶|海商|番舶|通商|海运/.test(cleanTopic)) {
    propose(grandSec, '给引通商', port + '商船若有凭照，官府可按货抽税。若一概拦下，私贩得利，守军反少一笔饷。',
      port + '准商船持照纳税', [trade]);
    propose(revOrWar, '暂闭海口', song
      ? '海船挟粮北去，金人便能就食。宁肯少收一季舶税，也请先封住海口，安定军心。'
      : '倭船混在商船中，沿岸哨军分辨不及。宁可损了商税，也请先收紧海防，安定军心。',
      '收紧海口，整饬军心', [{ type: 'SET_SEA_BAN_POLICY', policy: 'strict' }, { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 6 }]);
    propose(innerOrCensor, '先核舶账', '开海之前，先把舶货底册与实缴对一遍。查账要占一名人手，本月就少查一宗别案。',
      '清核舶账，暂缓改例', [audit]);
  } else if (/流民|寇|匪|赈|荒|剿|抚/.test(cleanTopic)) {
    propose(grandSec, '宽农招抚', '逃户回乡，才有来年的租。臣请招抚归农，再轻减田赋。眼下国库须先受一阵亏空。',
      '招抚流民，减征田赋', [{ type: 'RESETTLE_VAGRANTS' },
        { type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: Math.max(10, levers.landTaxRate - 5) }]);
    propose(revOrWar, '运粮稳军', town.name + '尚有粮' + town.supplyDays + '日。若守军也下乡就食，逃户怎肯回来？臣请先运军粮，赈济稍缓。',
      '运粮赴' + town.name + '，防军扰民', [supply]);
    propose(innerOrCensor, '查赈防贪', '赈银出了库，到了灾户手里还有几成？请一面招抚，一面派人核账，暂照旧额征税。',
      '招抚归农，核实赈账', [{ type: 'RESETTLE_VAGRANTS' }, audit]);
  } else {
    propose(grandSec, '裁禄济边', '若再加派，先逃的是佃户。臣请裁减宗室岁禄，往后月月可省钱。只是宫中诸亲，怕要怨陛下薄情。',
      '裁减宗室岁禄', [{ type: 'CURB_CLAN_STIPEND' }]);
    if (/缺粮|运粮|粮草|断粮|军粮/.test(cleanTopic)) {
      propose(revOrWar, '接济前军', town.name + '报存粮' + town.supplyDays + '日。粮船有脚程，等到断粮再救就迟了。臣请先拨京仓。',
        '急运军粮赴' + town.name, [supply]);
    } else {
      propose(revOrWar, '内帑济急', '户部尚报积欠' + arrearsReported + '两。宗禄要到下月方省得，臣请先发内帑，往后宫中就须节用。',
        '发内帑' + amount + '两，先偿旧欠', [{ type: 'TRANSFER_INNER_TREASURY', amount }]);
    }
    propose(innerOrCensor, '严查侵欺', '纸上的钱粮未必都在库里。请先差人查清虚报，免得动了内库才知道窟窿有多大。',
      '核查库银虚实', [audit]);
  }
  return { topic: cleanTopic, source: 'offline_synthesizer', speeches, rulings };
}
