import { SeededRng } from '../kernel/rng.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';

/**
 * AI Custom Policy Branch Designer (`designCustomReformNode`)
 * Powers「御笔续枝 · AI 衍生新策」(`SPROUT_AI_REFORM`) on the 29-node Plum Policy Tech Tree.
 * Online LLM designs authentic Ming institutional policy details; offline engine deterministically
 * crafts bounded, poetic, thematically matched child policy branches from `ideaText` + `parentNode`.
 */
export async function designCustomReformNode(
  { parentNode, ideaText, worldSummary = {}, rng = null, gameId = 'local', aiConfig = null } = {},
  agent = null,
  acceptAgent = null
) {
  const cleanIdea = String(ideaText || '').trim().slice(0, 80);
  if (!cleanIdea) {
    throw new Error('请御笔写下欲续枝之新策构想');
  }
  const parentName = parentNode?.name || '一条鞭法';
  const branch = ['fiscal', 'bureaucracy', 'commerce', 'military_tech'].includes(parentNode?.branch)
    ? parentNode.branch
    : 'fiscal';

  if (typeof agent === 'function') {
    try {
      const system = [
        `今为${worldSummary.era || "本朝"}，你奉旨拟订典章。皇帝欲在既有国策《${parentName}》（所属枝干：${branch}）之下「御笔续枝」，亲创一枝新国策：「${cleanIdea}」。`,
        '请依据当朝制度、财力与官职，补全这枝新国策的官修名目、六字内简称、一句梅花题咏、实政效力、银两耗时与派系支持/反对，并附一句说明此策如何承接母国策的推演依据（全中文，严禁英文术语！）。',
        '严格返回纯 JSON（不要 Markdown 代码块）：',
        '{"name":"4~8字官修国策名","shortName":"2~4字梅花牌简称","poeticLine":"12~24字梅花古韵题句","effectSummary":"20~56字清晰实效说明","aiRationale":"20~60字承接母策与朝局的推演依据","costSilver":60000..320000,"durationMonths":1..3,"monthlySilverDelta":-20000..50000,"taxEfficiencyDelta":-0.02..0.06,"corruptionDelta":-4..2,"execRateDelta":-0.01..0.05,"militaryBoost":0..6,"factionSupport":["imperial_loyalist"],"factionOppose":["gentry"]}',
      ].join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:custom-reform-sprout`,
          system,
          prompt: JSON.stringify({
            parentNode: { id: parentNode?.id, name: parentName, branch },
            ideaText: cleanIdea,
            worldSummary,
          }),
          aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim().length >= 2) {
        acceptAgent?.(response);
        const validFactions = new Set(['qingliu', 'eunuch', 'military_nobles', 'consort_kin', 'imperial_loyalist']);
        return {
          name: parsed.name.trim().slice(0, 12),
          shortName: String(parsed.shortName || parsed.name.trim().slice(0, 4)).trim().slice(0, 6),
          branch,
          parentId: parentNode?.id || 'single_whip',
          poeticLine: String(parsed.poeticLine || '御笔生春添新枝，孤梅万里吐芳华。').trim().slice(0, 36),
          effectSummary: String(parsed.effectSummary || `承《${parentName}》而行「${cleanIdea.slice(0, 22)}」，逐月增广国力。`).trim().slice(0, 80),
          aiRationale: String(parsed.aiRationale || `此策自《${parentName}》生发，顺应当下度支与朝局之需。`).trim().slice(0, 96),
          costSilver: clamp(Math.round(Number(parsed.costSilver) || 150000), 60000, 320000),
          durationMonths: clamp(Math.round(Number(parsed.durationMonths) || 2), 1, 3),
          monthlySilverDelta: clamp(Math.round(Number(parsed.monthlySilverDelta) || 18000), -30000, 60000),
          taxEfficiencyDelta: Number(clamp(Number(parsed.taxEfficiencyDelta) || 0.02, -0.04, 0.08).toFixed(3)),
          corruptionDelta: clamp(Math.round(Number(parsed.corruptionDelta) || -1), -4, 3),
          execRateDelta: Number(clamp(Number(parsed.execRateDelta) || 0.01, -0.03, 0.06).toFixed(3)),
          militaryBoost: clamp(Math.round(Number(parsed.militaryBoost) || 0), 0, 8),
          factionSupport: Array.isArray(parsed.factionSupport)
            ? parsed.factionSupport.filter(f => validFactions.has(f)).slice(0, 2)
            : ['imperial_loyalist'],
          factionOppose: Array.isArray(parsed.factionOppose)
            ? parsed.factionOppose.filter(f => validFactions.has(f)).slice(0, 2)
            : [],
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to classical offline designer
    }
  }

  const pickRng = rng || new SeededRng(`${parentNode?.id || 'root'}:${cleanIdea}`);
  let name = cleanIdea
    .replace(/^[把将着命请于在试办推行设立拟]+/, '')
    .replace(/[。！，,.!？?]+$/g, '')
    .slice(0, 7);
  if (name.length < 3) name = `钦定${name || '新政'}法`;

  let poeticLine = '御笔生春添新枝，孤梅万里吐芳华。';
  let monthlySilverDelta = 18000;
  let taxEfficiencyDelta = 0.02;
  let corruptionDelta = -1;
  let execRateDelta = 0.01;
  let militaryBoost = 0;
  let costSilver = 140000;
  let durationMonths = 2;
  let factionSupport = ['imperial_loyalist'];
  let factionOppose = ['qingliu'];
  let effectSummary = '';
  let aiRationale = '';

  if (/银号|银行|票号|纸钞|宝钞|钱庄|国债|借贷|金融/.test(cleanIdea)) {
    name =
      name.length >= 4 && name.length <= 6 && /银号|钞引|票号|国债|钱庄/.test(name)
        ? name
        : '官办汇兑银号';
    poeticLine = '朱票通流千江水，一枝红梅汇九州。';
    monthlySilverDelta = 34000;
    taxEfficiencyDelta = 0.03;
    corruptionDelta = -2;
    costSilver = 180000;
    durationMonths = 3;
    factionSupport = ['imperial_loyalist', 'eunuch'];
    factionOppose = ['qingliu'];
    effectSummary = '设官督汇兑银号畅通南北饷道，月增库银约3.4万两、赋效+3%、贪腐渐降';
    aiRationale = `承《${parentName}》折银之制，进一步以官信统摄商汇，省却运银损耗与私钱盘剥。`;
  } else if (/火|炮|铳|枪|船|舰|铁|钢|军|营|骑|兵|甲/.test(cleanIdea)) {
    name = name.length >= 4 && /火|炮|铳|船|舰|军|营|兵/.test(name) ? name : '神机改良新营';
    poeticLine = '雷霆火绽塞北雪，铁甲春风护山河。';
    monthlySilverDelta = -8000;
    taxEfficiencyDelta = 0;
    corruptionDelta = 0;
    militaryBoost = 6;
    costSilver = 190000;
    durationMonths = 2;
    factionSupport = ['military_nobles', 'imperial_loyalist'];
    factionOppose = ['qingliu'];
    effectSummary = '依新策改进军械火器与营阵，九边常备战力与士气大振（+6），略耗月度维护银';
    aiRationale = `自《${parentName}》生发军工实学，以利器代血肉，巩固九边与海疆防线。`;
  } else if (/海|商|洋|番|市舶|关|税|盐|茶|矿/.test(cleanIdea)) {
    name = name.length >= 4 && /海|商|洋|税|盐|茶|矿/.test(name) ? name : '通商榷税新例';
    poeticLine = '风满月港番舶至，金蕊暗生百货香。';
    monthlySilverDelta = 38000;
    taxEfficiencyDelta = 0.02;
    corruptionDelta = -1;
    costSilver = 150000;
    durationMonths = 2;
    factionSupport = ['eunuch', 'imperial_loyalist'];
    factionOppose = ['consort_kin'];
    effectSummary = '以官引明税取代暗中私贩，太仓月增商海税银约3.8万两，赋税流失再减';
    aiRationale = `借《${parentName}》制度根基化私利为公赋，为九边筹措长期源头活水。`;
  } else if (/查|廉|察|监|考|密|律|刑|科|吏|反腐|肃贪/.test(cleanIdea)) {
    name = name.length >= 4 && /查|廉|察|监|考|律|吏|肃/.test(name) ? name : '清吏督察新章';
    poeticLine = '寒霜淬骨百枝净，朱印悬明奸鼠惊。';
    monthlySilverDelta = 12000;
    taxEfficiencyDelta = 0.025;
    corruptionDelta = -3;
    execRateDelta = 0.03;
    costSilver = 120000;
    durationMonths = 2;
    factionSupport = ['imperial_loyalist'];
    factionOppose = ['consort_kin', 'eunuch'];
    effectSummary = '立限销号兼督吏治，政令执行度+3%、季度贪腐显著回落并追补漏赋';
    aiRationale = `上承《${parentName}》考成精神，直击州县阳奉阴违与耗羡截留之顽疾。`;
  } else if (/农|水|粮|仓|赈|田|种|番薯|土豆|蚕|桑|流民/.test(cleanIdea)) {
    name = name.length >= 4 && /农|水|粮|仓|田|薯|蚕|桑/.test(name) ? name : '劝农兴利新法';
    poeticLine = '沃野千重春雨足，满枝白花报丰年。';
    monthlySilverDelta = 14000;
    taxEfficiencyDelta = 0.035;
    corruptionDelta = -1;
    costSilver = 110000;
    durationMonths = 1;
    factionSupport = ['qingliu', 'imperial_loyalist'];
    factionOppose = [];
    effectSummary = '兴修水利推广高产粮作，赋收实效+3.5%、流民渐归农籍，奠定中兴根基';
    aiRationale = `民惟邦本，在《${parentName}》框架上厚植农桑，可治本平抑天下动荡。`;
  } else {
    monthlySilverDelta = pickRng.nextInt(14, 28) * 1000;
    taxEfficiencyDelta = 0.02;
    corruptionDelta = -1;
    execRateDelta = 0.02;
    effectSummary = `依御笔「${cleanIdea.slice(0, 18)}」试行新政，月增羡余 ${(monthlySilverDelta / 10000).toFixed(1)}万两、政令执行+2%`;
    aiRationale = `此策紧扣当下朝局痛点，自《${parentName}》抽枝扩展，兼顾开源与肃纪。`;
  }

  return {
    name: name.slice(0, 12),
    shortName: name.slice(0, 4),
    branch,
    parentId: parentNode?.id || 'single_whip',
    poeticLine,
    effectSummary: effectSummary.slice(0, 80),
    aiRationale: aiRationale.slice(0, 96),
    costSilver,
    durationMonths,
    monthlySilverDelta,
    taxEfficiencyDelta,
    corruptionDelta,
    execRateDelta,
    militaryBoost,
    factionSupport,
    factionOppose,
    source: 'offline_designer',
  };
}
