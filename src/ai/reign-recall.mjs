// Link advice to the sealed decision by sitting, even when a later year repeats the same policy.
export function previousAudience(chapter, personId, question) {
  if (!chapter || !/上回|上次|此前|先前|记得|前旨|前次|上道|从前|回折|后来|采纳了|朱批|那道旨|办得如何/.test(question)) return '';
  const replies = chapter.exchanges.filter(row => personId.endsWith('.' + row.person));
  const order = chapter.decisions.findLast(row => row.followUp?.authorId === personId || replies.some(reply => reply.turn === row.turn))
    || chapter.decisions.at(-1);
  if (!order) return '';
  const reply = replies.findLast(row => row.turn === order.turn && row.proposal);
  const adopted = reply && reply.proposal === order.id;
  const advice = adopted ? '陛下准了臣所请。' : reply?.proposalLabel ? '臣当时请「' + reply.proposalLabel + '」。' : '';
  const quote = order.rescript ? '，朱批「' + order.rescript + '」' : '';
  const decree = order.id === 'deferred' ? '此议留中。' : '御定「' + order.label + '」' + quote + '。';
  const report = order.followUp;
  const returnText = !report ? '' : report.ruling
    ? report.title + '已批「' + report.ruling + '」。' + (report.receipt ? report.receipt + '。' : '')
    : '随后呈了' + report.title + '。';
  return advice + decree + order.result + (order.lastSettlement ? order.lastSettlement + '。' : '') + returnText;
}
