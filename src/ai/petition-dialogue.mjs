import { orderTerms, memorialSubjectId } from '../kernel/order-terms.mjs';

const PETITION_TRADEOFFS = {
  approve_inner_silver: '军户能先领些积饷，代价是宫里少了救急的现银。请各营交来画押的领饷册，别只看兵部的拨单。',
  merchant_advance: '垫银到手就能还欠。可晋商领引在先，旁的盐商难再竞争。晋商权势到了四十五，丝行增收还要优先抵扣。',
  levy_surcharge: '催科要等州县解银，营里眼下仍要等。灾户若卖了种粮交税，来年向谁征粮？',
  audit_ministry_first: '可查出外戚隐田的线索，军前却等不到现银。查出产业和收银入库，隔着两道手续。',
  dispatch_shaanxi_grain: '边军有了接济，京仓却少一批存粮。还须等驿队赶到，先让沿途州县备好车马。',
  relief_lever_up: '农户能留些口粮，户部一面少收一面多支。饥民未必等得到月末，须盯着州县放赈。',
  launch_kaocheng: '积案可以逐月核销，地方也可能拿假册应付考核。臣请抽一县的收据和原簿逐项勘合。',
  defer_kaocheng: '省下开办银，各部的积案也照旧压着。拖得最久的几桩，臣愿先把经手人列给陛下。',
};

// Re-read the author's public proposal. A client-supplied id must never carry the price or a private annotation.
export function petitionContext(view, subjectId, focus) {
  if (!focus?.id) return null;
  const item = view.courtView.pendingMemorials.find(m => m.id === focus.id);
  if (!item || memorialSubjectId(item) !== subjectId) return null;
  const options = item.options.map(opt => {
    const terms = orderTerms(view, opt.ops);
    return { label: opt.label.replace(/^朱批[:：]\s*/, ''), effect: terms.effect, blocked: terms.blocked,
      selected: opt.id === focus.optionId, concern: PETITION_TRADEOFFS[opt.id] };
  });
  return { title: item.title, request: item.excerpt, cabinet: item.cabinetDraft, options };
}

export function petitionAnswer(petition) {
  const selected = petition.options.find(item => item.selected);
  if (!selected) {
    return petition.options.slice(0, 2).map(item =>
      '若' + item.label + '，' + (item.blocked || item.concern || item.effect || '此事便先搁下') + '。'
    ).join('').replaceAll('。。', '。');
  }
  if (selected.blocked) return '眼下' + selected.blocked + '，还得另想办法。';
  const effect = selected.effect ? '若准此议，' + selected.effect + '。' : '';
  return effect + (selected.concern || petition.cabinet.replace(/^内阁票拟[:：]\s*/, '') || '臣谨候圣裁。');
}
