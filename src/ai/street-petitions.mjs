// A witness can prompt an inquiry. Only the player's rescript can spend or collect money.
const cases = {
  salt_merchant: {
    title: '通州盐引重号',
    evidence: /盐引|船号|北栈|盐船|盐栈|私盐/,
    check: '调取盐引、关簿，逐船复核，勿使关吏先行改簿。',
    choices: [
      {
        id: 'th_raid_salt', label: '封栈追缴 · 太仓 +15 万两 · 商户满意 −6',
        rescriptText: '以船号对验关簿，实有重号者封栈追缴，所获解入太仓。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 150000, reason: '核引封栈追缴盐税' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: -6 },
        ],
      },
      {
        id: 'th_recruit_talent', label: '限期自首 · 太仓 +9 万两 · 贪腐 −2',
        rescriptText: '准船户自报重号，限期补税入太仓，交账者免封栈。',
        ops: [{ type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: 90000, corruptionDelta: -2, reason: '盐商补缴商税' }],
      },
    ],
  },
  prodigy_scholar: {
    title: '京师粮价与脚费',
    evidence: /竹筹|脚夫|脚钱|仓号|私仓|粮铺|米价/,
    check: '让脚夫持筹，与仓簿分头验对。若先封粮铺，城中米价恐怕还要涨。',
    choices: [
      {
        id: 'audit_grain', label: '核对仓簿 · 贪腐 −3 · 商户满意 −3',
        rescriptText: '密核脚筹与仓簿，核清后再定罪，不许封市。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '清查仓场虚报' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'merchant', satisfactionDelta: -3 },
        ],
      },
      {
        id: 'pay_carriers', label: '官给脚钱 · 太仓 −2 万两 · 军户满意 +5',
        rescriptText: '先给漕运脚钱，免军户垫付。令各仓凭筹核销。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -20000, requireFunds: true, reason: '补给漕运脚钱' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'military_household', satisfactionDelta: 5 },
        ],
      },
    ],
  },
  storyteller: {
    title: '广宁门粥棚虚支',
    evidence: /粥棚|粥厂|柴钱|赈粥|领柴|施粥/,
    check: '照灶数核领柴单。若停给柴米，明早等粥的百姓便要挨饿。',
    choices: [
      {
        id: 'restore_kitchens', label: '先开粥棚 · 内帑 −5000 两 · 流民满意 +6',
        rescriptText: '拨内帑五千两补足柴米，明日照常开棚，另派人看守。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', innerTreasuryDelta: -5000, requireFunds: true, reason: '粥棚添灶' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: 6 },
        ],
      },
      {
        id: 'audit_kitchens', label: '停支核账 · 贪腐 −3 · 流民满意 −2',
        rescriptText: '暂缓支柴，逐灶点验，核清领单即复供。',
        ops: [
          { type: 'APPLY_FISCAL_OUTCOME', corruptionDelta: -3, reason: '清核领柴虚报' },
          { type: 'APPLY_STRATA_SHOCK', groupId: 'vagrant', satisfactionDelta: -2 },
        ],
      },
    ],
  },
};

export function streetMemorial(scene, reply, view) {
  const witness = scene.partner;
  const topic = cases[witness.archetype];
  const turn = view.meta.turn;
  const previous = view.emperorView?.npcMemories?.[witness.id || witness.name];
  if (!topic || previous?.petitionTurn === turn) return null;

  const templateId = 'street_' + witness.archetype;
  const id = templateId + '_' + turn;
  if (view.courtView?.pendingMemorials?.some(m => m.templateId === templateId)) return null;
  if (view.chronicleView?.visibleFacts?.some(f => f.type === 'MEMORIAL_RESCRIPTED' && f.payload.memorialId === id)) return null;
  const answers = (scene.history || []).filter(line => line.playerAction).map(line => line.npcSpeech || line.text);
  const evidence = [...answers, reply].find(line => topic.evidence.test(line));
  if (!evidence) return null;

  return {
    id, templateId, category: 'theater_chain', source: 'theater_chain',
    title: '《微服访闻 · ' + topic.title + '》', authorName: '巡城御史', urgency: 'high',
    excerpt: '前门夜访，' + witness.name + '曾言：' + evidence.slice(-180) + ' 此为一面之词，谨请裁处。',
    cabinetDraft: topic.check, secretWhisper: '若需再问此人，可从紫禁城的故人记忆中寻访。',
    options: [...topic.choices, { id: 'hold', label: '留中 · 暂不处置', rescriptText: '此事留中，勿扰证人。', ops: [] }],
  };
}
