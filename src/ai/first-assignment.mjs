const ASSIGNMENTS = {
  military: ['边堡屯田', '春耕抽调守军，眼前城防便薄。请拨三万两雇募民夫，先试一堡。', '军心 +5',
    { type: 'BOOST_GARRISON_MORALE', bonus: 5 }],
  fiscal: ['三船对验', '船户执单与京仓收数不合。请拨三万两设临时验所，沿漕逐船复秤。', '贪腐 −5',
    { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -5 }],
  integrity: ['乡里公榜', '乡民不敢进衙告官。请拨三万两巡县张榜，让百姓持完粮票当场核对。', '自耕农满意 +6',
    { type: 'APPLY_STRATA_SHOCK', groupId: 'yeoman', satisfactionDelta: 6 }],
  grace: ['乐籍轮休', '教坊乐工终年轮值。拟从内帑拨银一万两补足代役工钱，按月轮休。', '恩宠 +6'],
  wit: ['宫学夜读', '内廷宫人多不识家书。拟从内帑拨银一万两置灯油、纸笔，试办夜学。', '恩宠 +6'],
  clan: ['内府对账', '外家送来的礼单与库房底簿抵牾。拟从内帑拨一万两另设收发簿，出入互勘。', '恩宠 +6'],
};

export function firstAssignment(candidate, personId, exam) {
  if (!candidate.trialId) return [];
  const track = resolveAssignmentTrack(candidate, exam);
  const [title, request, benefit, impact] = ASSIGNMENTS[track];
  const cost = exam ? { treasuryDelta: -30000 } : { innerTreasuryDelta: -10000 };
  const name = candidate.name;
  const proposal = {
    id: 'first_' + personId, templateId: 'first_' + personId, category: 'first_assignment',
    title: '《' + name + '请试行' + title + '疏》', authorId: exam ? personId : null,
    authorName: exam ? name : '尚宫局代呈 · ' + name, urgency: 'high',
    excerpt: name + '初承圣眷，谨陈一事。' + request + ' 陛下当日面询所记「' + candidate.statement.slice(0, 96) + '」',
    cabinetDraft: '可先小试，限于本次开支。若库藏吃紧，亦可留待来年。',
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
      { id: 'defer', label: '暂缓 · 留银备急', rescriptText: '所奏留中，暂缓动帑。', ops: [] },
    ],
  };
  return [
    { type: 'INJECT_EMERGENT_MEMORIAL', memorial: proposal, nextMonth: true },
    {
      type: 'UPDATE_NPC_MEMORY', personId, name, kind: exam ? 'minister' : 'consort',
      lastTopic: candidate.question, rememberedQuote: candidate.question,
      lastReply: candidate.statement, impression: exam ? '殿试蒙拔擢' : '初见于御前',
    },
  ];
}

function resolveAssignmentTrack(candidate, exam) {
  const explicit = String(candidate.track || '').trim();
  if (ASSIGNMENTS[explicit]) return explicit;
  const hint = [candidate.focus, candidate.preference, candidate.specialty, candidate.personality,
    candidate.customPrompt, candidate.statement, candidate.examEssay, candidate.secretNote]
    .filter(Boolean).join(' ').toLowerCase();
  const rules = exam
    ? [['military', /军|边|兵|海防|辽东|城|驿/], ['integrity', /清廉|考成|乡|田|查|民|廉/], ['fiscal', /财|钱|粮|账|税|漕|仓|工/]]
    : [['wit', /书|文|学|诗|画|识字|墨/], ['grace', /乐|琴|舞|香|膳|医|艺/], ['clan', /家|账|外戚|门第|持家|礼/]];
  return rules.find(([, pattern]) => pattern.test(hint))?.[0] || (exam ? 'fiscal' : 'clan');
}
