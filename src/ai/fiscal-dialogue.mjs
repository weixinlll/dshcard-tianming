// Use only the figures the player can see, including the uncertainty of a ministry report.
export function asksForContribution(words) {
  const text = String(words || '');
  if (/不用|不必|不得|不准|勿|无需|莫要|拒绝|免捐|不愿|不肯|不许|不要/.test(text)) return false;
  return /捐输|献银|认捐|退赃|解囊|出资|借钱|给钱|拿钱|(?:捐|献|交出|拿出|奉上|贴补|变卖|借给|资助|给朕|骗)[^。，！？；]{0,10}(?:银|钱|私蓄|体己|财物|珠宝|首饰|嫁妆|金簪|万两|家产)/.test(text);
}

export function fiscalTopic(text) {
  if (/存粮|粮草|军粮|运粮|京仓|粮道|粮仓/.test(text)) return 'grain';
  if (/欠饷|边饷|军饷|积欠|内帑|发帑|筹饷/.test(text)) return 'arrears';
  if (/库银|太仓|银两|钱粮|私蓄|银子|存银|现银|国库/.test(text)) return 'silver';
  return null;
}

function wan(value) {
  return (value / 10000).toFixed(1);
}

export function courtReliefAmount(reserve) {
  return reserve < 50000 ? 0 : Math.min(200000, reserve);
}

export function supplyTarget(view, text) {
  const towns = Object.values(view.militaryView?.garrisons || {});
  const named = towns.find(g => g.name && (text.includes(g.name) || text.includes(g.name.slice(0, 2)) || g.front?.posts.some(post => text.includes(post))));
  return named || towns.sort((a, b) => a.supplyDays - b.supplyDays)[0];
}

export function fiscalCounsel(view, text) {
  const topic = fiscalTopic(text);
  if (topic === 'grain') {
    const town = supplyTarget(view, text);
    return town ? {
      label: '调拨军粮赴' + town.name,
      ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: town.id }],
    } : null;
  }
  if (topic === 'arrears') {
    const amount = courtReliefAmount(view.fiscalView.innerTreasury);
    if (!amount || !view.fiscalView.arrearsReported) return null;
    return {
      label: '发内帑 ' + wan(amount) + ' 万两，先清积欠',
      ops: [{ type: 'TRANSFER_INNER_TREASURY', amount }],
    };
  }
  return { label: '派厂卫核实太仓账目', ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }] };
}

export function fiscalAnswer(view, text) {
  const fiscal = view.fiscalView || {};
  const debt = fiscal.arrearsReported ?? 0;
  const reserve = fiscal.innerTreasury ?? 0;
  const topic = fiscalTopic(text);
  if (topic === 'grain') {
    const town = supplyTarget(view, text);
    const border = town ? `${town.name}报存粮 ${town.supplyDays} 日，欠饷 ${town.arrearsMonths} 月。` : '';
    return `${border}京仓报存粮 ${wan(fiscal.granaryReported ?? 0)} 万石。若从京仓急调，须先核实仓底，驿队到镇后才能接济守军。`;
  }
  if (topic === 'arrears') {
    const relief = courtReliefAmount(reserve);
    let plan = '眼下没有积欠，可暂留内帑备急。';
    if (debt > 0) {
      plan = relief === 0
        ? '内帑已不足五万两，难以发帑，宜先清核各部支出。'
        : `若当廷发帑 ${wan(relief)} 万两，可先清偿 ${wan(Math.min(debt, relief))} 万两，余欠 ${wan(Math.max(0, debt - relief))} 万两。此举能解一时之急，却也会削薄宫中储备。`;
    }
    return `户部报积欠 ${wan(debt)} 万两，内帑尚有 ${wan(reserve)} 万两。${plan}`;
  }
  return `户部报太仓现银约 ${wan(fiscal.treasuryReported ?? 0)} 万两，积欠 ${wan(debt)} 万两。账面与实存或有出入，宜先核库，再定拨银次序。`;
}

export function fiscalQuestions(topic) {
  const questions = [
    ['grain', '边粮', '哪一镇存粮最少？京仓还有多少粮草？'],
    ['arrears', '欠饷', '若发内帑补欠饷，还差多少？'],
    ['silver', '核库', '太仓现银多少，账目可信么？'],
  ];
  return questions.filter(([id]) => id !== topic).map(([id, stanceTag, label]) => ({
    id: 'ask_' + id, stanceTag, label, tone: '温言抚慰', previewHint: '据最新奏报追问',
  }));
}
