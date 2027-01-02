import { returnAcknowledgement } from './assignment-returns.mjs';
import { assignmentEligible, canServe, personalMemorial, memorialSubjectId } from '../kernel/order-terms.mjs';

const ASSIGNMENTS = {
  military: ['边堡屯田', '春耕抽调守军，眼前城防便薄。请拨三万两雇募民夫，先试一堡。', '军心 +5',
    { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 5 }],
  fiscal: ['三船对验', '船户执单与京仓收数不合。请拨三万两设临时验所，沿漕逐船复秤。', '贪腐 −5',
    { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -5 }],
  integrity: ['乡里公榜', '乡民不敢进衙告官。请拨三万两巡县张榜，让百姓持完粮票当场核对。', '自耕农满意 +6',
    { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 }],
  grace: ['乐籍轮休', '教坊乐工终年轮值。拟从内帑拨银一万两补足代役工钱，按月轮休。', '恩宠 +6'],
  wit: ['宫学夜读', '内廷宫人多不识家书。拟从内帑拨银一万两置灯油、纸笔，试办夜学。', '恩宠 +6'],
  clan: ['内府对账', '外家送来的礼单与库房底簿抵牾。拟从内帑拨一万两另设收发簿，出入互勘。', '恩宠 +6'],
};

export const HALF_PLANS = {
  military: '只雇民夫修好堡外一渠，暂不开新田。水若引不进来，播多少种也是白费。',
  fiscal: '先在通州抽验三船，暂不沿河设所。发单与收据都押上船号，免得有人拿空船来抵。',
  integrity: '先贴一乡的实征总数，暂不巡县。把具名的票根锁好，免得差役挨户报复。',
  grace: '先替夜值的乐工雇代役，白日的排班暂且照旧。领工钱时让她们亲自画押。',
  wit: '先借廊下的长明灯，买纸笔教十个人读家书。暂不开新屋，也不收她们的信。',
  clan: '先核外家往来的礼单，旁的库房暂缓。若有一笔不合，我先请家里交回原物。',
};

function halfOption(track, personId, exam, title) {
  const cost = exam ? { treasuryDelta: -15000 } : { innerTreasuryDelta: -5000 };
  const [benefit, impact] = {
    military: ['军心 +2', { type: 'BOOST_GARRISON_MORALE', scope: 'all', bonus: 2 }],
    fiscal: ['贪腐 −2', { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -2 }],
    integrity: ['自耕农满意 +3', { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 3 }],
  }[track] || ['恩宠 +3', { type: 'APPLY_HAREM_TWIST', consortId: personId, favorDelta: 3, reason: title }];
  return {
    id: 'half', label: '半额试办 · ' + (exam ? '太仓 −1.5 万两' : '内帑 −5000 两') + ' · ' + benefit,
    rescriptText: '依面询所议，准拨' + (exam ? '太仓一万五千两' : '内帑五千两') + '，只办所请的头一项。',
    ops: [{ type: 'APPLY_FISCAL_OUTCOME', ...cost, requireFunds: true, reason: title + '半额试办' }, impact],
  };
}

export function firstAssignment(candidate, personId, exam) {
  const track = assignmentTrack(exam, candidate.track, '', candidate.specialty || candidate.personality);
  const statement = candidate.statement || candidate.examEssay || candidate.personality;
  const interviewed = candidate.lines?.length > 0;
  const origin = interviewed ? '御前答话' : exam ? '原卷' : '入选小传';
  const [title, request, benefit, impact] = ASSIGNMENTS[track];
  const cost = exam ? { treasuryDelta: -30000 } : { innerTreasuryDelta: -10000 };
  const name = candidate.name;
  const halfPlan = candidate.halfAsked ? HALF_PLANS[track] : '';
  const proposal = {
    id: 'first_' + personId, templateId: 'first_' + personId, category: 'first_assignment',
    title: '《' + name + '请试行' + title + '疏》', authorId: exam ? personId : null,
    authorName: exam ? name : '尚宫局代呈 · ' + name, urgency: 'high',
    excerpt: name + '初承圣眷，谨陈一事。' + request + ' ' + origin + '「' + statement.slice(0, 96) + '」',
    cabinetDraft: halfPlan ? '面询另议半额试办：' + halfPlan : '可先小试，限于本次开支。若库藏吃紧，亦可留待来年。',
    secretWhisper: '这是' + name + '第一次请领差事，朝野都在看陛下如何用人。',
    options: [
      {
        id: 'pilot', label: '准行 · ' + (exam ? '太仓 −3 万两' : '内帑 −1 万两') + ' · ' + benefit,
        rescriptText: '准其试行，所费按册核销。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', ...cost, requireFunds: true, reason: title },
          impact || { type: 'APPLY_HAREM_TWIST', consortId: personId, favorDelta: 6, reason: title },
        ],
      },
      ...(halfPlan ? [halfOption(track, personId, exam, title)] : []),
      { id: 'defer', label: '暂缓 · 留银备急', rescriptText: '所奏留中，暂缓动帑。', ops: [] },
    ],
  };
  return [
    { type: 'INJECT_EMERGENT_MEMORIAL', memorial: proposal, nextMonth: true },
    {
      type: 'UPDATE_NPC_MEMORY', personId, name, kind: exam ? 'minister' : 'consort',
      lastTopic: interviewed ? candidate.question : origin,
      rememberedQuote: interviewed ? candidate.question : '',
      assignment: {
        caseId: proposal.id, handlerId: personId, handlerName: name, fund: exam ? '太仓' : '内帑',
        requested: exam ? 30000 : 10000, title, track, status: '待裁', halfPlan, statement: statement.slice(0, 160), request,
      },
      lastReply: interviewed ? statement : '', impression: exam ? '殿试蒙拔擢' : '初见于御前',
    },
  ];
}

export function assignmentTrack(exam, preferred, prompt, specialty, fallback) {
  const allowed = exam ? ['military', 'fiscal', 'integrity'] : ['grace', 'wit', 'clan'];
  if (allowed.includes(preferred)) return preferred;
  const rules = exam
    ? [['military', /军|边|兵|海防|辽东|城防|驿/], ['integrity', /清廉|清丈|考成|监察|吏治|廉/], ['fiscal', /财|钱|粮|账|税|漕|仓|水利/]]
    : [['clan', /理家|持家|掌家|账|外戚/], ['grace', /礼乐|音律|琴|舞|调香|膳|医|艺/], ['wit', /书|文|学|诗|画|识字|墨/]];
  const infer = text => rules.find(([, pattern]) => pattern.test(text || ''))?.[0];
  return infer(prompt) || (allowed.includes(fallback) && !prompt ? fallback : infer(specialty)) || (exam ? 'fiscal' : 'clan');
}

export const NEXT_STEP = {
  military: '我愿先呈两份名册，一份列守堡的兵，一份列雇来的民夫。少了一个守卒，便停耕。',
  fiscal: '我愿先递三船的发单、收据和仓簿。缺一纸便记作待查，不能凭此定船户的罪。',
  integrity: '我想把具名的票根封存，只张贴各里实征总数。有人报复，便请邻县复核。',
  grace: '我想先看领钱人的手印。若代役的拿不到工钱，宁可少排一场乐。',
  wit: '我想请她们各自读一封家书。识得几个字，让她们自己说，信里的话我不问。',
  clan: '我会把外家的礼单放在头一页。若有人要删，便请他在原簿上署名。',
};

export function assignmentReply(assignment, question = '') {
  const { status, title, track } = assignment;
  if (status === '已撤回') return title + '因离任撤回，原请款未支。';
  if (status === '待核销') return title + '原已拨 ' + assignment.spent + ' 两，离任后待核销。';
  if (status === '交接复核' || assignment.writtenOff) return assignment.acknowledgement;
  if (assignment.report) {
    const { payment, evidence, problem, ruling } = assignment.report;
    if (status === '已结案') {
      const extra = assignment.extraSpent ? '另拨 ' + assignment.extraSpent + ' 两。' : assignment.verdict === '另批' ? '' : '未再拨银。';
      return title + '当初' + assignment.originalStatus + '，' + payment + '。' + evidence +
        '后来陛下批的是「' + assignment.finalRescript + '」' + extra;
    }
    if (assignment.proposal && /不.{0,5}(加|拨|添|花钱|出银)|补议|另.{0,3}法|代价|自己担/.test(question)) {
      return assignment.proposal.pledge;
    }
    const followUp = /选|建议|倾向|取舍|主意|利弊|舍弃|哪条|哪一条/.test(question);
    return assignment.originalStatus + '，' + payment + '。' + evidence + (followUp ? ruling : problem);
  }
  const checking = /如何验|验明|如何查|怎么查|成效|凭据|验收/.test(question);
  const amount = ['military', 'fiscal', 'integrity'].includes(track) ? '一万五千两' : '五千两';
  if (status === '半额试办') {
    return '陛下只批了' + amount + '，并无另半笔余银。' + (checking ? NEXT_STEP[track] : assignment.halfPlan);
  }
  if (status === '待裁' && assignment.halfPlan && !checking) {
    return title + '还在候旨。若只拨一半，' + assignment.halfPlan;
  }
  const prefix = {
    待裁: title + '还在候旨。最怕银子花了，却无人能验。',
    准行: '蒙准试办' + title + '，' + (assignment.spent ? assignment.fund + '已拨 ' + assignment.spent + ' 两。' : '') + '还得有实据才能报成。',
    暂缓: title + '既已暂缓，我不敢动银。若许我先把章程写清，',
    另批: '关于' + title + '，我记着那道朱批「' + (assignment.rescript || '') + '」。',
  };
  return (prefix[status] || '') + NEXT_STEP[track];
}

export function assignmentDecision(state, memorial, choice, rescript, receipts) {
  if (!personalMemorial(memorial)) return null;
  if (!assignmentEligible(state, memorial)) throw new Error('原差已撤或经手人已离任');
  const personId = memorialSubjectId(memorial);
  const minister = state.court.ministers[personId];
  const person = minister || state.harem.consorts[personId];
  if (!person) throw new Error('原案人物查无记录');
  const previous = state.emperor.npcMemories?.[personId]?.assignment;
  const option = memorial.options.find(item => item.id === choice);
  if (!option) throw new Error('请按原案批法重新核验');
  const payment = receipts.find(r => r.status === 'feasible' && r.op.type === 'APPLY_FISCAL_OUTCOME' && r.op.requireFunds)?.previewImpact;
  const spent = Math.max(0, -(payment?.treasuryDelta || payment?.innerDelta || 0));
  if (memorial.category === 'assignment_audit') {
    const successor = state.court.ministers[memorial.authorId];
    const transfer = choice === 'handover';
    if (transfer && (!canServe(successor) || successor.id !== state.court.offices.ministry_revenue)) {
      throw new Error('户部经手人已更换，请核销原账');
    }
    const acknowledgement = previous.title + '原支 ' + previous.spent + ' 两，' +
      (transfer ? '交' + successor.name + '复核，下月复命。' : '照原额核销，停止试办。');
    const assignment = {
      ...previous, acknowledgement, verdict: option.label, finalRescript: rescript,
      ...(transfer ? { status: '交接复核', handlerId: successor.id, handlerName: successor.name, returnDue: state.meta.turn + 1 }
        : { status: '已结案', writtenOff: true, closedTurn: state.meta.turn }),
    };
    return { type: 'UPDATE_NPC_MEMORY', personId, assignment, name: person.name, impression: acknowledgement };
  }
  if (memorial.category === 'assignment_return') {
    if (!previous?.report) throw new Error('原案复命凭据缺失，请核对');
    const verdict = option?.label || '另批';
    const assignment = {
      ...previous, status: '已结案', verdict, finalRescript: rescript.slice(0, 160),
      extraSpent: spent, closedTurn: state.meta.turn, acknowledgement: returnAcknowledgement(previous, choice),
    };
    return {
      type: 'UPDATE_NPC_MEMORY', personId, assignment, name: person.name, trustDelta: choice === 'extend' ? 3 : 1,
      impression: previous.title + ' · ' + verdict, lastTopic: previous.title, rememberedQuote: rescript,
    };
  }
  const track = previous?.track || Object.keys(ASSIGNMENTS).find(key => memorial.title.includes(ASSIGNMENTS[key][0]));
  if (!track) return null;
  const [title, request] = ASSIGNMENTS[track];
  const [status, trustDelta] = {
    pilot: ['准行', 5], half: ['半额试办', 2], defer: ['暂缓', -2],
  }[choice] || ['另批', 0];
  const assignment = {
    ...previous, title, request, track, status, caseId: memorial.id, handlerId: personId, handlerName: person.name,
    fund: minister ? '太仓' : '内帑', approved: spent, spent, decidedTurn: state.meta.turn, decidedWeek: state.emperor.weekOfMonth,
    ...(spent > 0 ? { returnDue: state.meta.turn + 1 } : {}),
    halfPlan: previous?.halfPlan || (choice === 'half' ? HALF_PLANS[track] : ''),
    rescript: rescript.slice(0, 160),
  };
  return {
    type: 'UPDATE_NPC_MEMORY', personId, name: person.name, kind: minister ? 'minister' : 'consort',
    assignment, trustDelta,
    impression: title + ' · ' + status, lastTopic: title, rememberedQuote: rescript,
  };
}
