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
  const track = assignmentTrack(exam, candidate.track, '', candidate.specialty || candidate.personality);
  const statement = candidate.statement || candidate.examEssay || candidate.personality;
  const interviewed = candidate.lines?.length > 0;
  const origin = interviewed ? '御前答话' : exam ? '原卷' : '入选小传';
  const [title, request, benefit, impact] = ASSIGNMENTS[track];
  const cost = exam ? { treasuryDelta: -30000 } : { innerTreasuryDelta: -10000 };
  const name = candidate.name;
  const proposal = {
    id: 'first_' + personId, templateId: 'first_' + personId, category: 'first_assignment',
    title: '《' + name + '请试行' + title + '疏》', authorId: exam ? personId : null,
    authorName: exam ? name : '尚宫局代呈 · ' + name, urgency: 'high',
    excerpt: name + '初承圣眷，谨陈一事。' + request + ' ' + origin + '「' + statement.slice(0, 96) + '」',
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
      lastTopic: interviewed ? candidate.question : origin,
      rememberedQuote: interviewed ? candidate.question : '',
      assignment: { title, track, status: '待裁', statement: statement.slice(0, 160), request },
      lastReply: interviewed ? statement : '', impression: exam ? '殿试蒙拔擢' : '初见于御前',
    },
  ];
}

export function assignmentTrack(exam, preferred, prompt, specialty, fallback) {
  const allowed = exam ? ['military', 'fiscal', 'integrity'] : ['grace', 'wit', 'clan'];
  if (allowed.includes(preferred)) return preferred;
  const rules = exam
    ? [['military', /军|边|兵|海防|辽东|城防|驿/], ['integrity', /清廉|清丈|考成|监察|吏治|廉/], ['fiscal', /财|钱|粮|账|税|漕|仓|水利/]]
    : [['clan', /理家|持家|掌家|账|门第|外戚/], ['grace', /乐|琴|舞|香|膳|医|艺/], ['wit', /书|文|学|诗|画|识字|墨/]];
  const infer = text => rules.find(([, pattern]) => pattern.test(text || ''))?.[0];
  return infer(prompt) || (allowed.includes(fallback) && !prompt ? fallback : infer(specialty)) || (exam ? 'fiscal' : 'clan');
}

const NEXT_STEP = {
  military: '我愿先呈两份名册，一份列守堡的兵，一份列雇来的民夫。少了一个守卒，便停耕。',
  fiscal: '我愿先递三船的发单、收据和仓簿。缺一纸便记作待查，不能凭此定船户的罪。',
  integrity: '我想把具名的票根封存，只张贴各里实征总数。有人报复，便请邻县复核。',
  grace: '我想先看领钱人的手印。若代役的拿不到工钱，宁可少排一场乐。',
  wit: '我想请她们各自读一封家书。识得几个字，让她们自己说，信里的话我不问。',
  clan: '我会把外家的礼单放在头一页。若有人要删，便请他在原簿上署名。',
};

export function assignmentReply(assignment) {
  const { status, title, track } = assignment;
  const prefix = {
    待裁: title + '还在候旨。最怕银子花了，却无人能验。',
    准行: '蒙准试办' + title + '，只是批了银子，还得有实据才能报成。',
    暂缓: title + '既已暂缓，我不敢动银。若许我先把章程写清，',
    另批: '关于' + title + '，我记着那道朱批「' + (assignment.rescript || '') + '」。',
  };
  return (prefix[status] || '') + NEXT_STEP[track];
}

export function assignmentDecision(state, memorial, choice, rescript) {
  if (memorial.category !== 'first_assignment') return null;
  const personId = memorial.id.replace(/^first_/, '');
  const minister = state.court.ministers[personId];
  const person = minister || state.harem.consorts[personId];
  if (!person) return null;
  const previous = state.emperor.npcMemories?.[personId]?.assignment;
  const track = previous?.track || Object.keys(ASSIGNMENTS).find(key => memorial.title.includes(ASSIGNMENTS[key][0]));
  if (!track) return null;
  const [title, request] = ASSIGNMENTS[track];
  const status = choice === 'pilot' ? '准行' : choice === 'defer' ? '暂缓' : '另批';
  const assignment = { ...previous, title, request, track, status, rescript: rescript.slice(0, 160) };
  return {
    type: 'UPDATE_NPC_MEMORY', personId, name: person.name, kind: minister ? 'minister' : 'consort',
    assignment, trustDelta: choice === 'pilot' ? 5 : choice === 'defer' ? -2 : 0,
    impression: title + ' · ' + status, lastTopic: title, rememberedQuote: rescript,
  };
}
