import { canServe } from '../kernel/order-terms.mjs';

// Only the explicit extension can spend new silver. Other costs belong to the selected order.
function fiscalChange(changes, reason) {
  return { type: 'APPLY_FISCAL_OUTCOME', ...changes, reason };
}

function goodwill(groupId, satisfactionDelta) {
  return { type: 'APPLY_STRATA_SHOCK', groupId, satisfactionDelta };
}

function returnCase(state, id, track, half) {
  const palace = changes => ({ type: 'APPLY_HAREM_TWIST', consortId: id, ...changes });
  switch (track) {
    case 'military': {
      const town = Object.values(state.military.garrisons).sort((a, b) => a.supplyDays - b.supplyDays)[0];
      const short = town && town.supplyDays < 30;
      return {
        evidence: half ? '水进了第一道渠。守卒点名册上一个没少，但尚未播种。'
          : '堡田已播，守堡名册与民夫领工册逐名对过，没有抽走守卒。',
        problem: (town ? town.name + '报存粮 ' + town.supplyDays + ' 日。' : '') +
          (short ? '这茬粮救不了眼前的急，民夫也要吃饭。' : '邻堡也求引水，守军却不肯再让民夫借道。'),
        keep: ['守住原堡', '以现有水渠为界，免军户加役，不开新渠。', goodwill('military_household', 4)],
        extend: ['另雇民夫通渠', '雇工绕过营门引水，民田与军田分用。', goodwill('yeoman', 6),
          goodwill('military_household', short ? -2 : 3)],
        ruling: '不加役则军户安心。引水能惠及民田，要另出工钱。',
      };
    }
    case 'fiscal': {
      const clogged = state.military.canalIntegrity < 0.85;
      return {
        evidence: half ? '三船之中，两船单据相合。第三船的发单上，船号竟被刮去一笔。'
          : '沿河两处验所都留了副单，同一船号在两仓领过脚钱，原簿已封。',
        problem: clogged ? '漕道淤浅，船户说曾换船过浅滩。若扣船查案，后船也得停。'
          : '漕道通畅，船户急着卸粮。是先放船，还是追查领钱的人？',
        keep: ['留副单先放船', '不得扣押船户，留副单备查，令各仓照号收粮。', goodwill('merchant', 5)],
        extend: ['换员复秤追账', '另派书吏两头对验，凭领款押记追究仓吏。', fiscalChange({ corruptionDelta: half ? -3 : -5 }, '整顿漕运'),
          goodwill('merchant', clogged ? -5 : -2)],
        ruling: '放船保通行。复秤能整顿仓务，但会耽搁商船。',
      };
    }
    case 'integrity': {
      const restless = state.strata.groups.yeoman.satisfaction < 45;
      return {
        evidence: half ? '一乡公榜才贴，三户便拿来了同一块田的完粮票，指印各不相同。'
          : '各乡榜数对过县簿，查出重复摊派的田亩。缴过两次粮的人家肯作证了。',
        problem: restless ? '村口聚了讨还粮票的人，县里却索要告状者姓名。' : '里正愿替县里核账，开口便要具名的票根。',
        keep: ['封名退还票根', '只公布各乡实征总数，不许里正抄取姓名。', goodwill('yeoman', restless ? 7 : 4)],
        extend: ['邻县交叉复核', '拨给路费，请邻县官吏对簿，原告姓名仍封存。', fiscalChange({ corruptionDelta: half ? -3 : -5 }, '清点重征'),
          goodwill('gentry', -4)],
        ruling: '封名可安农心。调邻县来查，难免得罪当地士绅。',
      };
    }
    case 'grace':
      return {
        evidence: half ? '夜班名单上，代役者都按了指印。白班末尾那人，连着三日替人上值。'
          : '轮休簿与领银手印逐一相符，偏有主事借排宴为名，临时把人又叫了回来。',
        problem: '明日宗亲设宴，指名要这班乐工。要保住假期，只能减乐或另雇一班。',
        keep: ['撤去宴乐', '照旧给假，宴上从简，免你再熬夜排演。', palace({ healthDelta: 4 }), goodwill('royal_clan', -3)],
        extend: ['备两班轮替', '另请一班应宴，工钱由本人画押领取。', palace({ favorDelta: 4 }), goodwill('royal_clan', 3)],
        ruling: '撤乐能让人休息，却扫宗亲的兴。雇人应宴须另付工钱。',
      };
    case 'wit': {
      const heir = state.harem.heirs?.find(child => child.motherId === id && child.talent < 100);
      return {
        evidence: half ? '廊下十人里，已有六人能自己读完家书。另四人总在点灯前被叫走。'
          : '夜学已能分班。有人给母亲写了回信，也有人把信折回袖里，怕被抄走。',
        problem: '掌事要收家书考校，我只带了她们亲手写的字帖。' +
          (heir ? heir.name + '的师傅愿用空白信笺教人写信。' : '若要再开一班，得另请女史。'),
        keep: ['只验字帖', '不收家书，凭字帖考校。你也不必夜夜陪读。', palace({ healthDelta: 4, favorDelta: 2 })],
        extend: ['添设日课', '白日另开一班，借信笺习字，不问家事。',
          palace(heir ? { favorDelta: 3, heirId: heir.id, heirTalentDelta: half ? 3 : 5 } : { favorDelta: 7 })],
        ruling: '验字帖省银省力。日课能让误了夜学的人补上，' + (heir ? '也让皇嗣一同练字。' : '要另付束脩。'),
      };
    }
    case 'clan': {
      const load = state.harem.annualClanStipendLoad;
      const saving = Math.min(half ? 12000 : 24000, Math.max(0, load - 60000));
      return {
        evidence: half ? '外家的礼单上写一匹缎，库簿却记了两匹。多领那匹已摆在案上。'
          : '出入簿合拢后，查出三笔重领。第一张领条上正是我舅家的印。',
        problem: '外家愿交回原物，求我别再往下查。' + (saving ? '宗亲岁禄册里也有重名。' : '宗亲岁禄已经很薄了。'),
        keep: ['收回原物', '交回原物，旧账止于此，此后出入须两人签押。', palace({ favorDelta: 3 }), goodwill('royal_clan', 2)],
        extend: ['彻查重领', '内外簿册一体彻查，亲贵也照章核销。', goodwill('royal_clan', -5),
          saving ? palace({ clanStipendDelta: -saving }) : fiscalChange({ corruptionDelta: -4 }, '重核簿册')],
        ruling: '收回原物可保亲情。' + (saving ? '清册能减岁禄，节省的是往后开支。' : '复核能整顿账务。'),
      };
    }
  }
}

// What the witness says on receipt of the final ruling, kept for the next audience.
export function returnAcknowledgement(task, choice) {
  if (choice === 'personal') return task.proposal.pledge;
  if (choice === 'custom') return '我记下这道手谕，照陛下亲批的意思办。';
  const extending = choice === 'extend';
  const lines = {
    military: extending ? '我去画一条绕开营门的水线，工钱按点名册给。' : '界桩就钉在渠口。换防的人今日能回家了。',
    fiscal: extending ? '我从领脚钱的押记查起。查明前，请先把船夫和仓吏的供词分开。' : '船走，单留。我在两份副单的骑缝处盖印，谁也改不得。',
    integrity: extending ? '票根由我亲手送去邻县，交接只记户号。' : '告状人的姓名我已遮好。明早还票，叫他们分开来取。',
    grace: extending ? '这一回，我让两班领舞当面交牌，代役钱也当面结。' : '我这就去撤曲单，叫今晚当值的早些回去。',
    wit: extending ? '我把日课排在交班以后。第一堂就请她们写自己的名字。' : '那我就只把字帖留下。她们再也不用怕旁人读到家里的事了。',
    clan: extending ? '第一张就查我外家的领条，我亲自陪着查。' : '东西交回去时，我要他们当着库吏的面，在收条上画押。',
  };
  return lines[task.track];
}

// The courtier can trade time, health or political support for a way to finish without new funds.
export function requestAlternative(state, personId, question, focus) {
  const task = state.emperor.npcMemories?.[personId]?.assignment;
  if (task?.status !== '待验收') return null;
  const memorialId = 'return_' + personId;
  const related = focus?.id === memorialId || question.includes(task.title) || /复命|差事|另一个办法/.test(question);
  if (!related || !/不.{0,5}(拨|加|添|出银|动银|花钱)|另.{0,4}(法|路)|省银|第三条|自己担|折中/.test(question)) return null;
  const item = state.court.pendingMemorials.find(m => m.id === memorialId);
  if (!item || item.options.some(opt => opt.id === 'personal')) return null;

  const palace = changes => ({ type: 'APPLY_HAREM_TWIST', consortId: personId, ...changes });
  const heir = state.harem.heirs?.find(child => child.motherId === personId && child.talent < 100);
  const proposals = {
    military: ['换班引水', '请两班军户轮流管水，免征民夫。田能浇上，只是守卒换防后又得下田。',
      '准军户轮值引水，不得克扣换防口粮。', goodwill('yeoman', 5), goodwill('military_household', -4)],
    fiscal: ['船户互保', '让三家船户合具保单，先放船再核号。一家报假，另两家也要停运受查。',
      '准船户联名具保，按船号查账，缺单再停运。', fiscalChange({ corruptionDelta: -2 }, '船户互保'), goodwill('merchant', -3)],
    integrity: ['乡老见证', '由乡老轮流见证，告状人隔帘对票。能避开衙役，里正却要失些脸面。',
      '准乡老见证，隔帘对票，不准泄露姓名。', goodwill('yeoman', 5), goodwill('gentry', -3),
      fiscalChange({ corruptionDelta: -1 }, '乡老见证')],
    grace: ['亲自领乐', '宴上只用一支小乐班，由我领奏。乐工能轮休，排演的辛苦我来受。',
      '准你亲自领奏小宴，原班乐工轮休。', palace({ healthDelta: -3, favorDelta: 4 }), goodwill('royal_clan', 2)],
    wit: ['亲授补课', '误了课的几个人，我在点灯前亲自补教一刻。用我编的短札，只呈字帖。少歇一刻的是我。',
      '准你亲授补课，只验字帖，不收家书。', palace({ healthDelta: -3, favorDelta: 6,
        ...(heir ? { heirId: heir.id, heirTalentDelta: 2 } : {}) })],
    clan: ['先查自家', '从我外家头一张单子查起。我愿当面叫他们退领，亲戚情面只好舍了。',
      '准先查你家礼单，重领者照价退回。', goodwill('royal_clan', -3), fiscalChange({ corruptionDelta: -3 }, '外家退领')],
  };
  const [label, pledge, rescriptText, ...ops] = proposals[task.track];
  return { memorialId, pledge, option: { id: 'personal', label, rescriptText, ops } };
}

export function assignmentReturnOps(state) {
  const ops = [];
  for (const memory of Object.values(state.emperor.npcMemories || {})) {
    const task = memory.assignment;
    if (!task || !['准行', '半额试办', '待核销', '交接复核'].includes(task.status)) continue;
    if (task.returnDue > state.meta.turn) continue;
    const id = memory.id;
    if (task.status === '待核销') {
      const auditId = 'audit_' + id;
      if ([...state.court.pendingMemorials, ...(state.court.scheduledMemorials || [])].some(item => item.id === auditId)) continue;
      const successor = state.court.ministers[state.court.offices.ministry_revenue];
      const options = [{ id: 'close', label: '核销原账，停止试办', rescriptText: '照原额核销，余事停办。', ops: [] }];
      if (canServe(successor) && successor.id !== id) {
        options.push({ id: 'handover', label: '交' + successor.name + '复核，下月复命',
          rescriptText: '原款交' + successor.name + '核账，毋得再领。', ops: [] });
      }
      ops.push({ type: 'INJECT_EMERGENT_MEMORIAL', memorial: {
        id: auditId, templateId: auditId, category: 'assignment_audit', authorName: '户部',
        authorId: successor?.id, title: '《' + memory.name + '离任 · ' + task.title + '核销》',
        urgency: 'urgent', excerpt: '原差经手人已离任。太仓已支 ' + task.spent + ' 两，请定交接或核销。两案均无新增支出。',
        options,
      } });
      continue;
    }
    const minister = state.court.ministers[task.handlerId || id];
    const person = minister || state.harem.consorts[id];
    if (!person || (minister && !canServe(minister))) continue;
    const originalStatus = task.originalStatus || task.status;
    const half = originalStatus === '半额试办';
    const report = returnCase(state, id, task.track, half);
    if (!report) continue;
    const { evidence, problem, keep, extend, ruling } = report;
    const spent = task.spent ?? (minister ? 30000 : 10000) / (half ? 2 : 1);
    const extra = minister ? (half ? 15000 : 10000) : (half ? 5000 : 4000);
    const cost = fiscalChange(minister ? { treasuryDelta: -extra } : { innerTreasuryDelta: -extra }, task.title + '续办');
    const payment = (minister ? '太仓' : '内帑') + '已拨 ' + spent + ' 两';
    const assignment = {
      ...task, spent, originalStatus, status: '待验收',
      report: { turn: state.meta.turn, payment, evidence, problem, ruling },
    };
    const memorial = {
      id: 'return_' + id, templateId: 'return_' + id, category: 'assignment_return',
      authorId: minister?.id || null, authorName: (minister ? '' : '尚宫局代呈 · ') + person.name,
      title: '《' + person.name + '复命 · ' + task.title + '》', urgency: 'high',
      excerpt: '前旨' + originalStatus + '，' + payment + '。\n' + evidence + '\n' + problem,
      cabinetDraft: ruling, secretWhisper: '原款已支，按原议收尾无需再拨。若续办，只另支新列的款项。',
      options: [
        { id: 'close', label: keep[0], rescriptText: keep[1], ops: keep.slice(2) },
        { id: 'extend', label: extend[0], rescriptText: extend[1], ops: [{ ...cost, requireFunds: true }, ...extend.slice(2)] },
      ],
    };
    ops.push({ type: 'UPDATE_NPC_MEMORY', personId: id, assignment, impression: task.title + ' · 带据复命' },
      { type: 'INJECT_EMERGENT_MEMORIAL', memorial });
  }
  return ops;
}
