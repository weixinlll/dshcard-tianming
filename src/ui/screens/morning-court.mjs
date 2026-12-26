import {
  V4_SCREENS,
  createPlayerIntent,
  formatEraYearLabel,
  formatSilverWan,
  formatGrainWan,
  computePopularMorale,
  computeArmyMorale,
 } from '../contracts.mjs';
import {
  DESK_COURT_THRONE_PROMPTS,
  deskCourtFormatSimpleMonth,
  deskCourtClassifyStance,
  deskCourtClassifyEffectTone,
  deskCourtNormalizeMorningLog,
 } from './desk-and-court-data.mjs';

export function createCourtDebateScreen({
  DESK_COURT_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  resolveSprite,
  renderReturnSeal,
  h,
  SmokeFx,
  SpriteAura,
  assetUrl,
  sound,
  useMemorialDraft,
  retireToPalace,
 }) {
  return function CourtDebateScreen(props) {
    const { data, busy, onIntent, onNavigate, onPreviewFreeform } = props;
    const topics = data?.debateTopics || [];
    const activeDebate = data?.courtView?.activeDebate || null;
    const officesMap = data?.courtView?.offices || {};
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);
    const pendingMemorials = data?.courtView?.pendingMemorials || [];
    const governanceMode = data?.courtView?.governanceMode || 'personal';
    const delegatedMonths = Number(data?.courtView?.delegatedMonths || 0);

    const [courtTab, setCourtTab] = React.useState(props.navContext?.courtTab || 'throne'); // 'throne' | 'memorials' | 'ministries' | 'delegate' | 'debate'
    const [courtMode, setCourtMode] = React.useState('consult');
    const [throneSpeech, setThroneSpeech] = React.useState(props.navContext?.question || '');
    React.useEffect(() => {
      if (props.navContext?.question) {
        setCourtTab('throne');
        setThroneSpeech(props.navContext.question);
      }
    }, [props.navContext]);
    const [selectedScrollIdx, setSelectedScrollIdx] = React.useState(1);
    const [selectedDispatchId, setSelectedDispatchId] = React.useState('inner_silver');
    const [customEdict, setCustomEdict] = React.useState('');
    const [customTopic, setCustomTopic] = React.useState('');
    const [showCustomTopic, setShowCustomTopic] = React.useState(false);
    const [previewNote, setPreviewNote] = React.useState('');
    React.useEffect(() => {
      setPreviewNote('');
      if (customEdict.trim().length < 4 || !onPreviewFreeform) return;
      let active = true;
      const timer = setTimeout(async () => {
        try {
          const preview = await onPreviewFreeform(customEdict.trim());
          const first = preview?.receipts?.[0];
          if (active) setPreviewNote(first?.summary || first?.reason || '');
        } catch {
          if (active) setPreviewNote('预核暂不可用');
        }
      }, 320);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }, [customEdict]);
    const [inlineMemIdx, setInlineMemIdx] = React.useState(() =>
      Math.max(0, pendingMemorials.findIndex(m => m.id === props.navContext?.memorialId))
    );
    const feedEndRef = React.useRef(null);

    const hallBgUrl =
      assetUrl('bg_22_forbidden_city_hall.jpg', props.resolveAssetUrl) ||
      assetUrl('bg_04_golden_hall.jpg', props.resolveAssetUrl);

    const pillarCabinet = ministersMap[officesMap.grand_secretary] || allMinisters[0] || null;
    const pillarRevenue = ministersMap[officesMap.ministry_revenue] || pillarCabinet;
    const pillarWar = ministersMap[officesMap.ministry_war] || allMinisters[1] || pillarCabinet;
    const pillarEunuch = ministersMap[officesMap.ceremonial_eunuch] || allMinisters[2] || pillarWar;
    const pillarCensor =
      ministersMap[officesMap.ministry_justice] ||
      allMinisters.find(m => m.factionId === 'qingliu' && m.id !== pillarCabinet?.id) ||
      pillarCabinet;

    const cal = data?.calendar || {};
    const eraName = cal.eraName || '崇祯';
    const eraYearLabel = typeof formatEraYearLabel === 'function' ? formatEraYearLabel(cal.eraYear || 1) : `${cal.eraYear || 1}年`;
    const monthLabel = deskCourtFormatSimpleMonth(cal.month || 11);
    const dayNumber = Math.max(1, Number(data?.emperorView?.dayNumber ?? data?.emperor?.dayNumber ?? 1) || 1);
    const rawWeek = Number(data?.emperorView?.weekOfMonth ?? data?.emperor?.weekOfMonth);
    const weekOfMonth =
      Number.isFinite(rawWeek) && rawWeek >= 1
        ? Math.min(4, Math.max(1, Math.round(rawWeek)))
        : Math.min(4, Math.floor((dayNumber - 1) / 7) + 1);

    const treasuryReported = Number(data?.fiscalView?.treasuryReported);
    const granaryReported = Number(data?.fiscalView?.granaryReported);
    const arrearsReported = Number(data?.fiscalView?.arrearsReported || 0);
    const innerTreasury = Number(data?.fiscalView?.innerTreasury || 0);
    const popularMorale =
      typeof computePopularMorale === 'function'
        ? computePopularMorale(data?.strataView?.psiEstimate)
        : 50;
    const armyMorale =
      typeof computeArmyMorale === 'function' ? computeArmyMorale(data?.militaryView) : 55;

    const govModeBadge =
      governanceMode === 'chancellor'
        ? `首辅代政 · ${pillarCabinet?.name || '内阁首辅'}（第${Math.max(1, delegatedMonths)}月）`
        : governanceMode === 'eunuch'
          ? `司礼代批 · ${pillarEunuch?.name || '司礼掌印'}（第${Math.max(1, delegatedMonths)}月）`
          : '天子亲政';

    // Normalize live morning court speeches from backend
    const liveMorningTurns = deskCourtNormalizeMorningLog(data);
    const lastTurn = liveMorningTurns.length > 0 ? liveMorningTurns[liveMorningTurns.length - 1] : null;
    const lastResp =
      lastTurn && lastTurn.responses.length > 0 ? lastTurn.responses[lastTurn.responses.length - 1] : null;
    const lastSpeakerName = lastResp?.speaker || '';
    const lastSpeakerOffice = lastResp?.officeTitle || '';

    React.useEffect(() => {
      try {
        if (courtTab === 'throne' && feedEndRef.current && typeof feedEndRef.current.scrollIntoView === 'function') {
          feedEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      } catch {
        // Headless safe
      }
    }, [courtTab, liveMorningTurns.length, busy]);

    // Determine Left & Right Standing Stage Ministers + Spotlight on last speaker
    const RIGHT_OFFICES = new Set(['ministry_war', 'ceremonial_eunuch', 'ministry_justice', 'jinyiwei_commander']);

    let leftStageMinister = pillarCabinet || pillarRevenue;
    let rightStageMinister = pillarWar || pillarEunuch;
    let leftSpeaking = false;
    let rightSpeaking = false;

    if (lastResp) {
      const matched =
        (lastResp.ministerId && ministersMap[lastResp.ministerId]) ||
        allMinisters.find(m => m.name === lastSpeakerName) ||
        allMinisters.find(m => lastSpeakerOffice && m.officeTitle === lastSpeakerOffice) ||
        null;
      if (matched) {
        if (RIGHT_OFFICES.has(matched.officeId) || matched.factionId === 'military_nobles' || matched.factionId === 'eunuch') {
          rightStageMinister = matched;
          rightSpeaking = true;
        } else {
          leftStageMinister = matched;
          leftSpeaking = true;
        }
      } else if (/兵部|司礼|锦衣|总兵|都督|提督|御史/.test(lastSpeakerOffice)) {
        rightSpeaking = true;
      } else {
        leftSpeaking = true;
      }
    }

    // Synthesize 3 real-state initial Morning Court Reports & Remonstrances when no live speech yet
    const garrisonsList = Object.values(data?.militaryView?.garrisons || {});
    const worstGarrison =
      garrisonsList
        .slice()
        .sort(
          (a, b) =>
            (Number(b?.arrearsMonths || 0) - Number(a?.arrearsMonths || 0)) ||
            (Number(a?.supplyDays ?? 45) - Number(b?.supplyDays ?? 45)) ||
            (Number(a?.morale ?? 60) - Number(b?.morale ?? 60))
        )[0] || null;
    const absentStreak = Number(data?.emperorView?.absentCourtStreak ?? data?.emperor?.absentCourtStreak ?? 0);
    const haremStreak = Number(data?.emperorView?.haremDaysStreak ?? data?.emperor?.haremDaysStreak ?? 0);
    const cabBal = Number(data?.courtView?.cabinetVsEunuchBalance ?? 50);

    const initialMorningBriefings = [
      {
        id: 'init_revenue',
        speaker: pillarRevenue?.name || '毕自严',
        officeTitle: pillarRevenue?.officeTitle || '户部尚书',
        stance: arrearsReported > 0 || treasuryReported < 600000 ? '叩首苦谏' : '出班奏报',
        text:
          arrearsReported > 0 || treasuryReported < 600000
            ? `启奏陛下！太仓实存库银仅余 ${formatSilverWan(treasuryReported)}，九边积欠军饷已达 ${formatSilverWan(arrearsReported)}，京师仓粮尚存 ${formatGrainWan(granaryReported)}。若不早定筹饷、核账或发帑之策，恐生度支断绝之虞！`
            : `启奏陛下！太仓现存银 ${formatSilverWan(treasuryReported)}、存粮 ${formatGrainWan(granaryReported)}，御用内帑 ${formatSilverWan(innerTreasury)}，本月钱粮尚足支应，伏请圣裁兴利新政。`,
      },
      {
        id: 'init_war',
        speaker: pillarWar?.name || '袁崇焕',
        officeTitle: pillarWar?.officeTitle || '兵部尚书',
        stance:
          worstGarrison && (Number(worstGarrison.arrearsMonths || 0) >= 3 || Number(worstGarrison.supplyDays ?? 45) < 25)
            ? '急奏边情'
            : '出班奏报',
        text: worstGarrison
          ? Number(worstGarrison.arrearsMonths || 0) >= 3 || Number(worstGarrison.supplyDays ?? 45) < 25
            ? `臣急奏边警！${worstGarrison.name}现驻军 ${((Number(worstGarrison.troops) || 30000) / 10000).toFixed(1)} 万，军饷积欠 ${worstGarrison.arrearsMonths} 月、存粮仅余 ${worstGarrison.supplyDays} 日，军心已跌至 ${worstGarrison.morale}，乞陛下速发粮饷以防哗变！`
            : `臣禀报防务：九边各镇平均军心 ${armyMorale}，${worstGarrison.name}驻军 ${((Number(worstGarrison.troops) || 30000) / 10000).toFixed(1)} 万、存粮 ${worstGarrison.supplyDays} 日。若陛下有意整军北伐，臣请旨加紧操练军械！`
          : `臣禀报军情：天下各镇军心 ${armyMorale}，边关哨骑日夜巡防，静候陛下圣训。`,
      },
      {
        id: 'init_remonstrate',
        speaker: pillarCensor?.name || pillarCabinet?.name || '刘宗周',
        officeTitle: pillarCensor?.officeTitle || '都察院御史',
        stance: '叩首苦谏',
        text:
          absentStreak >= 2 || haremStreak >= 2
            ? `臣冒死直谏！陛下近日久留深宫、连日疏于临轩，外朝清流颇多非议。今四海民心仅 ${popularMorale}，案头尚有 ${pendingMemorials.length} 折候旨，伏望陛下节制后宫、勤政亲贤！`
            : popularMorale < 50
              ? `臣叩首苦谏！如今四境民心仅余 ${popularMorale}，州县催科甚急，流民日众；兼之朝中内阁与内廷权衡（${cabBal}:${100 - cabBal}）暗流未息。恳请陛下轻徭安民、严饬党争！`
              : `臣谨劝圣躬：今日奉天殿尚有 ${pendingMemorials.length} 道急奏待决，四海民心 ${popularMorale}。陛下可直接当廷宣谕垂询，臣等必披沥肝胆、据实回奏！`,
      },
    ];

    async function handleSpeakInCourt(overrideText = null) {
      const clean = String(overrideText !== null ? overrideText : throneSpeech).trim();
      if (!clean || busy) return;
      const mode = overrideText !== null && courtMode === 'decree' ? 'consult' : courtMode;
      const ok = await onIntent(createPlayerIntent('SPEAK_IN_MORNING_COURT', { text: clean, mode }), {
        sfx: 'bell',
        sealText: '',
      });
      if (ok !== false && overrideText === null) setThroneSpeech('');
    }

    const returnToPalaceHub = () => retireToPalace(props);

    const fallbackScrolls = [
      {
        speaker: pillarCabinet?.name || '韩爌',
        minister: pillarCabinet,
        officeTitle: pillarCabinet?.officeTitle || '内阁首辅',
        stance: '主和缓征',
        text: '减免三饷 · 严核勋田，先安民心以固国本。',
        ruling: {
          id: 'default_r0',
          label: '轻徭宽农 · 重申考成整饬百司',
          ops: [{ type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: 45 }],
        },
      },
      {
        speaker: pillarWar?.name || '袁崇焕',
        minister: pillarWar,
        officeTitle: pillarWar?.officeTitle || '兵部尚书',
        stance: '主战加饷',
        text: '急拨军饷 · 稳固边关战事，切莫坐失宁锦战机。',
        ruling: {
          id: 'default_r1',
          label: '星夜拨粮驰援辽东宁锦镇',
          ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' }],
        },
      },
      {
        speaker: pillarEunuch?.name || '王承恩',
        minister: pillarEunuch,
        officeTitle: pillarEunuch?.officeTitle || '司礼掌印',
        stance: '内库挪补',
        text: '查抄贪官 · 暂发内帑，以济燃眉之急。',
        ruling: {
          id: 'default_r2',
          label: '发御用内帑二十万两充入太仓',
          ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, innerTreasury || 200000) }],
        },
      },
    ];

    const scrolls =
      activeDebate && Array.isArray(activeDebate.speeches) && activeDebate.speeches.length > 0
        ? activeDebate.speeches.slice(0, 3).map((sp, idx) => {
            const matchedMin =
              allMinisters.find(m => m.name === sp.speaker || m.officeTitle === sp.officeTitle) ||
              fallbackScrolls[idx]?.minister;
            return {
              speaker: sp.speaker,
              minister: matchedMin,
              officeTitle: sp.officeTitle || matchedMin?.officeTitle || '朝堂重臣',
              stance: sp.stance || '廷议奏对',
              text: sp.text,
              ruling: activeDebate.rulings?.[idx] || fallbackScrolls[idx]?.ruling,
            };
          })
        : fallbackScrolls;

    const safeIdx = Math.min(Math.max(0, Number(selectedScrollIdx) || 0), Math.max(0, scrolls.length - 1));
    const chosenScroll = scrolls[safeIdx] || scrolls[0];
    const seaOpen = data?.diplomacyView?.seaBanPolicy === 'licensed_trade';

    const quickDispatches = [
      {
        id: 'inner_silver',
        label: '发内帑济边',
        ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, Math.max(50000, innerTreasury || 0)) }],
      },
      {
        id: 'sea_policy',
        label: seaOpen ? '重申海禁' : '开海通商',
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
      },
      {
        id: 'resettle',
        label: '招抚流民',
        ops: [{ type: 'RESETTLE_VAGRANTS' }],
      },
    ];
    const activeDispatch = quickDispatches.find(d => d.id === selectedDispatchId) || null;

    const handler = chosenScroll?.minister || pillarCabinet;
    const estExecPct = Math.max(
      45,
      Math.min(
        96,
        Math.round(
          68 +
            ((handler?.governance ?? 75) - 70) * 0.4 +
            ((data?.emperor?.dread ?? 38) - 35) * 0.25 +
            (data?.fiscalView?.reforms?.kaocheng?.unlocked ? 10 : 0)
        )
      )
    );

    const conveneDebate = async topicPrompt => {
      if (busy || !String(topicPrompt || '').trim()) return;
      await onIntent(createPlayerIntent('CONVENE_COURT_DEBATE', { topic: String(topicPrompt).trim() }), {
        sfx: 'bell',
      });
      setShowCustomTopic(false);
    };

    const handlePromulgate = async () => {
      if (busy) return;
      if (customEdict.trim()) {
        const ok = await onIntent(createPlayerIntent('FREEFORM_EDICT', { text: customEdict.trim() }), {
          sfx: 'seal',
          sealText: '用宝颁诏',
        });
        if (ok !== false) {
          setCustomEdict('');
          setPreviewNote('');
        }
        return;
      }

      const ops = [];
      if (chosenScroll?.ruling?.ops?.length) {
        ops.push(...chosenScroll.ruling.ops);
      } else if (activeDispatch?.ops?.length) {
        ops.push(...activeDispatch.ops);
      }
      if (handler?.id) {
        ops.push({
          type: 'QUEUE_EDICT',
          title: chosenScroll?.ruling?.label || `${chosenScroll?.stance || '廷议'}圣裁诏`,
          handlerId: handler.id,
          cabinetStance: safeIdx === 0 ? 'endorse' : 'neutral',
        });
      }
      await onIntent(createPlayerIntent('EXECUTE_OPS', { ops }), { sfx: 'seal', sealText: '用宝颁诏' });
    };

    const handleQuickDispatch = async d => {
      setSelectedDispatchId(d.id);
      if (busy) return;
      await onIntent(createPlayerIntent('EXECUTE_OPS', { ops: d.ops }), { sfx: 'seal', sealText: d.label });
    };

    const headingTopic = activeDebate?.topic ? activeDebate.topic.slice(0, 16) : '奉天殿廷议国策';
    const formatTopicShort = rawTitle => {
      const clean = String(rawTitle || '')
        .split(/[：:]/)[0]
        .replace(/海禁开[圈阖]/g, '海禁开关')
        .trim();
      return clean || '廷议要政';
    };

    const safeInlineMemIdx = pendingMemorials.length > 0 ? Math.min(inlineMemIdx, pendingMemorials.length - 1) : 0;
    const inlineMem = pendingMemorials[safeInlineMemIdx] || null;
    const [inlineHandwrite, setInlineHandwrite] = useMemorialDraft(props, inlineMem);
    function visitOffice(screen) {
      const returnCourt = { courtTab, memorialId: inlineMem?.id };
      onNavigate?.(screen, { returnCourt, memorialId: inlineMem?.id });
    }

    function renderFlankMinister(minister, side, isSpeaking) {
      if (!minister) return null;
      const spriteUrl = assetUrl(resolveSprite(minister), props.resolveAssetUrl);
      const cls = `tm04-flank-minister ${side} ${isSpeaking ? 'speaking' : 'idle'}`;
      return h(
        'div',
        { className: cls, 'aria-hidden': 'true' },
        h('div', { className: 'tm04-flank-tag' }, `${minister.officeTitle || '廷臣'} · ${minister.name}`),
        h(
          'div',
          { className: 'tm04-flank-sprite' },
          SpriteAura && spriteUrl
            ? h(SpriteAura, {
                src: spriteUrl,
                alt: `${minister.officeTitle || ''} ${minister.name}`,
                mood: 'court',
                speaking: isSpeaking,
                dim: !isSpeaking && Boolean(lastResp),
                height: '100%',
                maxWidth: '100%',
              })
            : spriteUrl
              ? h('img', {
                  src: spriteUrl,
                  alt: minister.name,
                  className: 'tm-stage-sprite-img ' + (isSpeaking ? 'tm-sprite-speaking' : 'tm-sprite-breathe'),
                })
              : null
        )
      );
    }

    return h(
      'section',
      { className: 'tm04-root tm-scene-stage', 'aria-label': '奉天殿早朝 · 临轩听政' },
      h('style', null, DESK_COURT_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: hallBgUrl
          ? { backgroundImage: `url("${hallBgUrl}")`, backgroundPosition: 'center 32%' }
          : undefined,
      }),
      h('div', { className: 'tm04-gold-veil', 'aria-hidden': 'true' }),
      SmokeFx
        ? h(
            React.Fragment,
            null,
            h(SmokeFx, { position: 'desk', x: '29%', y: '18%', width: 96, height: 180 }),
            h(SmokeFx, { position: 'desk', x: '68%', y: '18%', width: 96, height: 180 })
          )
        : null,

      // SOLEMN RITUAL TOP BAR (Clean Obsidian-Gold)
      h(
        'header',
        { className: 'tm04-ritual-header' },
        h(
          'div',
          { className: 'tm04-ritual-brand' },
          h('div', { className: 'tm04-imperial-seal-mini', 'aria-hidden': 'true' }, h('span', null, '奉天')),
          h(
            'div',
            { className: 'tm04-ritual-title-col' },
            h(
              'div',
              { className: 'tm04-ritual-title-row' },
              h('div', { className: 'tm04-title' }, '奉天殿早朝'),
              governanceMode !== 'personal'
                ? h('span', { className: 'tm04-gov-badge delegated' }, govModeBadge)
                : null
            ),
            h(
              'div',
              { className: 'tm04-ritual-sub' },
              `${eraName}${eraYearLabel} ${monthLabel} · 第${weekOfMonth}周 · 待批 ${pendingMemorials.length} 折`
            )
          )
        ),

        // Center Slim Mode Pills (4 crisp modes, default 'throne')
        h(
          'nav',
          { className: 'tm04-mode-pills', 'aria-label': '早朝仪程切换' },
          [
            { id: 'throne', label: '🏛 临轩听政' },
            { id: 'memorials', label: `📜 当廷批奏 (${pendingMemorials.length})` },
            { id: 'ministries', label: '⚖️ 六部司务' },
            { id: 'delegate', label: '👑 委政与罢朝' },
          ].map(tab =>
            h(
              'button',
              {
                key: tab.id,
                type: 'button',
                className: 'tm04-tab-btn' + (courtTab === tab.id || (courtTab === 'debate' && tab.id === 'throne') ? ' active' : ''),
                onClick: () => {
                  sound('click', props.playSfx);
                  setCourtTab(tab.id);
                },
              },
              tab.label
            )
          )
        ),

        // Right: Live Concise Treasury/Grain/Morale Readout + 退朝回宫
        h(
          'div',
          { className: 'tm04-ritual-right' },
          h(
            'div',
            { className: 'tm04-stat-strip' },
            h('span', null, '国库 ', h('strong', null, formatSilverWan(treasuryReported))),
            h('span', { style: { opacity: 0.4 } }, '·'),
            h('span', null, '存粮 ', h('strong', null, formatGrainWan(granaryReported))),
            h('span', { style: { opacity: 0.4 } }, '·'),
            h('span', null, '民心 ', h('strong', null, popularMorale))
          ),
          renderReturnSeal({ label: '退朝回宫', variant: 'inline', onClick: returnToPalaceHub })
        )
      ),

      // ==================== MODE 1 (DEFAULT): 🏛 临轩听政 ====================
      courtTab === 'throne'
        ? h(
            'div',
            { className: 'tm04-throne-stage' },
            // 2 Frameless Standing Minister Stage Sprites Flanking Golden Throne
            renderFlankMinister(leftStageMinister, 'left', leftSpeaking),
            renderFlankMinister(rightStageMinister, 'right', rightSpeaking),

            // Lower-Center Translucent Obsidian-Gold Imperial Audience Scroll
            h(
              'section',
              { className: 'tm04-audience-scroll', 'aria-label': '奉天殿御前奏对与百官劝谏' },
              h(
                'div',
                { className: 'tm04-scroll-subbar' },
                h(
                  'div',
                  { className: 'tm04-scroll-subbar-left' },
                  h('span', null, '⚜ 奉天殿御前奏对'),
                  lastTurn?.source === 'llm'
                    ? h('span', { className: 'tm04-effect-pill jade' }, '✨ 实时 AI 朝议')
                    : lastTurn
                      ? h(
                          'span',
                          {
                            className: 'tm04-effect-pill gold',
                            title: lastTurn.aiError || '当前由本地朝议引擎响应',
                          },
                          lastTurn.aiError ? '模型未响应 · 本地朝议' : '本地朝议'
                        )
                      : h(
                          'span',
                          { style: { fontSize: '11.5px', color: '#CBB998', fontWeight: 500 } },
                          '先问策听取利弊，切到下旨执行'
                        )
                ),
                h(
                  'div',
                  { className: 'tm04-scroll-subbar-right' },
                  pendingMemorials.length > 0
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm04-mini-gold-btn alert',
                          onClick: () => {
                            sound('scroll', props.playSfx);
                            setCourtTab('memorials');
                          },
                        },
                        `待批急奏 ${pendingMemorials.length} 折 ›`
                      )
                    : null,
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm04-mini-gold-btn',
                      disabled: busy,
                      title: '鸣鞭开启三方重臣正式廷议与黄绫颁诏台',
                      onClick: () => {
                        sound('bell', props.playSfx);
                        setCourtTab('debate');
                      },
                    },
                    '🔥 激辩国题'
                  )
                )
              ),

              // Morning Court Briefing & Live Ministers' Remonstrance Log
              h(
                'div',
                { className: 'tm04-court-feed' },
                liveMorningTurns.length === 0
                  ? initialMorningBriefings.map(item =>
                      h(
                        'article',
                        { key: item.id, className: 'tm04-minister-reply' },
                        h(
                          'div',
                          { className: 'tm04-minister-reply-head' },
                          h('span', { className: 'tm04-minister-who' }, `${item.officeTitle} · ${item.speaker}`),
                          h(
                            'span',
                            { className: `tm04-stance-pill ${deskCourtClassifyStance(item.stance)}` },
                            item.stance
                          )
                        ),
                        h('div', { className: 'tm04-minister-text' }, item.text)
                      )
                    )
                  : liveMorningTurns.map((turn, tIdx) =>
                      h(
                        'div',
                        { key: turn.id || tIdx, style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                        turn.emperorSpeech
                          ? h(
                              'div',
                              { className: 'tm04-emperor-decree' },
                              h('strong', null, '👑 圣谕宣示：'),
                              h('span', null, `「${turn.emperorSpeech}」`)
                            )
                          : null,
                        turn.responses.map((resp, rIdx) =>
                          h(
                            'article',
                            { key: resp.id || `${tIdx}_${rIdx}`, className: 'tm04-minister-reply' },
                            h(
                              'div',
                              { className: 'tm04-minister-reply-head' },
                              h('span', { className: 'tm04-minister-who' }, resp.officeTitle + ' · ' + resp.speaker),
                              ministersMap[resp.ministerId] && h('button', {
                                type: 'button', className: 'tm04-stance-pill', disabled: busy,
                                style: { cursor: 'pointer', color: '#ffe1a2', background: '#593522' },
                                onClick: () => onNavigate(V4_SCREENS.STAGE_AUDIENCE, {
                                  subjectKind: 'minister', subjectId: resp.ministerId,
                                  courtQuote: resp.text.slice(0, 120), returnCourt: { courtTab: 'throne' },
                                }),
                              }, '召入暖阁'),
                              h(
                                'span',
                                { className: `tm04-stance-pill ${deskCourtClassifyStance(resp.stance)}` },
                                resp.stance
                              )
                            ),
                            h('div', { className: 'tm04-minister-text' }, resp.text)
                          )
                        ),
                        turn.summaryNote
                          ? h('div', { className: 'tm04-dark-note' }, turn.summaryNote)
                          : null,
                        turn.effectsSummary.length > 0
                          ? h(
                              'div',
                              { className: 'tm04-effect-echo' },
                              h('span', { className: 'tm04-effect-echo-label' }, '「朝议实效回响」'),
                              turn.effectsSummary.map((eff, eIdx) =>
                                h(
                                  'span',
                                  {
                                    key: eIdx,
                                    className: `tm04-effect-pill ${deskCourtClassifyEffectTone(eff)}`,
                                  },
                                  eff
                                )
                              )
                            )
                          : null
                      )
                    ),
                busy
                  ? h('div', { className: 'tm04-busy-pulse' }, '✦ 文武百官俯伏听宣，正拟奏对…')
                  : null,
                h('div', { ref: feedEndRef })
              ),

              // Direct Throne Speech Input Bar
              h(
                'form',
                {
                  className: 'tm04-throne-compose',
                  onSubmit: e => {
                    e.preventDefault();
                    handleSpeakInCourt();
                  },
                },
                h(
                  'div',
                  { className: 'tm04-prompt-chips' },
                  (courtMode === 'council' ? [
                    { id: 'garrison', label: '两镇先救谁', speech: '户部、兵部，只够先救一镇，给哪一镇，另一镇靠什么撑？' },
                    { id: 'ledger', label: '当面核账', speech: '太仓奏报有多少能立即动用？请一人主张，一人指出最可疑的一笔。' },
                    { id: 'burden', label: '谁来出钱', speech: '不加田赋，如何补饷？各说一条要得罪人的办法。' },
                  ] : DESK_COURT_THRONE_PROMPTS).map(p =>
                    h(
                      'button',
                      {
                        key: p.id,
                        type: 'button',
                        className: 'tm04-prompt-chip',
                        disabled: busy,
                        title: `问策「${p.speech}」`,
                        onClick: () => handleSpeakInCourt(p.speech),
                      },
                      `✦ ${p.label}`
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'tm04-compose-row' },
                  h('select', {
                    value: courtMode,
                    'aria-label': '早朝发言方式',
                    disabled: busy,
                    style: { background: '#40241B', color: '#FFE1A2', border: '1px solid #B8954F', borderRadius: '4px', padding: '8px' },
                    onChange: e => setCourtMode(e.target.value),
                  }, h('option', { value: 'consult' }, '问策'), h('option', { value: 'council' }, '联席问策'), h('option', { value: 'decree' }, '下旨')),
                  h('input', {
                    type: 'text',
                    className: 'tm04-throne-input',
                    value: throneSpeech,
                    disabled: busy,
                    maxLength: 260,
                    placeholder: courtMode === 'council' ? '点名两位大臣，或由六部推举。两人先后奏对，仅问策…' : courtMode === 'consult' ? '向百官问策，听取利弊，暂不执行…' : '写下旨意，群臣将奉旨执行并回奏…',
                    'aria-label': '奉天殿御前宣谕输入框',
                    onChange: e => setThroneSpeech(e.target.value),
                  }),
                  h(
                    'button',
                    {
                      type: 'submit',
                      className: 'tm04-proclaim-btn',
                      disabled: busy || !throneSpeech.trim(),
                    },
                    busy ? '百官奏对中…' : courtMode === 'council' ? '听两臣辩议' : courtMode === 'consult' ? '听取奏对' : '宣谕百官'
                  )
                )
              )
            )
          )
        : // ==================== MODE 2: 📜 当廷批奏 ====================
          courtTab === 'memorials'
            ? h(
                'div',
                { className: 'tm04-panel-wrap' },
                pendingMemorials.length === 0
                  ? h(
                      'div',
                      { className: 'tm04-lacquer-card', style: { maxWidth: '680px', margin: '18px auto' } },
                      h('h3', { className: 'tm04-lacquer-card-title' }, '今日朝堂已无积压奏折'),
                      h(
                        'p',
                        { style: { margin: 0, fontSize: '14px', lineHeight: 1.75, color: '#E8DAC0' } },
                        '百官呈递的本章俱已批结！陛下可返回「临轩听政」御前训谕百官，或在「六部司务」颁行新政，亦可前往御案自由手写圣旨。'
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn primary',
                            style: { flex: 1 },
                            onClick: () => visitOffice(V4_SCREENS.MEMORIAL_DESK),
                          },
                          h('strong', null, '前往乾清宫御案 · 自由手写圣旨 →')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            style: { flex: 1 },
                            onClick: () => setCourtTab('throne'),
                          },
                          h('strong', null, '返回奉天殿 · 临轩听政')
                        )
                      )
                    )
                  : h(
                      'div',
                      { className: 'tm04-cards-grid two-col' },
                      h(
                        'div',
                        { className: 'tm04-lacquer-card' },
                        h(
                          'div',
                          { className: 'tm04-lacquer-card-head' },
                          h('h3', { className: 'tm04-lacquer-card-title' }, `待批奏折列表（共 ${pendingMemorials.length} 折）`),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm04-mini-gold-btn',
                              onClick: () => visitOffice(V4_SCREENS.MEMORIAL_DESK),
                            },
                            '移驾御案全屏细阅 →'
                          )
                        ),
                        pendingMemorials.map((m, idx) =>
                          h(
                            'button',
                            {
                              key: m.id,
                              type: 'button',
                              className: 'tm04-order-btn' + (idx === safeInlineMemIdx ? ' active' : ''),
                              onClick: () => {
                                setInlineMemIdx(idx);
                              },
                            },
                            h('strong', null, `${m.urgency === 'urgent' ? '🔥 ' : ''}${m.title}`),
                            h('small', null, `${m.authorName || '廷臣'} · ${String(m.excerpt || '').slice(0, 46)}…`)
                          )
                        )
                      ),
                      inlineMem
                        ? h(
                            'div',
                            { className: 'tm04-lacquer-card' },
                            h(
                              'div',
                              { className: 'tm04-lacquer-card-head' },
                              h('h3', { className: 'tm04-lacquer-card-title' }, inlineMem.title),
                              h('span', { className: 'tm04-lacquer-meta' }, inlineMem.authorName || '廷臣')
                            ),
                            h('div', { style: { fontSize: '13.5px', lineHeight: 1.78, color: '#F4EAD6' } }, inlineMem.excerpt),
                            h(
                              'div',
                              { className: 'tm04-dark-note' },
                              h('strong', { style: { color: '#FCE09B' } }, '内阁票拟：'),
                              h('span', null, String(inlineMem.cabinetDraft || '').replace(/^内阁票拟[:：]\s*/, ''))
                            ),
                            h('textarea', {
                              className: 'tm04-dark-textarea',
                              value: inlineHandwrite,
                              disabled: busy,
                              placeholder: '✍ 或直接御笔手写朱批（AI 实时裁决并批结此折）…',
                              onChange: e => setInlineHandwrite(e.target.value),
                            }),
                            inlineHandwrite.trim()
                              ? h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm04-order-btn primary',
                                    disabled: busy,
                                    onClick: async () => {
                                      const ok = await onIntent(
                                        createPlayerIntent('FREEFORM_EDICT', {
                                          text: inlineHandwrite.trim(),
                                          memorialId: inlineMem.id,
                                        }),
                                        { sfx: 'seal', sealText: '御笔亲批' }
                                      );
                                      if (ok !== false) setInlineHandwrite('');
                                    },
                                  },
                                  h('strong', null, '🔴 钤印颁行 · AI 推演手写朱批')
                                )
                              : null,
                            (inlineMem.options || []).map((opt, oIdx) =>
                              h(
                                'button',
                                {
                                  key: opt.id,
                                  type: 'button',
                                  className: 'tm04-order-btn',
                                  disabled: busy,
                                  onClick: () =>
                                    onIntent(
                                      createPlayerIntent('RESOLVE_MEMORIAL_OPTION', {
                                        memorialId: inlineMem.id,
                                        optionId: opt.id,
                                      }),
                                      { sfx: 'seal', sealText: '御览准奏' }
                                    ),
                                },
                                h('strong', null, `快捷采纳方案 ${oIdx + 1}：${String(opt.label || '').replace(/^朱批[:：]\s*/, '')}`),
                                opt.rescriptText ? h('small', null, `拟旨：「${opt.rescriptText}」`) : null
                              )
                            )
                          )
                        : null
                    )
              )
            : // ==================== MODE 3: ⚖️ 六部司务 (Dark-Lacquer Glass) ====================
              courtTab === 'ministries'
                ? h(
                    'div',
                    { className: 'tm04-panel-wrap' },
                    h(
                      'div',
                      { className: 'tm04-cards-grid' },
                      // Card 1: 户部钱粮与国策
                      h(
                        'article',
                        { className: 'tm04-lacquer-card' },
                        h(
                          'div',
                          { className: 'tm04-lacquer-card-head' },
                          h('h3', { className: 'tm04-lacquer-card-title' }, '💰 户部司务 · 钱粮与国策'),
                          h('span', { className: 'tm04-lacquer-meta' }, `库银 ${formatSilverWan(treasuryReported)}`)
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('MORNING_COURT_ACTION', { action: 'tax_relief' }), { sfx: 'seal', sealText: '减税赈荒' }),
                          },
                          h('strong', null, '当廷减税赈荒安民'),
                          h('small', null, '拨银 4万两 · 自耕农+7 · 流民+6 · 圣望+5')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy || innerTreasury < 50000,
                            onClick: () => onIntent(createPlayerIntent('MORNING_COURT_ACTION', { action: 'inner_fund' }), { sfx: 'seal', sealText: '发帑济国' }),
                          },
                          h('strong', null, '发皇帝内帑补贴太仓'),
                          h('small', null, `将大内私银转入国库太仓（内帑现存 ${formatSilverWan(innerTreasury)}）`)
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }] }), { sfx: 'seal', sealText: seaOpen ? '重申海禁' : '开海通商' }),
                          },
                          h('strong', null, seaOpen ? '重申海禁 · 整饬海防' : '弛禁开海 · 市舶抽税'),
                          h('small', null, seaOpen ? '当前已开海，可收紧海禁稳固士绅' : '开放东南海贸赚取美洲白银与商税')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn primary',
                            onClick: () => {
                              sound('scroll', props.playSfx);
                              visitOffice(V4_SCREENS.PLUM_REFORM);
                            },
                          },
                          h('strong', null, '展开户部算珠账册与红梅国策树 →'),
                          h('small', null, '细调田赋盐税、查看暗账，并在梅花枝头点亮/AI续枝国策')
                        )
                      ),

                      // Card 2: 兵部战事与边防
                      h(
                        'article',
                        { className: 'tm04-lacquer-card' },
                        h(
                          'div',
                          { className: 'tm04-lacquer-card-head' },
                          h('h3', { className: 'tm04-lacquer-card-title' }, '⚔️ 兵部司务 · 战事与粮饷'),
                          h(
                            'span',
                            { className: 'tm04-lacquer-meta' },
                            `运河完好 ${(() => {
                              const raw = Number(data?.militaryView?.canalIntegrity ?? 78);
                              return raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
                            })()}%`
                          )
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('MORNING_COURT_ACTION', { action: 'military_aid' }), { sfx: 'drum', sealText: '犒赏三军' }),
                          },
                          h('strong', null, '当廷拨银犒赏三军'),
                          h('small', null, '拨银 6万两 · 全军军心+10 · 军户+6，力防哗变')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' }] }), { sfx: 'drum', sealText: '星夜援辽' }),
                          },
                          h('strong', null, '星夜调粮驰援辽东前线'),
                          h('small', null, '拨粮 25 万石，下月抵镇后增加军粮和士气')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'DREDGE_GRAND_CANAL' }] }), { sfx: 'seal', sealText: '疏浚运河' }),
                          },
                          h('strong', null, '敕令工部疏浚京杭漕运'),
                          h('small', null, '恢复南北粮道通畅，保障京师与边关补给')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn primary',
                            onClick: () => {
                              sound('drum', props.playSfx);
                              visitOffice(V4_SCREENS.FRONTIER_WAR);
                            },
                          },
                          h('strong', null, '展开兵部战事沙盘（募兵·整备·北伐） →'),
                          h('small', null, '逐镇督战、扩军列装、主动出击或驰援边关')
                        )
                      ),

                      // Card 3: 吏部百官与厂卫考成
                      h(
                        'article',
                        { className: 'tm04-lacquer-card' },
                        h(
                          'div',
                          { className: 'tm04-lacquer-card-head' },
                          h('h3', { className: 'tm04-lacquer-card-title' }, '⚖️ 吏部与厂卫 · 考成肃贪'),
                          h('span', { className: 'tm04-lacquer-meta' }, `在朝 ${allMinisters.length} 位重臣`)
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('MORNING_COURT_ACTION', { action: 'crackdown' }), { sfx: 'seal', sealText: '考成肃贪' }),
                          },
                          h('strong', null, '奉天殿当廷考成 · 铁腕肃贪'),
                          h('small', null, '追赃 +5万两 · 贪腐-5 · 帝威+6 · 劳心+6')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => props.onOpenSelection('exam'),
                          },
                          h('strong', null, '诏开恩科 · 殿试拔才'),
                          h('small', null, '阅三份策论，可当面出题，亲点一人为状元')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn',
                            disabled: busy,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'TIGHTEN_AUDIT_SWEEP' }] }), { sfx: 'whisper', sealText: '厂卫核账' }),
                          },
                          h('strong', null, '遣锦衣卫全朝清核暗账'),
                          h('small', null, '提升暗账核查覆盖率，揭露户部虚报与官员私心')
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm04-order-btn primary',
                            onClick: () => {
                              sound('scroll', props.playSfx);
                              visitOffice(V4_SCREENS.COURT_SCROLL);
                            },
                          },
                          h('strong', null, '展开内阁六部官制谱（任免 / 下狱 / 私晤） →'),
                          h('small', null, '查看每位大臣忠奸政绩、调换官职或邀入乾清夜宴')
                        )
                      )
                    )
                  )
                : // ==================== MODE 4: 👑 委政与罢朝 (Dark-Lacquer Glass) ====================
                  courtTab === 'delegate'
                    ? h(
                        'div',
                        { className: 'tm04-panel-wrap' },
                        governanceMode !== 'personal'
                          ? h(
                              'div',
                              {
                                className: 'tm04-lacquer-card',
                                style: {
                                  maxWidth: '1160px',
                                  margin: '0 auto 14px',
                                  borderColor: '#E89268',
                                  background: 'linear-gradient(90deg, rgba(146, 30, 22, 0.44), rgba(22, 16, 12, 0.90))',
                                  flexDirection: 'row',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  flexWrap: 'wrap',
                                },
                              },
                              h(
                                'div',
                                null,
                                h('strong', { style: { fontSize: '15px', color: '#FFE4BA' } }, `当前处于「${govModeBadge}」状态`),
                                h('div', { style: { fontSize: '12.5px', color: '#E8D5B4', marginTop: '3px' } }, '您随时可以收回大权恢复亲政，防止权臣或阉党尾大不掉！')
                              ),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'tm04-proclaim-btn',
                                  disabled: busy,
                                  onClick: () =>
                                    onIntent(createPlayerIntent('DELEGATE_COURT_GOVERNANCE', { mode: 'personal', permanent: true, handlePendingNow: false }), {
                                      sfx: 'bell',
                                      sealText: '收回亲政',
                                    }),
                                },
                                '👑 收回乾纲 · 恢复皇帝亲政'
                              )
                            )
                          : null,
                        h(
                          'div',
                          { className: 'tm04-cards-grid' },
                          // Playstyle 1: 全权委政首辅
                          h(
                            'article',
                            { className: 'tm04-lacquer-card' },
                            h(
                              'div',
                              { className: 'tm04-lacquer-card-head' },
                              h('h3', { className: 'tm04-lacquer-card-title' }, '📜 全权委政首辅（丞相代政）'),
                              h('span', { className: 'tm04-lacquer-meta' }, pillarCabinet?.name || '内阁首辅')
                            ),
                            h(
                              'div',
                              { style: { fontSize: '13px', lineHeight: 1.65, color: '#E7DAC0' } },
                              `将朝堂奏折与日常政务全权托付给内阁首辅「${pillarCabinet?.name || '首辅'}」（治政 ${pillarCabinet?.governance ?? 78} · 威望 ${pillarCabinet?.prestige ?? 75}）。贤相代政可保库银丰盈、为你大减劳心；但久委则首辅党羽坐大，小心变成权相专权！`
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn primary',
                                disabled: busy,
                                onClick: () =>
                                  onIntent(
                                    createPlayerIntent('DELEGATE_COURT_GOVERNANCE', {
                                      mode: 'chancellor',
                                      permanent: false,
                                      handlePendingNow: true,
                                    }),
                                    { sfx: 'seal', sealText: '首辅代政' }
                                  ),
                              },
                              h('strong', null, `本月交给首辅「${pillarCabinet?.name || '首辅'}」全权处理`),
                              h('small', null, `立刻代批当前全部 ${pendingMemorials.length} 份奏折 · 劳心 -14 · 留出精力去后宫/出宫`)
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn',
                                disabled: busy,
                                onClick: () =>
                                  onIntent(
                                    createPlayerIntent('DELEGATE_COURT_GOVERNANCE', {
                                      mode: 'chancellor',
                                      permanent: true,
                                      handlePendingNow: true,
                                    }),
                                    { sfx: 'seal', sealText: '垂拱委政' }
                                  ),
                              },
                              h('strong', null, '开启「长期委政首辅 · 垂拱而治」'),
                              h('small', null, '今后每月自动由首辅代行常政，安寝后直接于紫禁皇城醒来')
                            )
                          ),

                          // Playstyle 2: 司礼监代批
                          h(
                            'article',
                            { className: 'tm04-lacquer-card' },
                            h(
                              'div',
                              { className: 'tm04-lacquer-card-head' },
                              h('h3', { className: 'tm04-lacquer-card-title' }, '🏮 司礼监秉笔代批（内廷制衡）'),
                              h('span', { className: 'tm04-lacquer-meta' }, pillarEunuch?.name || '司礼掌印')
                            ),
                            h(
                              'div',
                              { style: { fontSize: '13px', lineHeight: 1.65, color: '#E7DAC0' } },
                              `将朱笔批红权交予司礼监掌印「${pillarEunuch?.name || '王承恩'}」代行。内廷行事决断、可借矿税榷关替你搜罗大量内帑私银并压制东林清流，但贪腐与阉党权势亦会同步抬头。`
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn primary',
                                disabled: busy,
                                onClick: () =>
                                  onIntent(
                                    createPlayerIntent('DELEGATE_COURT_GOVERNANCE', {
                                      mode: 'eunuch',
                                      permanent: false,
                                      handlePendingNow: true,
                                    }),
                                    { sfx: 'seal', sealText: '司礼代批' }
                                  ),
                              },
                              h('strong', null, `本月交司礼监「${pillarEunuch?.name || '掌印'}」代批`),
                              h('small', null, `立刻代决全部 ${pendingMemorials.length} 份奏折 · 内帑 +6.5万两 · 压制清流`)
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn',
                                disabled: busy,
                                onClick: () =>
                                  onIntent(
                                    createPlayerIntent('DELEGATE_COURT_GOVERNANCE', {
                                      mode: 'eunuch',
                                      permanent: true,
                                      handlePendingNow: true,
                                    }),
                                    { sfx: 'seal', sealText: '内廷秉笔' }
                                  ),
                              },
                              h('strong', null, '开启「长期司礼监秉笔代政」'),
                              h('small', null, '效仿深宫垂拱之制，以内廷压制外朝文官')
                            )
                          ),

                          // Playstyle 3: 退朝 / 今日罢朝
                          h(
                            'article',
                            { className: 'tm04-lacquer-card' },
                            h(
                              'div',
                              { className: 'tm04-lacquer-card-head' },
                              h('h3', { className: 'tm04-lacquer-card-title' }, '🥂 罢朝游宴 · 退朝回宫'),
                              h('span', { className: 'tm04-lacquer-meta' }, '率性御极')
                            ),
                            h(
                              'div',
                              { style: { fontSize: '13px', lineHeight: 1.65, color: '#E7DAC0' } },
                              '今日朝议已毕，或倦听百官争吵？可传旨退朝回紫禁皇城，亦可径入坤宁宫翻牌侍寝或微服出宫巡游，全凭圣心做主。'
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn primary',
                                disabled: busy,
                                onClick: returnToPalaceHub,
                              },
                              h('strong', null, '🏛 礼毕退朝 · 返回紫禁皇城主殿'),
                              h('small', null, '正常结束早朝仪程，展开九殿理政、后宫或出宫巡游')
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn',
                                disabled: busy,
                                onClick: async () => {
                                  const ok = await onIntent(createPlayerIntent('SKIP_COURT_INDULGE', { destination: 'harem', openScene: false }), {
                                    sfx: 'goblet',
                                    sealText: '罢朝入宫',
                                  });
                                  if (ok !== false) onNavigate?.(V4_SCREENS.HAREM_JADE);
                                },
                              },
                              h('strong', null, '🏮 今日免朝 · 径入后宫寻欢'),
                              h('small', null, '直奔坤宁宫翻牌侍寝与 AI 互动，大幅舒压')
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn',
                                disabled: busy,
                                onClick: async () => {
                                  const ok = await onIntent(createPlayerIntent('SKIP_COURT_INDULGE', { destination: 'incognito', openScene: false }), {
                                    sfx: 'lantern',
                                    sealText: '罢朝微服',
                                  });
                                  if (ok !== false) onNavigate?.(V4_SCREENS.AFTER_COURT);
                                },
                              },
                              h('strong', null, '🐎 今日免朝 · 出宫巡游微服'),
                              h('small', null, '换上常服出宫逛京师东市、秋狝围猎或访奇才')
                            )
                          )
                        )
                      )
                    : // ==================== SUB-MODE: 🔥 激辩国题 (CONVENE_COURT_DEBATE + Yellow Silk Edict) ====================
                      h(
                        React.Fragment,
                        null,
                        h(
                          'div',
                          { className: 'tm04-debate-subbar' },
                          h(
                            'div',
                            { style: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' } },
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-mini-gold-btn',
                                onClick: () => {
                                  sound('click', props.playSfx);
                                  setCourtTab('throne');
                                },
                              },
                              '← 返回临轩听政'
                            ),
                            h('span', { style: { fontSize: '13px', fontWeight: 700, color: '#F6DCA0' } }, `当前廷议：${headingTopic}`)
                          ),
                          h(
                            'div',
                            { className: 'tm04-topic-bar' },
                            topics.slice(0, 3).map(tp =>
                              h(
                                'button',
                                {
                                  key: tp.id,
                                  type: 'button',
                                  className: 'tm04-topic-chip' + (activeDebate?.topic === tp.prompt ? ' active' : ''),
                                  disabled: busy,
                                  title: String(tp.title || '').replace(/海禁开[圈阖]/g, '海禁开关'),
                                  onClick: () => conveneDebate(tp.prompt),
                                },
                                formatTopicShort(tp.title)
                              )
                            ),
                            showCustomTopic
                              ? h(
                                  'span',
                                  { style: { display: 'inline-flex', gap: '4px' } },
                                  h('input', {
                                    type: 'text',
                                    value: customTopic,
                                    placeholder: '亲书廷议辩题…',
                                    onChange: e => setCustomTopic(e.target.value),
                                    onKeyDown: e => {
                                      if (e.key === 'Enter') conveneDebate(customTopic);
                                    },
                                    style: {
                                      width: '150px',
                                      padding: '3px 7px',
                                      background: '#F4EBDA',
                                      border: '1px solid #B8954F',
                                      fontFamily: 'inherit',
                                      fontSize: '12px',
                                    },
                                  }),
                                  h(
                                    'button',
                                    {
                                      type: 'button',
                                      className: 'tm04-topic-chip active',
                                      disabled: busy || !customTopic.trim(),
                                      onClick: () => conveneDebate(customTopic),
                                    },
                                    '鸣鞭开议'
                                  )
                                )
                              : h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm04-topic-chip',
                                    disabled: busy,
                                    onClick: () => setShowCustomTopic(true),
                                  },
                                  '自拟辩题'
                                )
                          )
                        ),
                        h(
                          'div',
                          { className: 'tm04-body' },
                          h(
                            'div',
                            { className: 'tm04-scrolls-trio' },
                            scrolls.map((sc, idx) => {
                              const isSel = idx === safeIdx;
                              const spriteFile = resolveSprite(sc.minister || { officeTitle: sc.officeTitle, id: sc.speaker });
                              const spriteUrl = assetUrl(spriteFile, props.resolveAssetUrl);
                              const actorNode = SpriteAura
                                ? h(SpriteAura, {
                                    src: spriteUrl,
                                    alt: `${sc.officeTitle} ${sc.speaker}`,
                                    mood: 'court',
                                    speaking: isSel,
                                    dim: !isSel,
                                    height: '100%',
                                    maxWidth: '100%',
                                  })
                                : spriteUrl
                                  ? h('img', {
                                      src: spriteUrl,
                                      alt: `${sc.officeTitle} ${sc.speaker}`,
                                      className: 'tm-stage-sprite-img ' + (isSel ? 'tm-sprite-speaking' : 'tm-sprite-dim'),
                                    })
                                  : null;

                              return h(
                                'article',
                                {
                                  key: `${sc.speaker}_${idx}`,
                                  className: 'tm04-stage-actor' + (isSel ? ' selected' : ''),
                                  onClick: () => {
                                    sound('click', props.playSfx);
                                    setSelectedScrollIdx(idx);
                                  },
                                },
                                h(
                                  'div',
                                  { className: 'tm04-actor-vtags' },
                                  h('div', { className: 'tm04-voffice' }, sc.officeTitle),
                                  h('div', { className: 'tm04-vstance' }, sc.stance)
                                ),
                                h('div', { className: 'tm04-actor-sprite-slot' }, actorNode),
                                h(
                                  'div',
                                  { className: 'tm04-actor-plaque' },
                                  h('div', { className: 'tm04-actor-name' }, sc.speaker),
                                  h('div', { className: 'tm04-scroll-summary', title: sc.text }, sc.text),
                                  h(
                                    'button',
                                    {
                                      type: 'button',
                                      className: 'tm04-adopt-btn',
                                      disabled: busy,
                                      onClick: e => {
                                        e.stopPropagation();
                                        sound('click', props.playSfx);
                                        setSelectedScrollIdx(idx);
                                      },
                                    },
                                    isSel ? '已采此议' : '采纳此议'
                                  )
                                )
                              );
                            })
                          ),

                          // Right 36%: Hanging Yellow Silk Edict Platform
                          h(
                            'aside',
                            { className: 'tm04-edict-scroll' },
                            h(
                              'div',
                              null,
                              h('div', { className: 'tm04-step-title' }, '壹 · 批答奏疏'),
                              h(
                                'div',
                                { className: 'tm04-step-box' },
                                h('div', { style: { fontWeight: 700, marginBottom: '2px' } }, chosenScroll?.ruling?.label || headingTopic),
                                h('div', { style: { fontSize: '12px', color: '#5A4326' } }, `主议：${chosenScroll?.speaker}（${chosenScroll?.stance}）`),
                                h('span', { className: 'tm04-red-stamp-tag' }, '已批红')
                              )
                            ),

                            h(
                              'div',
                              null,
                              h('div', { className: 'tm04-step-title' }, '贰 · 政令调度'),
                              h(
                                'div',
                                { className: 'tm04-dispatch-row' },
                                quickDispatches.map(d =>
                                  h(
                                    'button',
                                    {
                                      key: d.id,
                                      type: 'button',
                                      className: 'tm04-dispatch-pill' + (selectedDispatchId === d.id ? ' active' : ''),
                                      disabled: busy,
                                      onClick: () => handleQuickDispatch(d),
                                    },
                                    d.label
                                  )
                                )
                              )
                            ),

                            h(
                              'div',
                              null,
                              h('div', { className: 'tm04-step-title' }, '叁 · 御笔敕令（AI 自由手写圣旨）'),
                              h('input', {
                                type: 'text',
                                className: 'tm04-edict-input',
                                value: customEdict,
                                disabled: busy,
                                placeholder: '御笔亲拟任意圣旨（留空则依所采廷议颁诏）…',
                                'aria-label': '御笔亲拟补充圣旨',
                                onChange: e => setCustomEdict(e.target.value),
                                onKeyDown: e => {
                                  if (e.key === 'Enter') handlePromulgate();
                                },
                              }),
                              h(
                                'div',
                                { className: 'tm04-preview-line' },
                                previewNote
                                  ? `预核回执：${previewNote} · 执行度 ${estExecPct}%`
                                  : `预核回执：交 ${handler?.name || '首辅'} 奉行 · 太仓 ${formatSilverWan(treasuryReported)} · 执行度 ${estExecPct}%`
                              )
                            ),

                            h(
                              'div',
                              { className: 'tm04-seal-submit-wrap' },
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'tm04-seal-submit',
                                  disabled: busy,
                                  onClick: handlePromulgate,
                                  title: '钤盖御宝颁降圣旨',
                                },
                                h('span', null, '用宝'),
                                h('span', null, '颁诏')
                              )
                            )
                          )
                        )
                      )
    );
  };
}
