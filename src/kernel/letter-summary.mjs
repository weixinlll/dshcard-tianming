// Both the warm pavilion and a character recalling a letter see only the projected case.
export function letterSummary(record) {
  const lines = [
    record.title + ' · ' + record.status,
    record.note && '当时陛下说「' + record.note + '」',
    record.decision + (record.spent ? '，内帑已付 ' + record.spent + ' 两' : '，未动内帑'),
    record.evidence || '下周回信',
    record.verdict && '后来陛下定了「' + record.verdict + '」' + (record.extraSpent ? '，另支 ' + record.extraSpent + ' 两' : '，未再支银'),
    record.result,
  ];
  return lines.filter(Boolean).join('。').replace(/。+/g, '。');
}
