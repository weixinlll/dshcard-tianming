import { computeStateHash } from '../kernel/state-factory.mjs';
import { orderTerms, personalMemorial } from '../kernel/order-terms.mjs';

const DIGITS = '零一二三四五六七八九';
const UNITS = { 十: 10, 百: 100, 千: 1000 };
const REFORM_TERMS = [
  [/考成|磨勘法/, 'kaocheng'],
  [/清丈|丈量田亩/, 'land_survey'],
  [/红夷|火器|大炮|床弩|佛郎机/, 'red_barbarian_cannon'],
];

function chineseSection(text) {
  if (!text) return 0;
  if (/^\d+$/.test(text)) return Number(text);
  if (!/^[零一二三四五六七八九十百千]+$/.test(text)) return NaN;
  let sum = 0, digit = null, place = 10000;
  for (const char of text) {
    if (char === '零') {
      if (digit != null) return NaN;
      continue;
    }
    if (UNITS[char]) {
      if (UNITS[char] >= place || (digit == null && (sum || char !== '十'))) return NaN;
      place = UNITS[char];
      sum += (digit ?? 1) * place;
      digit = null;
    } else {
      if (digit != null) return NaN;
      digit = DIGITS.indexOf(char);
    }
  }
  if (digit && place > 10 && sum && !text.endsWith('零' + DIGITS[digit])) return NaN;
  return sum + (digit || 0);
}

// Accept only an exact number of taels. A treasury balance is never a default order.
function silverAmount(text) {
  const matches = [...text.matchAll(/([零〇一二两三四五六七八九十百千万\d.]+)两/g)];
  if (matches.length !== 1 || /[约余多至到或半几负\-~～亿兆壹贰叁肆伍陆柒捌玖拾佰仟萬點点]|以上|以下|不足|不超/.test(text)) return null;
  if (/[零〇一二三四五六七八九十百千万\d.]/.test(text.replace(matches[0][0], ''))) return null;
  const [high, low, extra] = matches[0][1].replaceAll('两', '二').replaceAll('〇', '零').split('万');
  if (!high || extra != null || (low && /^[一二三四五六七八九]$/.test(low))) return null;
  if (low && (/^\d+$/.test(low) && low.length !== 4 || chineseSection(low) >= 10000)) return null;
  const wan = /^\d+\.\d{1,4}$/.test(high) && low === '' ? Math.round(Number(high) * 10000) : chineseSection(high) * 10000;
  const amount = low == null ? chineseSection(high) : wan + chineseSection(low);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function assignmentPlan(memorial, clause) {
  const options = memorial.options || [];
  let id;
  if (/^(?:准予|着|朕准)?(?:暂缓|缓办|留中)$/.test(clause)) id = 'defer';
  else if (/^(?:准予|着|朕准)?半额试办$/.test(clause)) id = 'half';
  else if (/^(?:准行|照准|依议|全额试办)$/.test(clause)) id = 'pilot';
  else if (/^(?:准予|着)?(?:验收|结案|核销)$/.test(clause)) id = 'close';
  else if (/^(?:准予|着)?续办$/.test(clause)) id = 'extend';
  else if (/^(?:交户部复核|改派户部|交接复核)$/.test(clause)) id = 'handover';
  const amount = silverAmount(clause);
  const option = options.find(item => {
    if (id) return item.id === id;
    if (!amount || !/^(?:准予|准|朕准|着|只准)?(?:拨|支|发|动用|从)?(?:太仓|内帑)(?:拨付|拨银|支银|拨|支|发)?[零〇一二两三四五六七八九十百千万\d.]+两(?:银子?|白银)?(?:用于|依议|照原议)?(?:试办|开办|续办|办理本案)?$/.test(clause)) return false;
    const payment = item.ops?.find(op => op.requireFunds);
    if (!payment || (clause.includes('内帑') && !payment.innerTreasuryDelta) ||
        (clause.includes('太仓') && !payment.treasuryDelta)) return false;
    return -(payment.treasuryDelta || payment.innerTreasuryDelta) === amount;
  });
  if (!option) return { reason: '请写明本案批法、银库与折中对应的金额，或直接选用折中批法' };
  return { ops: option.ops, optionId: option.id, label: option.label };
}

function ordersTaxIncrease(clause) {
  // Mentions like “减少加派” and “加派援军” are not orders to raise taxes.
  const order = clause.replace(/\s/g, '')
    .replace(/^(?:朕|准予|准|着|令|命|户部|即刻|即日|照准|决定|实行|继续|恢复|再次|重启|加紧|严行|田赋|再|请)+/, '');
  return /^(?:加派(?:田赋|钱粮|税银?|军饷|辽饷|银两)?|加税|催科)(?:以?济边|以?充军饷)?$/.test(order);
}

function affirmativeClause(clause, view) {
  const ops = [];
  const ministers = Object.values(view.courtView?.ministers || {}).filter(m => m.name && clause.includes(m.name));
  if (/抄家|籍没|抄没/.test(clause)) {
    if (ministers.length !== 1) return { reason: '请写明一位要抄没的官员姓名' };
    const m = ministers[0];
    if (!view.espionageView?.hooks || !view.espionageView.seizure) return { reason: '缺少抄没凭据与追银档案，请重新核验' };
    ops.push({ type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: m.id }, { type: 'CONSUME_MINISTER_HOOK', ministerId: m.id });
  }
  if (/暗查|密查|锦衣卫|镇抚司|缇骑|皇城司|亲事官|清查账|突击查账|核对黄册/.test(clause)) {
    if (!view.espionageView?.missions || !view.espionageView.hooks) return { reason: '缺少当前查案记录，请重新核验' };
    if (ministers.length === 1) ops.push({ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: ministers[0].id });
    else if (!ministers.length && /查账|核账|黄册|太仓账/.test(clause)) {
      if (!view.courtView?.plans?.audit) return { reason: '缺少查账用度，请重新核验' };
      ops.push({ type: 'TIGHTEN_AUDIT_SWEEP' });
    } else return { reason: '请写明一位要调查的官员姓名' };
  }
  if (/内帑|内库|私库|发帑/.test(clause)) {
    const amount = silverAmount(clause);
    if (!amount || !/动|发|支|拨|取|用|出/.test(clause)) return { reason: '请写明内帑支出，例如「发内帑一万两」' };
    const remainder = clause.replace(/[零〇一二两三四五六七八九十百千万\d.]+两/, '')
      .replace(/发帑|内帑|内库|私库|只准|准予|准|仅|只|即刻|即日|着|朕|从|动用|拨付|支取|拿出|发放|动|发|拨|取|支|用|出|白银|银子?|以|来|清偿|偿还|补|清|偿|所欠|旧欠|积欠|欠饷|军饷|边饷|济边|\s/g, '');
    if (remainder) return { reason: '内帑拨款先偿欠饷，余款入太仓。请分句写明其他事项或另选批法' };
    if (![view.fiscalView?.innerTreasury, view.fiscalView?.arrearsReported].every(Number.isFinite)) return { reason: '缺少内帑余额或欠饷数，待核验' };
    ops.push({ type: 'TRANSFER_INNER_TREASURY', amount });
  } else if (/拨银|万两|千两|\d+两|两银|太仓拨/.test(clause)) {
    return { reason: '请写明银库、金额与用途' };
  }
  for (const [pattern, reformId] of REFORM_TERMS) {
    if (!pattern.test(clause)) continue;
    if (!view.fiscalView?.reforms || !Number.isFinite(view.fiscalView.reformPrices?.[reformId] ?? view.fiscalView.reformLaunchCost)) {
      return { reason: '缺少国策进度或开办费用，待核验' };
    }
    ops.push({ type: 'START_REFORM', reformId });
  }
  if (/禁海|重申海禁|严守海禁|申严海禁/.test(clause)) ops.push({ type: 'SET_SEA_BAN_POLICY', policy: 'strict' });
  if (/开海|通商|弛禁|解除海禁|月港给引|开放市舶/.test(clause)) ops.push({ type: 'SET_SEA_BAN_POLICY', policy: 'licensed_trade' });
  if (/挑浚|疏浚|疏通漕运/.test(clause)) ops.push({ type: 'DREDGE_GRAND_CANAL' });
  if (/议和|议款|开马市|休兵/.test(clause)) {
    const targets = Object.values(view.diplomacyView?.polities || {}).filter(p => clause.includes(p.name));
    if (targets.length !== 1) return { reason: '请写明议和对象的全名' };
    ops.push({ type: 'SIGN_FRONTIER_TRUCE', polityId: targets[0].id });
  }
  if (/招抚|流民归农|安抚饥民|安置流民/.test(clause)) ops.push({ type: 'RESETTLE_VAGRANTS' });
  if (/裁抑宗禄|核减宗禄|裁减宗藩/.test(clause)) ops.push({ type: 'CURB_CLAN_STIPEND' });
  if (/经筵|东宫讲学|教习皇嗣/.test(clause)) {
    const heirs = view.haremView?.heirs || [];
    const matches = heirs.filter(child => clause.includes(child.name));
    const child = matches.length === 1 ? matches[0] : heirs.length === 1 && /^(开经筵|东宫讲学|教习皇嗣)$/.test(clause) && heirs[0];
    if (!child) return { reason: '请写明受教皇嗣的姓名' };
    ops.push({ type: 'TUTOR_IMPERIAL_HEIR', heirId: child.id });
  }
  const lower = /减税|轻徭薄赋|宽农|蠲免/.test(clause);
  const raise = /加派|加税|催科/.test(clause);
  if (lower || raise) {
    if ((lower && raise) || /[0-9一二三四五六七八九十成档%]/.test(clause)) return { reason: '请在户部指定田赋档位，手旨每次只调十档' };
    if (raise && !ordersTaxIncrease(clause)) {
      return { reason: '请到户部核对田赋。若要提高十档，请写「加税」' };
    }
    const rate = view.fiscalView?.levers?.landTaxRate;
    if (!Number.isFinite(rate)) return { reason: '缺少田赋档位，待户部核验' };
    const value = lower ? Math.max(10, rate - 10) : Math.min(90, rate + 10);
    if (lower ? value >= rate : value <= rate) return { reason: '田赋已经到达可调界限' };
    ops.push({ type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value });
  }
  if (/发粮|调粮|运粮|拨粮|送粮/.test(clause)) {
    const towns = Object.values(view.militaryView?.garrisons || {}).filter(g =>
      clause.includes(g.name) || clause.includes(g.name.slice(0, 2)) || g.front?.posts?.some(post => clause.includes(post)));
    if (towns.length !== 1 || /石|担/.test(clause)) return { reason: '请明确一个受粮军镇，具体粮数按兵部定额核办' };
    if (!view.courtView?.plans?.['grain_' + towns[0].id]) return { reason: '缺少军镇调粮定额，待核验' };
    ops.push({ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: towns[0].id });
  }
  if (/革职|罢官|下狱|诏狱|申饬/.test(clause)) {
    if (ministers.length !== 1) return { reason: '请写明一位要处置的官员姓名' };
    const severity = /下狱|诏狱/.test(clause) ? 'imprisoned' : /革职|罢官/.test(clause) ? 'dismissed' : 'reprimanded';
    ops.push({ type: 'PUNISH_MINISTER', ministerId: ministers[0].id, severity });
  }
  return ops.length ? { ops } : { reason: '未识别可执行事项，请改写或仅留批语' };
}

function revocationReason(text) {
  if (/加派|加税|催科|田赋|征税|减税/.test(text)) {
    return '请到户部核对原税档，再调整田赋。手旨「减税」下调十档，「加税」上调十档';
  }
  if (REFORM_TERMS.some(([pattern]) => pattern.test(text))) {
    return '手旨暂不能废止国策。可先查阅国策进度，或仅留批语';
  }
  return '手旨暂不能撤销已办事项。请另写要执行的政令，或仅留批语';
}

function classifyClause(text) {
  if (/若|如若|如果|倘|一旦|待.+再|除非|否则|下月|下周|明日|来月|月底|来年|日后|限期|[一二三四五六七八九十\d]+[日月周年]|之前|之后|再议|酌情/.test(text)) return '附条件';
  if (/[?？]|可否|能否|如何|何如|是否|几何|多少|何时|有何|请问|吗$|否$|么$/.test(text)) return '询问';
  if (/不|勿|毋|禁(?!海)|莫|切忌|严禁|暂停|且慢|暂缓|暂免|驳回|否决|停止|维持|无须|无需|休要|免予|反对|拒绝|以免|避免/.test(text.replace(/海禁|弛禁/g, ''))) return '禁止';
  // Revoking an earlier order needs its original terms. Never treat its subject as a new order.
  if (/取消|取缔|撤|废|罢[止免黜]|停[征办用发]|叫停|中止|终止|免[除去征]|豁免|减免|缓征/.test(text) ||
      /(?:减少|削减|减轻|[罢停免])(?:加派|加税|催科|考成|清丈|征收)/.test(text)) return '撤销';
  return '准行';
}

export function edictPlan(text, view, memorialId = null) {
  const raw = String(text || '').trim();
  const memorial = memorialId && view?.courtView?.pendingMemorials?.find(m => m.id === memorialId);
  const clauses = [];
  const ops = [];
  const issues = [];
  let optionId = null;
  if (memorialId && !memorial) issues.push('原折已失效，请重新阅折');
  if (!raw || raw.length > 320) issues.push('请将手书写在 1 到 320 字以内');
  const fragments = raw.normalize('NFKC').replace(/\d{1,3}(?:,\d{3})+(?=万?两)/g, number => number.replaceAll(',', ''))
    .split(/[,，。；;！!\n]|(?<=[?？])/).map(t => t.trim()).filter(Boolean);
  for (const fragment of fragments) {
    const clause = fragment.replace(/^(并且|并|另|又|再者)/, '').trim();
    const kind = personalMemorial(memorial) && clause === '暂缓' ? '准行' : classifyClause(clause.replace(/\s/g, ''));
    if (/[「」『』“”"]/.test(clause)) issues.push('引文请仅留批语，执行指令请另行写明');
    if (kind !== '准行') {
      clauses.push({ kind, text: fragment });
      if (kind === '附条件') issues.push('请先明确条件和期限，再另行颁旨');
      if (kind === '撤销') issues.push(revocationReason(clause));
      continue;
    }
    const plan = personalMemorial(memorial) ? assignmentPlan(memorial, clause) : affirmativeClause(clause, view || {});
    clauses.push({ kind: plan.reason ? '待澄清' : kind, text: fragment, ...(plan.label && { label: plan.label }) });
    if (plan.reason) issues.push(plan.reason);
    if (plan.optionId) {
      if (optionId) issues.push('一折只能采用一种批法');
      optionId = plan.optionId;
    }
    ops.push(...(plan.ops || []));
  }
  if (ops.length > 8) issues.push('拟办事项过多，请分旨核办');
  const keys = ops.map(op => [op.type, op.ministerId || op.targetMinisterId || op.reformId || op.garrisonId].join('.'));
  if (!optionId && new Set(keys).size !== keys.length) issues.push('同项指令重复或互相冲突，请只保留一种批法');
  if ((ops.length || optionId) && clauses.some(part => part.kind === '询问')) issues.push('请将问句和政令分开');
  if (clauses.some(c => c.kind === '禁止' && (
    (/内帑|内库|发帑/.test(c.text) && ops.some(o => o.type === 'TRANSFER_INNER_TREASURY')) ||
    (/加派|加税|催科/.test(c.text) && ops.some(o => o.type === 'ADJUST_FISCAL_LEVER' && o.value > view.fiscalView.levers.landTaxRate)) ||
    (/减税|轻徭薄赋|宽农|蠲免/.test(c.text) && ops.some(o => o.type === 'ADJUST_FISCAL_LEVER' && o.value < view.fiscalView.levers.landTaxRate)) ||
    REFORM_TERMS.some(([pattern, id]) => pattern.test(c.text) && ops.some(o => o.reformId === id)) ||
    (/议和|休兵/.test(c.text) && ops.some(o => o.type === 'SIGN_FRONTIER_TRUCE')) ||
    (/开海|通商/.test(c.text) && ops.some(o => o.policy === 'licensed_trade')) ||
    (/下狱|申饬|革职|罢官/.test(c.text) && ops.some(o => o.type === 'PUNISH_MINISTER'))
  ))) issues.push('禁止事项与拟办事项冲突，请核对');
  if (!ops.length && !optionId && !issues.length) issues.push('尚无准行事项，可仅留批语或改写');
  const effect = ops.length && !issues.length ? orderTerms(view, ops) : {};
  const blocked = issues[0] || effect.blocked || '';
  const parts = clauses.map(c => c.kind + '「' + c.text + '」' + (c.label || ''));
  const summary = [...parts, blocked || effect.effect, !blocked && (memorial ? '用印后归档' + memorial.title : '用印时复核')].filter(Boolean).join('。');
  const version = view?.meta?.actionRevision || 0;
  const planId = blocked ? null : computeStateHash({ raw, memorialId, optionId, ops, summary, version,
    reign: view?.meta?.reignId || view?.meta?.seed, turn: view?.meta?.turn, week: view?.emperorView?.weeklyActions?.key,
    inner: view?.fiscalView?.innerTreasury, debt: view?.fiscalView?.arrearsReported });
  return { ops: blocked ? [] : ops, optionId, planId, clauses, blocked, summary, status: blocked ? '待澄清' : '待核验' };
}

export function interpretFreeformEdictOffline(text, perceivedView) {
  return edictPlan(text, perceivedView).ops;
}

export async function interpretFreeformEdict(text, perceivedView) {
  return { ops: interpretFreeformEdictOffline(text, perceivedView), source: 'offline_rule' };
}
