import { MISSION_META } from '../data/mission-terms.mjs';

// The program supplies legal choices. The actor may decline or nominate one by number.
export function commandOptions(g, turn) {
  const { front } = g;
  if (front.disposition || g.lastBattle?.turn === turn) return [];
  return front.plans.filter(plan => plan.available && plan.preferred)
    .map(({ post, kind, label, cost }) => ({
      label: post + label, cost,
      ops: [{ type: 'SET_FRONTIER_ORDERS', garrisonId: g.id, post, kind }],
    }));
}

export function envoyOptions(node, trip, regionId, target) {
  if (trip || node.fogLevel !== 'known') return [];
  const options = ['explore'];
  if (node.warState !== 'at_war') options.push('trade');
  if (node.contactLevel !== 'ally' || node.warState === 'at_war' || (regionId === 'joseon' && node.pactMonths <= 2)) options.push('ally');
  if (regionId === 'joseon' && node.warState !== 'at_war' && !node.pactMonths) options.push('urgent_aid');
  return options.map(kind => ({
    mission: kind, label: MISSION_META[kind].label,
    cost: '使费' + MISSION_META[kind].defaultCost + '两' + (kind === 'urgent_aid' ? '，一个月后协防' + (target || '辽东') + '三个月'
      : kind === 'ally' && regionId === 'joseon' ? '，两月后协防半年' : ''),
  }));
}

export function proposalInstruction(options) {
  if (!options.length) return '';
  const draft = options[0].mission ? '，并站在来问的天子一方，按本朝国号拟一句供他修改的国书条件，例如【拟议1｜请贵方择日遣使，互呈勘合。】。草稿须写在括号内' : '，格式【拟议1】';
  const menu = options.map((option, i) => (i + 1) + '.' + option.label + '，' + option.cost);
  return '若本次明确建议以下某项，正文中说出地点和办法，末行另标编号' + draft +
    '。不合适则不附标记。只可提议，不得执行。可选：' + menu.join('；');
}

export function parseProposal(text, options) {
  const mark = /【拟议\s*(\d+)(?:[｜|]([^】]+))?】\s*([\s\S]*)$/.exec(text);
  if (!mark) return { reply: text };
  const reply = text.slice(0, mark.index).trim();
  const option = options[Number(mark[1]) - 1];
  if (!option) return { reply };
  if (option.mission) {
    const inside = mark[2]?.trim();
    const clause = !inside || inside === '国书草稿' ? mark[3] : inside;
    const draft = clause.trim().replace(/^国书草稿[：:]\s*/, '').slice(0, 220);
    return draft ? { reply, suggestion: { ...option, draft } } : { reply };
  }
  const { post, kind } = option.ops[0];
  const names = { guard: /守|据城/, scout: /探|哨|侦/, farm: /屯田|军屯|屯种/ };
  return reply.includes(post) && names[kind].test(reply) ? { reply, suggestion: option } : { reply };
}
