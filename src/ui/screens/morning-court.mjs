import { meetingHint } from '../../kernel/action-cost.mjs';
import { delegatedOption, edictPreviewText, orderTerms } from '../../kernel/order-terms.mjs';
import { createCourtFloor } from '../components/court-floor.mjs';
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
  deskCourtFormatSimpleMonth,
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
  retireToPalace,
 }) {
  const CourtFloor = createCourtFloor(React);
  return function CourtDebateScreen(props) {
    const { data, busy, onIntent, onNavigate, onPreviewFreeform } = props;
    const song = data.meta.scenarioId === 'song_1140';
    const jiajing = data.meta.scenarioId === 'ming_1542_jiajing';
    const hall = song ? '垂拱殿' : jiajing ? '西苑无逸殿' : '奉天殿';
    const chief = song ? '宰相' : '首辅';
    const privy = song ? '内侍省' : '司礼监';
    const topics = data?.debateTopics || [];
    const savedDebate = data.courtView.activeDebate;
    const activeDebate = savedDebate?.kind === 'formal' && savedDebate.turn === data.meta.turn &&
      savedDebate.dayNumber === data.emperorView.dayNumber ? savedDebate : null;
    const adoptedIndex = activeDebate?.adoptedIndex;
    const palace = song ? '临安行宫' : jiajing ? '西苑' : '紫禁皇城';
    const officesMap = data?.courtView?.offices || {};
    const ministersMap = data?.courtView?.ministers || {};
    const allMinisters = Object.values(ministersMap);
    const pendingMemorials = data?.courtView?.pendingMemorials || [];
    const urgentCount = pendingMemorials.filter(item => item.urgency === 'urgent').length;
    const routineCount = pendingMemorials.filter(delegatedOption).length;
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
      if (!customEdict.trim() || !onPreviewFreeform) return;
      let active = true;
      const timer = setTimeout(async () => {
        try {
          const preview = await onPreviewFreeform(customEdict.trim());
          if (active) setPreviewNote(edictPreviewText(data, preview));
        } catch {
          if (active) setPreviewNote('预核暂不可用');
        }
      }, 320);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }, [customEdict, data.meta.actionRevision]);
    const hallBgUrl =
      assetUrl(song ? 'bg_03_court_palace.jpg' : 'bg_22_forbidden_city_hall.jpg', props.resolveAssetUrl) ||
      assetUrl('bg_04_golden_hall.jpg', props.resolveAssetUrl);

    const pillarCabinet = ministersMap[officesMap.grand_secretary] || null;
    const pillarRevenue = ministersMap[officesMap.ministry_revenue] || pillarCabinet;
    const pillarWar = ministersMap[officesMap.ministry_war] || allMinisters[1] || pillarCabinet;
    const pillarEunuch = ministersMap[officesMap.ceremonial_eunuch] || null;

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
    const weeklyIds = new Set(data?.emperorView?.weeklyActions?.ids || []);
    const weeklyDone = id => weeklyIds.has(id);
    const governanceDone = weeklyDone('governance');
    const routineNote = governanceDone ? '本周已委政，下周可改' : routineCount ? '仅代批眼下的 ' + routineCount + ' 份常折' : '暂无可交办的常折';
    const standingNote = governanceDone ? '本周已办理' : '即办常折，此后每月最多两份，下周起可收回';
    function courtOrder(action, title, sfx = 'seal') {
      const plan = data.courtView.plans[action];
      return h('button', {
        type: 'button', className: 'tm04-order-btn', disabled: busy || !!plan.blocked,
        onClick: () => onIntent(createPlayerIntent('MORNING_COURT_ACTION', { action, terms: plan.effect }),
          { sfx, sealText: plan.label }),
      }, h('strong', null, title || plan.label), h('small', null, plan.blocked || plan.effect));
    }

    const treasuryReported = Number(data?.fiscalView?.treasuryReported);
    const granaryReported = Number(data?.fiscalView?.granaryReported);
    const innerTreasury = Number(data?.fiscalView?.innerTreasury || 0);
    const popularMorale =
      typeof computePopularMorale === 'function'
        ? computePopularMorale(data?.strataView?.psiEstimate)
        : 50;
    const armyMorale =
      typeof computeArmyMorale === 'function' ? computeArmyMorale(data?.militaryView) : 55;

    const govModeBadge =
      governanceMode === 'chancellor'
        ? `${chief}代政 · ${pillarCabinet?.name || '内阁首辅'}（第${Math.max(1, delegatedMonths)}月）`
        : governanceMode === 'eunuch'
          ? `${privy}代批 · ${pillarEunuch?.name || '司礼掌印'}（第${Math.max(1, delegatedMonths)}月）`
          : '天子亲政';

    // Normalize live morning court speeches from backend
    const liveMorningTurns = deskCourtNormalizeMorningLog(data).filter(turn =>
      turn.dayNumber === undefined || (turn.dayNumber === data.emperorView.dayNumber && turn.turn === data.meta.turn));
    const lastTurn = liveMorningTurns.length > 0 ? liveMorningTurns[liveMorningTurns.length - 1] : null;
    const lastResp =
      lastTurn && lastTurn.responses.length > 0 ? lastTurn.responses[lastTurn.responses.length - 1] : null;
    const lastSpeakerName = lastResp?.speaker || '';
    const lastSpeakerOffice = lastResp?.officeTitle || '';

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

    async function handleSpeakInCourt(overrideText = null, mode = courtMode) {
      const clean = String(overrideText ?? throneSpeech).trim();
      if (!clean || busy) return;
      if (mode === 'decree') {
        setCustomEdict(clean);
        setCourtTab('debate');
        return;
      }
      const ok = await onIntent(createPlayerIntent('SPEAK_IN_MORNING_COURT', { text: clean, mode }), {
        sfx: 'bell',
        sealText: '',
      });
      if (ok !== false && overrideText === null) setThroneSpeech('');
    }

    const returnToPalaceHub = () => retireToPalace(props);

    const fallbackScrolls = [
      {
        speaker: pillarCabinet?.name || chief,
        minister: pillarCabinet,
        officeTitle: pillarCabinet?.officeTitle || '内阁首辅',
        stance: '宽农缓征',
        text: data.fiscalView.budgetInputs?.collection?.problem || '缓征灾田，给流民留一条归乡的路。',
        ruling: {
          id: 'default_r0',
          label: '轻徭宽农 · 田赋降五档',
          ops: [{ type: 'ADJUST_FISCAL_LEVER', lever: 'landTaxRate', value: Math.max(10, data.fiscalView.levers.landTaxRate - 5) }],
        },
      },
      {
        speaker: pillarWar?.name || '兵部',
        minister: pillarWar,
        officeTitle: pillarWar?.officeTitle || '兵部尚书',
        stance: '接济军粮',
        text: '前线尚有粮 ' + data.militaryView.garrisons.liaodong.supplyDays + ' 日，请早定接济之策。',
        ruling: {
          id: 'default_r1',
          label: '星夜拨粮驰援' + data.militaryView.garrisons.liaodong.name,
          ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: 'liaodong' }],
        },
      },
      {
        speaker: pillarEunuch?.name || privy,
        minister: pillarEunuch,
        officeTitle: pillarEunuch?.officeTitle || '司礼掌印',
        stance: '内库挪补',
        text: '暂发内帑，先清各镇旧欠，余银解入国库。',
        ruling: {
          id: 'default_r2',
          label: '发内帑，先清旧欠',
          ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, Math.max(50000, innerTreasury)) }],
        },
      },
    ];

    const scrolls =
      activeDebate && Array.isArray(activeDebate.speeches) && activeDebate.speeches.length > 0
        ? activeDebate.speeches.slice(0, 3).map((sp, idx) => {
            const matchedMin =
              ministersMap[sp.speakerId] || allMinisters.find(m => m.name === sp.speaker);
            return {
              speaker: sp.speaker,
              minister: matchedMin,
              officeTitle: sp.officeTitle || matchedMin?.officeTitle || '朝堂重臣',
              stance: sp.stance || '廷议奏对',
              text: sp.text,
              ruling: activeDebate.rulings?.[idx],
            };
          })
        : fallbackScrolls;

    const safeIdx = Math.min(Math.max(0, Number(adoptedIndex ?? selectedScrollIdx) || 0), Math.max(0, scrolls.length - 1));
    const chosenScroll = scrolls[safeIdx] || scrolls[0];
    const chosenTerms = orderTerms(data, chosenScroll.ruling?.ops);
    const chosenBlocked = adoptedIndex != null ? '已颁诏' : !chosenScroll.ruling?.ops?.length ? '仅供参议' : chosenTerms.blocked;
    const seaOpen = data?.diplomacyView?.seaBanPolicy === 'licensed_trade';

    const seaTitle = weeklyDone('sea:policy') ? (seaOpen ? '已准通商' : '已收紧海口') :
      seaOpen ? '收紧海口' : '给引通商';
    const quickDispatches = [
      {
        id: 'inner_silver',
        label: '发内帑济边',
        ops: [{ type: 'TRANSFER_INNER_TREASURY', amount: Math.min(200000, Math.max(50000, innerTreasury || 0)) }],
      },
      {
        id: 'sea_policy',
        label: seaTitle,
        ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
      },
      {
        id: 'resettle',
        label: '招抚流民',
        ops: [{ type: 'RESETTLE_VAGRANTS' }],
      },
    ].map(item => ({ ...item, ...orderTerms(data, item.ops) }));

    const handler = chosenScroll?.minister || pillarCabinet;
    const conveneDebate = async topicPrompt => {
      if (busy || !String(topicPrompt || '').trim()) return;
      await onIntent(createPlayerIntent('CONVENE_COURT_DEBATE', { topic: String(topicPrompt).trim() }), {
        sfx: 'bell',
      });
      setSelectedScrollIdx(0);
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

      if (chosenBlocked) return;
      const proposal = activeDebate
        ? { debateId: activeDebate.id, rulingIndex: safeIdx }
        : { ops: [...chosenScroll.ruling.ops, { type: 'QUEUE_EDICT', title: chosenScroll.ruling.label, handlerId: handler?.id }],
            courtProposal: chosenScroll.ruling.label };
      await onIntent(createPlayerIntent('EXECUTE_OPS', proposal), { sfx: 'seal', sealText: '用宝颁诏' });
    };

    const handleQuickDispatch = async d => {
      setSelectedDispatchId(d.id);
      if (busy || d.blocked) return;
      await onIntent(createPlayerIntent('EXECUTE_OPS', { ops: d.ops, courtProposal: d.label }), { sfx: 'seal', sealText: d.label });
    };

    const headingTopic = activeDebate?.topic ? activeDebate.topic.slice(0, 16) : '常备三策 · 选议题召集廷议';
    const formatTopicShort = rawTitle => {
      const clean = String(rawTitle || '')
        .split(/[：:]/)[0]
        .replace(/海禁开[圈阖]/g, '海禁开关')
        .trim();
      return clean || '廷议要政';
    };

    function visitOffice(screen, memorialId) {
      onNavigate?.(screen, { returnCourt: { courtTab }, memorialId });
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
      { className: 'tm04-root tm-scene-stage', 'aria-label': hall + '早朝 · 临轩听政' },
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
          h('div', { className: 'tm04-imperial-seal-mini', 'aria-hidden': 'true' }, h('span', null, song ? '御前' : '奉天')),
          h(
            'div',
            { className: 'tm04-ritual-title-col' },
            h(
              'div',
              { className: 'tm04-ritual-title-row' },
              h('div', { className: 'tm04-title' }, hall + '早朝'),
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
                'data-teach': tab.id === 'throne' ? 'throne' : undefined,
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
              { className: 'tm04-audience-scroll', 'aria-label': hall + '御前奏对与百官劝谏' },
              h(
                'div',
                { className: 'tm04-scroll-subbar' },
                h(
                  'div',
                  { className: 'tm04-scroll-subbar-left' },
                  h('strong', null, hall + ' · ' + (lastTurn ? '御前奏对' : '今日三议'))
                ),
                h(
                  'div',
                  { className: 'tm04-scroll-subbar-right' },
                  data.chapter?.due && h('button', {
                    type: 'button', className: 'tm04-mini-gold-btn alert', disabled: busy,
                    title: data.chapter.topic, onClick: props.onOpenCouncil,
                  }, '御前急奏 · ' + data.chapter.title),
                  pendingMemorials.length > 0
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm04-mini-gold-btn' + (urgentCount ? ' alert' : ''),
                          onClick: () => {
                            sound('scroll', props.playSfx);
                            setCourtTab('memorials');
                          },
                        },
                        '待批 ' + pendingMemorials.length + ' 折' + (urgentCount ? ' · 急奏 ' + urgentCount : '') + ' ›'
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
                    '廷议与拟旨'
                  )
                )
              ),

              h(CourtFloor, { data, turns: liveMorningTurns, busy, ask: handleSpeakInCourt, onIntent, onNavigate }),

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
                h('div', { className: 'tm04-prompt-chips', 'aria-label': '早朝发言方式' },
                  [['consult', '问一位'], ['council', '听两臣辩议'], ['decree', '亲拟旨意']].map(([id, label]) =>
                    h('button', { key: id, type: 'button', className: 'tm04-prompt-chip' + (courtMode === id ? ' selected' : ''),
                      'aria-pressed': courtMode === id, disabled: busy, onClick: () => setCourtMode(id) }, label)),
                  h('span', null, courtMode === 'decree' ? '下一步核对旨意，再用印。' : meetingHint({ kind: 'SPEAK_IN_MORNING_COURT', payload: { mode: courtMode } }, data.emperorView) + ' · 核准另计')),
                h(
                  'div',
                  { className: 'tm04-compose-row' },
                  h('input', {
                    type: 'text',
                    className: 'tm04-throne-input',
                    value: throneSpeech,
                    disabled: busy,
                    maxLength: 260,
                    placeholder: courtMode === 'council' ? '点名两位大臣，或由六部推举。两人先后奏对，仅问策…' : courtMode === 'consult' ? '向百官问策，听取利弊，暂不执行…' : '先写旨意，下一步核对…',
                    'aria-label': hall + '御前宣谕输入框',
                    onChange: e => setThroneSpeech(e.target.value),
                  }),
                  h(
                    'button',
                    {
                      type: 'submit',
                      className: 'tm04-proclaim-btn',
                      disabled: busy || !throneSpeech.trim(),
                    },
                    busy ? '百官奏对中…' : courtMode === 'council' ? '传两臣' : courtMode === 'consult' ? '听取奏对' : '核对旨意'
                  )
                )
              )
            )
          )
        : courtTab === 'memorials'
            ? h('div', { className: 'tm04-panel-wrap' },
                h('div', { className: 'tm04-lacquer-card', style: { maxWidth: '780px', margin: '6px auto' } },
                  h('div', { className: 'tm04-lacquer-card-head' },
                    h('h3', { className: 'tm04-lacquer-card-title' }, pendingMemorials.length
                      ? '待批 ' + pendingMemorials.length + ' 折' : '奏折已尽数批结'),
                    h('span', { className: 'tm04-lacquer-meta' }, '阅折后可召问，批红后生效')),
                  pendingMemorials.map(m => h('button', {
                    key: m.id, type: 'button', className: 'tm04-order-btn', disabled: busy,
                    onClick: () => visitOffice(V4_SCREENS.MEMORIAL_DESK, m.id),
                  },
                    h('strong', null, (m.urgency === 'urgent' ? '急奏　' : '') + m.title + ' ›'),
                    h('small', null, (m.authorName || '廷臣') + ' · ' + String(m.excerpt || '').slice(0, 48)))),
                  !pendingMemorials.length && h('button', { type: 'button', className: 'tm04-order-btn',
                    onClick: () => visitOffice(V4_SCREENS.MEMORIAL_DESK) }, '去御案亲拟圣旨')))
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
                        courtOrder('tax_relief', '当廷减税赈荒安民'),
                        courtOrder('inner_fund', '发皇帝内帑补贴太仓'),
                        h('button', {
                          type: 'button', className: 'tm04-order-btn', disabled: busy || !!quickDispatches[1].blocked,
                          onClick: () => handleQuickDispatch(quickDispatches[1]),
                        }, h('strong', null, seaTitle), h('small', null, quickDispatches[1].blocked ||
                          (seaOpen ? '暂停海贸税收，商货转走内销' : '准商船持照出海，按月征收海贸税'))),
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
                          h('small', null, '调度收支、查账，推行或自拟国策')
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
                        courtOrder('military_aid', '当廷拨银犒赏三军', 'drum'),
                        courtOrder('grain_liaodong', '星夜调粮驰援' + data.militaryView.garrisons.liaodong.name, 'drum'),
                        h('button', {
                          type: 'button', className: 'tm04-order-btn',
                          disabled: busy || weeklyDone('canal:dredge') || data.militaryView.canalIntegrity >= 0.99,
                          onClick: () => handleQuickDispatch({ label: '疏浚漕河', ops: [{ type: 'DREDGE_GRAND_CANAL' }] }),
                        }, h('strong', null, song ? '疏浚江淮漕道' : '疏浚京杭漕运'),
                        h('small', null, weeklyDone('canal:dredge') ? '本周已办理' : data.militaryView.canalIntegrity >= 0.99
                          ? '漕道畅通' : '改善漕运，增加抵镇军粮')),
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
                          h('h3', { className: 'tm04-lacquer-card-title' }, song ? '⚖️ 吏部与皇城司 · 磨勘肃贪' : '⚖️ 吏部与厂卫 · 考成肃贪'),
                          h('span', { className: 'tm04-lacquer-meta' }, `在朝 ${allMinisters.length} 位重臣`)
                        ),
                        courtOrder('crackdown', '当廷追缴亏空'),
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
                        courtOrder('audit', song ? '遣皇城司清核暗账' : '遣锦衣卫全朝清核暗账', 'whisper'),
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
                          h('strong', null, '查百官履历 · 任免与召见 →'),
                          h('small', null, '查看政绩、调换官职或召入暖阁')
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
                                h('div', { style: { fontSize: '12.5px', color: '#E8D5B4', marginTop: '3px' } }, governanceDone ? '本周已委政，下周可收回亲政。' : '收回亲政后，由你亲批各部常折。')
                              ),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  className: 'tm04-proclaim-btn',
                                disabled: busy || governanceDone,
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
                              h('h3', { className: 'tm04-lacquer-card-title' }, '📜 委政' + chief),
                              h('span', { className: 'tm04-lacquer-meta' }, pillarCabinet?.name || '内阁首辅')
                            ),
                            h(
                              'div',
                              { style: { fontSize: '13px', lineHeight: 1.65, color: '#E7DAC0' } },
                              `由${chief}「${pillarCabinet?.name || '待补'}」代办常政，减轻劳心。久任会让其党羽坐大。御前急奏仍需你亲批。`
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn primary',
                                disabled: busy || governanceDone || !routineCount || !pillarCabinet,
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
                              h('strong', null, chief + '代批一次'),
                              h('small', null, routineNote)
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn',
                                disabled: busy || governanceDone || !pillarCabinet || governanceMode === 'chancellor',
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
                              h('strong', null, '长期委政' + chief),
                              h('small', null, standingNote)
                            )
                          ),

                          // Playstyle 2: 司礼监代批
                          h(
                            'article',
                            { className: 'tm04-lacquer-card' },
                            h(
                              'div',
                              { className: 'tm04-lacquer-card-head' },
                              h('h3', { className: 'tm04-lacquer-card-title' }, '🏮 ' + privy + '代批'),
                              h('span', { className: 'tm04-lacquer-meta' }, pillarEunuch?.name || '司礼掌印')
                            ),
                            h(
                              'div',
                              { style: { fontSize: '13px', lineHeight: 1.65, color: '#E7DAC0' } },
                              `让${privy}「${pillarEunuch?.name || '待补'}」代阅常折，减轻劳心。内廷权势随之增长，拨银须亲批。`
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn primary',
                                disabled: busy || governanceDone || !routineCount || !pillarEunuch,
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
                              h('strong', null, privy + '代批一次'),
                              h('small', null, routineNote)
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn',
                                disabled: busy || governanceDone || !pillarEunuch || governanceMode === 'eunuch',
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
                              h('strong', null, '长期交' + privy + '代批'),
                              h('small', null, standingNote)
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
                              '一旦退朝，本周就不能再上朝。可回' + palace + '续批奏折，召见臣妃或出宫巡游。'
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm04-order-btn primary',
                                disabled: busy,
                                onClick: returnToPalaceHub,
                              },
                              h('strong', null, `🏛 礼毕退朝 · 返回${palace}主殿`),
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
                              h('small', null, '翻牌、问安或夜话，听听各宫的心事')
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
                              h('small', null, '微服逛市、围猎或寻访奇才')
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
                                    adoptedIndex != null ? (isSel ? '已颁诏' : '未采纳') : !sc.ruling ? '仅供参议' : isSel ? '已选 · 待用印' : '选择此议'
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
                              h('div', { className: 'tm04-step-title' }, '壹 · 选一策，核对用度'),
                              h(
                                'div',
                                { className: 'tm04-step-box' },
                                h('div', { style: { fontWeight: 700, marginBottom: '2px' } }, chosenScroll?.ruling?.label || headingTopic),
                                h('div', { style: { fontSize: '12px', color: '#5A4326' } }, chosenTerms.effect || '此项仅供参议，可另拟手旨。'),
                                h('span', { className: 'tm04-red-stamp-tag' }, chosenBlocked || '待用印')
                              )
                            ),

                            h(
                              'div',
                              null,
                              h('div', { className: 'tm04-step-title' }, '另办政令 · 单独用印'),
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
                                      disabled: busy || !!d.blocked,
                                      onClick: () => handleQuickDispatch(d),
                                    },
                                    d.blocked ? d.label + ' · ' + d.blocked : d.label
                                  )
                                )
                              )
                            ),

                            h(
                              'div',
                              null,
                              h('div', { className: 'tm04-step-title' }, '自拟手旨 · 填写后只办手旨'),
                              h('input', {
                                type: 'text',
                                className: 'tm04-edict-input', maxLength: 320,
                                value: customEdict,
                                disabled: busy,
                                placeholder: '如「减税」。留空则核对所选方案',
                                'aria-label': '另拟手旨',
                                onChange: e => setCustomEdict(e.target.value),
                                onKeyDown: e => {
                                  if (e.key === 'Enter') handlePromulgate();
                                },
                              }),
                              h(
                                'div',
                                { className: 'tm04-preview-line' },
                                previewNote
                                  ? `预核回执：${previewNote}`
                                  : customEdict.trim() ? '只核对手旨，确认后生效' : chosenBlocked || '用印后交' + (handler?.name || chief) + '奉行'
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
                                  disabled: busy || (!customEdict.trim() && !!chosenBlocked),
                                  onClick: handlePromulgate,
                                  title: customEdict.trim() ? '核对手旨的实际影响' : '核对所选方案',
                                },
                                h('span', null, '核对'),
                                h('span', null, customEdict.trim() ? '手旨' : '用印')
                              )
                            )
                          )
                        )
                      )
    );
  };
}
