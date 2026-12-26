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
  EMPEROR_LIFE_DAY_PHASES,
  EMPEROR_LIFE_FOLK_SUMMONS,
  EMPEROR_LIFE_QUICK_EDICT_HINTS,
  emperorLifeFormatSimpleMonth,
  emperorLifeFormatTopDate,
  emperorLifeNormalizeView,
 } from './emperor-life-theater-data.mjs';
import { createEmperorPanel } from './emperor-panel.mjs';
import { palaceDestinations } from './palace-destinations.mjs';

export function createAfterCourtPalaceScreen({
  EMPEROR_LIFE_THEATER_CSS,
  React,
  resolveAssetUrl,
  h,
  resolveArt,
  resolveSpriteArt,
  resolvePersonPortrait,
  fireSfx,
  fireSeal,
  emitIntent,
  goToScreen,
  getAiTheaterScreenId,
  getMapScreenId,
  renderFrameCorners,
  renderLanternEmbers,
  FullBleedBackdrop,
 }) {
  const EmperorPanel = createEmperorPanel({ React, h, resolveSpriteArt, resolveArt, fireSfx, goToScreen, renderFrameCorners });
  return function AfterCourtPalaceScreen(props) {
    const { data, busy = false } = props;
    const ev = emperorLifeNormalizeView(data);
    const cal = data?.calendar || {};
    const dynastyName = String(cal.dynastyName || data?.dynastyName || '大明');
    const dynastySealText = dynastyName.slice(0, 2);
    const topDateLabel = emperorLifeFormatTopDate(cal, ev.weekOfMonth, ev.periodLabel);

    const ministers = Object.values(data?.courtView?.ministers || {});
    const activeMinisters = ministers.filter(m => m.officeId);
    const ministerList = activeMinisters.length > 0 ? activeMinisters : ministers;
    const consorts = Object.values(data?.haremView?.consorts || {});

    const defaultMinister =
      ministerList.find(m => m.id === 'm_yuan_chonghuan') ||
      ministerList.find(m => m.id === 'm_han_kuang') ||
      ministerList[0] ||
      null;
    const defaultConsort =
      consorts.find(c => c.rankId === 'empress') || consorts[0] || null;

    const [hubTab, setHubTab] = React.useState('governance'); // 'governance' | 'inner' | 'roam'
    const [selectedMinisterId, setSelectedMinisterId] = React.useState(defaultMinister?.id || '');
    const [selectedConsortId, setSelectedConsortId] = React.useState(defaultConsort?.id || '');
    const [pickerState, setPickerState] = React.useState(null); // { kind: 'minister'|'consort', venueId: string } | null
    const [summonOpen, setSummonOpen] = React.useState(false);
    const [summonTab, setSummonTab] = React.useState('minister'); // 'minister' | 'consort' | 'folk'
    const [summonTopic, setSummonTopic] = React.useState('');
    const [edictModalOpen, setEdictModalOpen] = React.useState(false);
    const [edictDraft, setEdictDraft] = React.useState('');
    const [edictPreview, setEdictPreview] = React.useState(null);
    const [sysMenuOpen, setSysMenuOpen] = React.useState(false);
    const [dreamModalOpen, setDreamModalOpen] = React.useState(false);
    const [localNotice, setLocalNotice] = React.useState('');

    React.useEffect(() => {
      if (!selectedMinisterId && defaultMinister?.id) setSelectedMinisterId(defaultMinister.id);
    }, [defaultMinister?.id, selectedMinisterId]);

    React.useEffect(() => {
      if (!selectedConsortId && defaultConsort?.id) setSelectedConsortId(defaultConsort.id);
    }, [defaultConsort?.id, selectedConsortId]);

    const chosenMinister =
      ministerList.find(m => m.id === selectedMinisterId) || defaultMinister || null;
    const chosenConsort =
      consorts.find(c => c.id === selectedConsortId) || defaultConsort || null;

    // Live Empire Stats
    const fis = data?.fiscalView || {};
    const treasuryReported = Number(fis.treasuryReported);
    const granaryReported = Number(fis.granaryReported);
    const popularMorale =
      typeof computePopularMorale === 'function'
        ? computePopularMorale(data?.strataView?.psiEstimate)
        : 50;
    const armyMorale =
      typeof computeArmyMorale === 'function' ? computeArmyMorale(data?.militaryView) : 55;
    const imperialAura = Math.round((Number(ev.prestige || 50) + Number(ev.dread || 50)) / 2);

    const pendingMemCount = Array.isArray(data?.courtView?.pendingMemorials)
      ? data.courtView.pendingMemorials.length
      : 0;
    const garrisonArr = Object.values(data?.militaryView?.garrisons || {});
    const crisisCount = garrisonArr.filter(
      g =>
        Number(g?.arrearsMonths || 0) >= 3 ||
        Number(g?.supplyDays ?? 45) < 20 ||
        Number(g?.morale ?? 60) < 40
    ).length;
    const pregnantConsort = consorts.find(c => Number(c?.pregnancyMonths || 0) > 0) || null;
    const jealousConsort =
      consorts
        .filter(c => Number(c?.jealousy || 0) >= 60 && !c?.confined)
        .sort((a, b) => Number(b.jealousy || 0) - Number(a.jealousy || 0))[0] || null;
    const agentsTotal = Number(data?.espionageView?.agentsTotal ?? 0);
    const vassalCount = Number(data?.diplomacyView?.empireSphereStats?.vassalCount ?? 0);
    const encounterRemaining =
      typeof data?.encounterQuota?.remaining === 'number' ? data.encounterQuota.remaining : null;
    const hasUnfinishedScene = Boolean(ev.activeScene && !ev.activeScene.concluded);
    const doneSet = new Set(ev.doneVenueIds || []);

    // Handlers
    async function handleAdvanceShichen() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('lantern', props);
      await emitIntent(createPlayerIntent('ADVANCE_SHICHEN', {}), props);
    }

    function handleOpenWorldMap(mapMode = 'china') {
      if (busy) return;
      fireSfx('scroll', props);
      setSysMenuOpen(false);
      goToScreen(getMapScreenId(), props, { mapMode });
    }

    async function handleTriggerEncounter() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('whisper', props);
      if (typeof props.onTriggerEncounter === 'function') {
        props.onTriggerEncounter();
        return;
      }
      await emitIntent(createPlayerIntent('TRIGGER_RANDOM_ENCOUNTER', {}), props);
    }

    async function handleSkipCourtToHarem() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('lantern', props);
      fireSeal('罢朝入宫', props);
      const res = await emitIntent(
        createPlayerIntent('SKIP_COURT_INDULGE', {
          destination: 'harem',
          partnerId: chosenConsort?.id || undefined,
          partnerName: chosenConsort?.name || undefined,
          openScene: true,
        }),
        props
      );
      if (res !== false) {
        goToScreen(getAiTheaterScreenId(), props, { venueId: 'harem_night' });
        return;
      }

    }

    async function handleStartVenue(venue, overrideTarget = null) {
      if (busy || !venue) return;
      setLocalNotice('');
      const cost = Number(venue.energyCost ?? 1);
      if (ev.energy < cost && cost > 0) {
        setLocalNotice('本周精力已略显不足，您仍可随心移驾，或点击右下角「安寝 · 推进一周」恢复精力。');
      }

      const payload = { venueId: venue.id };
      if (overrideTarget) {
        payload.partnerKind = overrideTarget.kind;
        payload.partnerId = overrideTarget.id;
        payload.partnerName = overrideTarget.name;
        if (overrideTarget.topic) payload.customTopic = overrideTarget.topic;
      } else if (venue.pickerKind === 'minister' && chosenMinister) {
        payload.partnerKind = 'minister';
        payload.partnerId = chosenMinister.id;
        payload.partnerName = chosenMinister.name;
      } else if (venue.pickerKind === 'consort' && chosenConsort) {
        payload.partnerKind = 'consort';
        payload.partnerId = chosenConsort.id;
        payload.partnerName = chosenConsort.name;
      }

      fireSfx(venue.sfx || 'lantern', props);
      const res = await emitIntent(createPlayerIntent('START_AFTER_COURT_SCENE', payload), props);
      if (res !== false) {
        setSummonOpen(false);
        setPickerState(null);
        goToScreen(getAiTheaterScreenId(), props, { venueId: venue.id });
      }
    }

    async function handleSleepAndDream() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('bell', props);
      fireSeal('安寝入梦', props);
      await emitIntent(createPlayerIntent('SLEEP_END_DAY', {}), props);
    }

    async function handleEndMonth() {
      if (busy) return;
      setLocalNotice('');
      fireSfx('bell', props);
      if (typeof props.onEndMonth === 'function') {
        props.onEndMonth();
        return;
      }
      await emitIntent(createPlayerIntent('END_MONTH', {}), props);
    }

    async function handleSubmitFreeformEdict(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const trimmed = edictDraft.trim();
      if (!trimmed || busy) return;
      fireSfx('seal', props);
      fireSeal('御笔颁旨', props);
      const res = await emitIntent(createPlayerIntent('FREEFORM_EDICT', { text: trimmed }), props);
      if (res !== false) {
        setEdictDraft('');
        setEdictPreview(null);
        setEdictModalOpen(false);
      }
    }

    async function handlePreviewEdict() {
      const trimmed = edictDraft.trim();
      if (!trimmed || typeof props.onPreviewFreeform !== 'function') return;
      try {
        const res = await props.onPreviewFreeform(trimmed);
        setEdictPreview(res || null);
      } catch {
        setEdictPreview(null);
      }
    }

    const { governanceHalls, todoItems } = palaceDestinations({
      props, pendingMemCount, treasuryReported, crisisCount, armyMorale, pregnantConsort, jealousConsort,
      consorts, ministerList, agentsTotal, vassalCount, dynastyName, popularMorale, fireSfx, goToScreen, handleOpenWorldMap,
    });
    const innerVenues = ev.venues.filter(v => v.hubGroup !== 'roam');
    const roamVenues = ev.venues.filter(v => v.hubGroup === 'roam');

    const isOsFullscreen = Boolean(props.osFullscreen || props.isOsFullscreen);
    const isImmersed = Boolean(props.isImmersed);

    function renderVenueCard(venue) {
      const isVisited = Boolean(venue.visitedThisMonth || doneSet.has(venue.id));
      const isMinisterVenue = venue.pickerKind === 'minister';
      const isConsortVenue = venue.pickerKind === 'consort';
      const pickedPartner = isMinisterVenue ? chosenMinister : isConsortVenue ? chosenConsort : null;
      const costVal = Number(venue.energyCost ?? 1);
      const venueArtUrl = resolveArt(venue.backdropKey || 'bg_11_after_court_palace.jpg', props.resolveAssetUrl);

      return h(
        'div',
        {
          key: venue.id,
          role: 'button',
          tabIndex: busy ? -1 : 0,
          className: 'tm11-venue-card',
          title: `${venue.title}：${venue.effectPreview}`,
          'aria-label': `${venue.title}，${costVal === 0 ? '免精力' : `精力减${costVal}`}`,
          onClick: () => handleStartVenue(venue),
          onKeyDown: e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleStartVenue(venue);
            }
          },
        },
        venueArtUrl
          ? h('img', {
              className: 'tm11-card-art-bg',
              src: venueArtUrl,
              alt: '',
              'aria-hidden': 'true',
            })
          : null,
        h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
        h(
          'div',
          { className: 'tm11-card-layer tm11-card-top' },
          h('span', { className: 'tm11-card-seal' }, venue.sealGlyph || String(venue.title).slice(0, 1)),
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', justifyContent: 'flex-end' } },
            costVal === 0
              ? h('span', { className: 'tm11-card-badge jade' }, '免精力')
              : h('span', { className: 'tm11-card-badge' }, `精力 -${costVal}`),
            isVisited ? h('span', { className: 'tm11-card-badge jade' }, '已游') : null
          )
        ),
        h(
          'div',
          { className: 'tm11-card-layer', style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
          h(
            'div',
            null,
            h('div', { className: 'tm11-card-title' }, venue.title),
            h('div', { className: 'tm11-venue-effect' }, venue.effectPreview || venue.subtitle || '')
          ),
          isMinisterVenue || isConsortVenue
            ? h(
                'div',
                {
                  className: 'tm11-green-slip-bar',
                  onClick: e => e.stopPropagation(),
                },
                h(
                  'span',
                  { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  pickedPartner ? `陪侍：${pickedPartner.name}` : isMinisterVenue ? '择臣赐酒' : '翻牌宣召'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-green-slip-change',
                    disabled: busy,
                    onClick: e => {
                      e.stopPropagation();
                      fireSfx('scroll', props);
                      setPickerState({ kind: isMinisterVenue ? 'minister' : 'consort', venueId: venue.id });
                    },
                  },
                  '换人'
                )
              )
            : null
        )
      );
    }

    return h(
      'section',
      {
        className: 'tm11-root',
        'aria-label': `${dynastyName}紫禁皇城主界面`,
        onClick: () => {
          if (sysMenuOpen) setSysMenuOpen(false);
        },
      },
      h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),

      // Full-bleed Song-Ming Imperial Palace Backdrop
      h(FullBleedBackdrop, {
        primaryFile: ev.phaseMeta.backdropFile || ev.dayPhaseBackdropKey,
        fallbackFile: ev.phaseMeta.fallbackBackdropFile,
        className: `tm11-bg-img ${ev.phaseMeta.toneClass}`,
        propResolver: props.resolveAssetUrl,
      }),
      h('div', { className: 'tm11-bg-vignette', 'aria-hidden': 'true' }),
      renderLanternEmbers(ev.dayPhase === 'palace_night' ? 18 : 12),

      // ==================== ZONE 1: CRISP TOP IMPERIAL BAR ====================
      h(
        'header',
        { className: 'tm11-topbar' },
        // Left: Dynasty Seal + Current Time Pill (with 5 golden dots + subtle advance button)
        h(
          'div',
          { className: 'tm11-topbar-left' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-dynasty-seal',
              title: typeof props.onOpenSetup === 'function' ? '点击新开或切换朝代' : dynastyName,
              onClick: () => {
                if (typeof props.onOpenSetup === 'function') {
                  fireSfx('scroll', props);
                  props.onOpenSetup();
                }
              },
            },
            dynastySealText
          ),
          h(
            'div',
            { className: 'tm11-time-pill', title: '每周四重节奏，安寝推进一周，满四周自动进入下月结报' },
            h(
              'span',
              null,
              `${cal.eraName || '崇祯'}${typeof formatEraYearLabel === 'function' ? formatEraYearLabel(cal.eraYear || 1) : `${cal.eraYear || 1}年`} ${emperorLifeFormatSimpleMonth(cal.month || 11)} · 第${ev.weekOfMonth}周 · `,
              h('span', { className: 'tm11-time-period' }, ev.periodLabel)
            ),
            h(
              'span',
              { className: 'tm11-phase-dots', 'aria-label': `当前时段：${topDateLabel}` },
              EMPEROR_LIFE_DAY_PHASES.map((ph, idx) =>
                h('span', {
                  key: ph.id,
                  className:
                    'tm11-phase-dot' +
                    (idx <= ev.phaseIndex ? ' lit' : '') +
                    (idx === ev.phaseIndex ? ' current' : ''),
                  title: ph.periodLabel,
                })
              )
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm11-phase-next-btn',
                disabled: busy,
                title: '推进至下一时段',
                'aria-label': '推进至下一时段',
                onClick: handleAdvanceShichen,
              },
              '▸'
            )
          )
        ),

        // Center: Live Empire Stat Pills
        h(
          'div',
          { className: 'tm11-stat-pills', role: 'group', 'aria-label': '实时国势简报' },
          h(
            'button',
            {
              type: 'button',
              className:
                'tm11-stat-pill' +
                (Number.isFinite(treasuryReported) && treasuryReported < 600000 ? ' alert' : ''),
              title: '点击前往户部查看钱粮与变法',
              onClick: () => {
                fireSfx('abacus', props);
                goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '国库'),
            h('span', { className: 'tm11-stat-pill-v' }, formatSilverWan(treasuryReported))
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill',
              title: '点击前往户部查看太仓存粮',
              onClick: () => {
                fireSfx('abacus', props);
                goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '存粮'),
            h('span', { className: 'tm11-stat-pill-v' }, formatGrainWan(granaryReported))
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill' + (popularMorale < 45 ? ' alert' : ''),
              title: '点击前往史馆查看民心与六民现状',
              onClick: () => {
                fireSfx('scroll', props);
                goToScreen(V4_SCREENS.VERITABLE_RECORD || '10_veritable_record_armillary', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '民心'),
            h('span', { className: 'tm11-stat-pill-v' }, popularMorale)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill' + (armyMorale < 45 || crisisCount > 0 ? ' alert' : ''),
              title: '点击前往兵部查看天下战事与军镇',
              onClick: () => {
                fireSfx('drum', props);
                goToScreen(V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', props);
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '军心'),
            h('span', { className: 'tm11-stat-pill-v' }, armyMorale)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill',
              title: '点击查看帝王威望与各项修为',
              onClick: () => {
                fireSfx('click', props);
                setLeftTab('talents');
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '皇威'),
            h('span', { className: 'tm11-stat-pill-v' }, imperialAura)
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-stat-pill' + (ev.energy <= 1 ? ' warn' : ''),
              title: '本周行动精力，安寝推进一周即可回满',
              onClick: () => {
                fireSfx('click', props);
                setLeftTab('todo');
              },
            },
            h('span', { className: 'tm11-stat-pill-k' }, '精力'),
            h('span', { className: 'tm11-stat-pill-v' }, `${ev.energy}/${ev.maxEnergy}`)
          )
        ),

        // Right: Plain-Chinese System Controls
        h(
          'div',
          {
            className: 'tm11-topbar-right',
            onClick: e => e.stopPropagation(),
          },
          typeof props.onOpenAiDispatch === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn',
                  disabled: busy,
                  onClick: () => props.onOpenAiDispatch(),
                  title: '对话文风与篇幅',
                },
                'AI设置'
              )
            : null,
          typeof props.onToggleAudio === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn',
                  onClick: () => props.onToggleAudio(),
                  title: props.audioMuted ? '开启背景古乐与音效' : '静音',
                },
                props.audioMuted ? '静音' : '♫ 音乐'
              )
            : null,
          typeof props.onToggleOsFullscreen === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn',
                  onClick: () => props.onToggleOsFullscreen(),
                  title: isOsFullscreen ? '退出浏览器全屏' : '进入浏览器全屏',
                },
                isOsFullscreen ? '退出全屏' : '⛶ 全屏'
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-sys-btn' + (sysMenuOpen ? ' active' : ''),
              onClick: () => {
                fireSfx('click', props);
                setSysMenuOpen(v => !v);
              },
            },
            '系统 ▾'
          ),
          typeof props.onToggleImmersed === 'function'
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-sys-btn accent',
                  onClick: () => props.onToggleImmersed(),
                  title: isImmersed ? '退出铺满模式、显示宿主酒馆顶栏' : '隐藏宿主顶栏并铺满全屏',
                },
                isImmersed ? '返回酒馆' : '铺满全屏'
              )
            : null,

          sysMenuOpen
            ? h(
                'div',
                { className: 'tm11-sys-popover', role: 'menu' },
                typeof props.GameControls === 'function'
                  ? h('div', { className: 'tm11-sys-gamecontrols' }, h(props.GameControls))
                  : null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-sys-menu-item',
                    onClick: () => handleOpenWorldMap('china'),
                  },
                  '🗺 山河九州大地图'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm11-sys-menu-item',
                    onClick: () => handleOpenWorldMap('world'),
                  },
                  '🌏 坤舆万国世界图'
                ),
                typeof props.onOpenSetup === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-sys-menu-item',
                        onClick: () => {
                          setSysMenuOpen(false);
                          props.onOpenSetup();
                        },
                      },
                      '🏛 新开 / 切换朝代'
                    )
                  : null,
                typeof props.onToggleImmersed === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-sys-menu-item',
                        onClick: () => {
                          setSysMenuOpen(false);
                          props.onToggleImmersed();
                        },
                      },
                      isImmersed ? '↩ 显示酒馆顶栏' : '⛶ 切换铺满窗口'
                    )
                  : null
              )
            : null
        )
      ),

      // ==================== ZONE 2: MAIN TWO-COLUMN PALACE STAGE ====================
      h(
        'div',
        { className: 'tm11-stage-grid' },

        h(EmperorPanel, {
          props, ev, todoItems, treasuryReported, consorts, encounterRemaining,
          setDreamModalOpen, setHubTab, handleTriggerEncounter, handleStartVenue,
        }),

        // RIGHT COLUMN: 3-TAB EMPEROR GROWTH PLAN PALACE HUB
        h(
          'div',
          { className: 'tm11-right-area' },

          // Top Mode Switcher Bar (3 Big Clear Tabs + Quick Free Actions)
          h(
            'div',
            { className: 'tm11-mode-bar' },
            h(
              'div',
              { className: 'tm11-hub-tabs', role: 'tablist', 'aria-label': '紫禁皇城功能分区' },
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': hubTab === 'governance' ? 'true' : 'false',
                  className: 'tm11-hub-tab' + (hubTab === 'governance' ? ' active' : ''),
                  onClick: () => {
                    fireSfx('click', props);
                    setHubTab('governance');
                  },
                },
                '🏛 紫禁理政'
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': hubTab === 'inner' ? 'true' : 'false',
                  className: 'tm11-hub-tab' + (hubTab === 'inner' ? ' active' : ''),
                  onClick: () => {
                    fireSfx('click', props);
                    setHubTab('inner');
                  },
                },
                '🏮 后宫与内廷'
              ),
              h(
                'button',
                {
                  type: 'button',
                  role: 'tab',
                  'aria-selected': hubTab === 'roam' ? 'true' : 'false',
                  className: 'tm11-hub-tab' + (hubTab === 'roam' ? ' active' : ''),
                  onClick: () => {
                    fireSfx('click', props);
                    setHubTab('roam');
                  },
                },
                '🐎 出宫巡游 · 京师与外交'
              )
            ),
            h(
              'div',
              { className: 'tm11-quick-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn map-pill',
                  disabled: busy,
                  onClick: () => handleOpenWorldMap('china'),
                  title: '展开九州山河舆图（内可一键切换坤舆世界图）',
                },
                '🗺 山河九州图'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: () => {
                    fireSfx('scroll', props);
                    setSummonOpen(true);
                  },
                  title: '随时召见任意大臣、后妃或民间奇人开启自由 AI 对话',
                },
                '✦ 密召聊天'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: () => {
                    fireSfx('scroll', props);
                    setEdictModalOpen(true);
                  },
                  title: '亲笔下达任意自定义圣旨，交由朝廷推演执行',
                },
                '✍ 亲拟圣旨'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm11-gilded-pill-btn',
                  disabled: busy,
                  onClick: handleTriggerEncounter,
                  title: '轻车简从出宫暗访，触发随机微服奇遇',
                },
                '🚶 微服奇遇'
              ),
              hasUnfinishedScene
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm11-resume-lantern',
                      onClick: () => {
                        fireSfx('lantern', props);
                        goToScreen(getAiTheaterScreenId(), props);
                      },
                    },
                    '✦ 续演剧场'
                  )
                : null
            )
          ),

          // Scrollable Tab Content Stage
          h(
            'div',
            { className: 'tm11-hub-scroll' },
            hubTab === 'governance'
              ? h(
                  'div',
                  { className: 'tm11-hall-grid', 'aria-label': '紫禁理政九殿' },
                  governanceHalls.map(hall => {
                    const artUrl = resolveArt(hall.art, props.resolveAssetUrl);
                    return h(
                      'button',
                      {
                        key: hall.id,
                        type: 'button',
                        className: 'tm11-hall-card' + (hall.hasAlert ? ' has-alert' : ''),
                        disabled: busy || hall.disabled,
                        onClick: hall.onClick,
                      },
                      artUrl
                        ? h('img', {
                            className: 'tm11-card-art-bg',
                            src: artUrl,
                            alt: '',
                            'aria-hidden': 'true',
                          })
                        : null,
                      h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
                      h(
                        'div',
                        { className: 'tm11-card-layer tm11-card-top' },
                        h(
                          'span',
                          { className: 'tm11-card-seal' + (hall.sealTone === 'jade' ? ' jade' : '') },
                          hall.seal
                        ),
                        h(
                          'span',
                          {
                            className:
                              'tm11-card-badge' +
                              (hall.badgeTone === 'alert'
                                ? ' alert'
                                : hall.badgeTone === 'jade'
                                  ? ' jade'
                                  : ''),
                          },
                          hall.badge
                        )
                      ),
                      h(
                        'div',
                        { className: 'tm11-card-layer' },
                        h('div', { className: 'tm11-card-title' }, hall.title),
                        h('div', { className: 'tm11-card-desc' }, hall.desc)
                      )
                    );
                  })
                )
              : hubTab === 'inner'
                ? h(
                    React.Fragment,
                    null,
                    h(
                      'div',
                      { className: 'tm11-freedom-strip' },
                      h(
                        'div',
                        { className: 'tm11-freedom-text' },
                        '选择去处，与宫中人相见'
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm11-indulge-seal',
                            disabled: busy,
                            onClick: data?.emperorView?.courtOpen === false ? () => goToScreen(V4_SCREENS.HAREM_JADE, props) : handleSkipCourtToHarem,
                          },
                          data?.emperorView?.courtOpen === false ? '前往后宫玉牒' : '今日罢朝 · 径入后宫'
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm11-gilded-pill-btn',
                            disabled: busy,
                            onClick: () => {
                              fireSfx('lantern', props);
                              goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
                            },
                          },
                          '进入后宫玉牒与选秀'
                        )
                      )
                    ),
                    h(
                      'div',
                      { className: 'tm11-venue-grid', 'aria-label': '后宫与内廷去处' },
                      innerVenues.map(renderVenueCard)
                    )
                  )
                : h(
                    React.Fragment,
                    null,
                    // Prominent Top Cards for 山河大地图 + 微服奇遇
                    h(
                      'div',
                      { className: 'tm11-roam-hero-row' },
                      h(
                        'div',
                        {
                          role: 'button',
                          tabIndex: busy ? -1 : 0,
                          className: 'tm11-roam-hero-card',
                          onClick: () => handleOpenWorldMap('china'),
                          onKeyDown: e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleOpenWorldMap('china');
                            }
                          },
                        },
                        resolveArt('bg_18_kunyu_world_map.jpg', props.resolveAssetUrl)
                          ? h('img', {
                              className: 'tm11-card-art-bg',
                              src: resolveArt('bg_18_kunyu_world_map.jpg', props.resolveAssetUrl),
                              alt: '',
                              'aria-hidden': 'true',
                            })
                          : null,
                        h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
                        h(
                          'div',
                          { className: 'tm11-card-layer tm11-card-top' },
                          h('span', { className: 'tm11-card-badge jade' }, '九州疆域 · 万国邦交'),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm11-green-slip-change',
                              disabled: busy,
                              onClick: e => {
                                e.stopPropagation();
                                handleOpenWorldMap('world');
                              },
                            },
                            '直开世界外交图 →'
                          )
                        ),
                        h(
                          'div',
                          { className: 'tm11-card-layer' },
                          h('div', { className: 'tm11-card-title' }, '🗺 山河大地图 · 九州与世界'),
                          h(
                            'div',
                            { className: 'tm11-card-desc' },
                            '自由缩放巡视天下各省、开海通商、遣使外交、册封附庸或跨海远征'
                          )
                        )
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm11-roam-hero-card encounter',
                          disabled: busy,
                          onClick: handleTriggerEncounter,
                        },
                        resolveArt('bg_12_night_market_beijing.jpg', props.resolveAssetUrl)
                          ? h('img', {
                              className: 'tm11-card-art-bg',
                              src: resolveArt('bg_12_night_market_beijing.jpg', props.resolveAssetUrl),
                              alt: '',
                              'aria-hidden': 'true',
                            })
                          : null,
                        h('div', { className: 'tm11-card-veil', 'aria-hidden': 'true' }),
                        h(
                          'div',
                          { className: 'tm11-card-layer tm11-card-top' },
                          h('span', { className: 'tm11-card-seal' }, '奇'),
                          h(
                            'span',
                            { className: 'tm11-card-badge' },
                            encounterRemaining !== null ? `本月余 ${encounterRemaining} 次` : '随机事件'
                          )
                        ),
                        h(
                          'div',
                          { className: 'tm11-card-layer' },
                          h('div', { className: 'tm11-card-title' }, '🚶 微服奇遇 · 出宫听风'),
                          h('div', { className: 'tm11-card-desc' }, '即刻出宫随机偶遇市井奇闻、暗访贪官或江湖豪杰')
                        )
                      )
                    ),
                    h(
                      'div',
                      { className: 'tm11-venue-grid', 'aria-label': '出宫巡游与外交去处' },
                      roamVenues.map(renderVenueCard)
                    )
                  )
          )
        )
      ),

      // ==================== ZONE 3: PINNED BOTTOM ACTION FOOTER ====================
      h(
        'footer',
        { className: 'tm11-footer' },
        h(
          'div',
          { className: 'tm11-footer-tip' + (localNotice ? ' notice' : '') },
          localNotice || (data?.emperorView?.courtOpen === false ? '本周朝会已散。仍可批奏、召对、巡游，安寝至下周再开朝会。' : '本周尚可临朝，也可安排内廷与巡游。')
        ),
        h(
          'div',
          { className: 'tm11-footer-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-footer-btn sleep',
              disabled: busy,
              onClick: handleSleepAndDream,
              title: '安寝恢复满精力并推进一周；满4周自动进入下月结报',
            },
            ev.weekOfMonth === 4 ? '☾ 安寝 · 结算本月' : '☾ 安寝 · 推进一周'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm11-footer-btn next-month',
              disabled: busy,
              onClick: handleEndMonth,
              title: '推进至下个月，进行国库税赋、战事军饷与月度邸报结算',
            },
            `跳过余下 ${5 - ev.weekOfMonth} 周`
          )
        )
      ),

      // ==================== MODAL 1: GREEN-HEAD SLIP PARTNER PICKER ====================
      pickerState
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': pickerState.kind === 'minister' ? '择臣赴宴赐酒' : '椒房翻牌选妃',
              onClick: e => {
                if (e.target === e.currentTarget) setPickerState(null);
              },
            },
            h(
              'div',
              { className: 'tm11-popover-card' },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } },
                h(
                  'div',
                  null,
                  h(
                    'div',
                    { className: 'tm11-modal-title' },
                    pickerState.kind === 'minister' ? '择朝臣密晤赐宴' : '翻牌宣召六宫后妃'
                  ),
                  h(
                    'div',
                    { className: 'tm11-modal-sub' },
                    '点击人物立即起驾，直接进入 AI 多轮沉浸对手戏剧场'
                  )
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setPickerState(null) },
                  '关闭'
                )
              ),
              h(
                'div',
                { className: 'tm11-popover-grid' },
                (pickerState.kind === 'minister' ? ministerList : consorts).map(person => {
                  const isSel =
                    pickerState.kind === 'minister' ? person.id === chosenMinister?.id : person.id === chosenConsort?.id;
                  const mem = ev.npcMemories[person.id];
                  const pUrl = resolvePersonPortrait(person, props.resolveAssetUrl);
                  return h(
                    'button',
                    {
                      key: person.id,
                      type: 'button',
                      className: 'tm11-slip-choice' + (isSel ? ' selected' : ''),
                      onClick: () => {
                        fireSfx('click', props);
                        if (pickerState.kind === 'minister') setSelectedMinisterId(person.id);
                        else setSelectedConsortId(person.id);
                        const venueObj = ev.venues.find(v => v.id === pickerState.venueId);
                        setPickerState(null);
                        if (venueObj) {
                          handleStartVenue(venueObj, {
                            kind: pickerState.kind,
                            id: person.id,
                            name: person.name,
                          });
                        }
                      },
                    },
                    h('div', { className: 'tm11-slip-avatar' }, pUrl ? h('img', { src: pUrl, alt: person.name }) : null),
                    h(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      h('div', { style: { fontWeight: 700, fontSize: '14px' } }, person.name),
                      h(
                        'div',
                        { style: { fontSize: '12px', color: '#D8C49C' } },
                        person.officeTitle || person.title || '宫廷近臣'
                      ),
                      mem?.impression
                        ? h('div', { style: { fontSize: '11.5px', color: '#9BD6BE', marginTop: '2px' } }, `印象：${mem.impression}`)
                        : null
                    )
                  );
                })
              )
            )
          )
        : null,

      // ==================== MODAL 2: INSTANT SUMMON CHAT ====================
      summonOpen
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': '密召臣妃与民间奇人聊天',
              onClick: e => {
                if (e.target === e.currentTarget) setSummonOpen(false);
              },
            },
            h(
              'div',
              { className: 'tm11-popover-card' },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } },
                h(
                  'div',
                  null,
                  h('div', { className: 'tm11-modal-title' }, '✦ 密召聊天 · 任意人物即兴对戏'),
                  h('div', { className: 'tm11-modal-sub' }, '可自定开场话题，唤来在朝大臣、六宫后妃或民间奇人随时畅谈')
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setSummonOpen(false) },
                  '关闭'
                )
              ),
              h('input', {
                type: 'text',
                className: 'tm11-modal-input',
                placeholder: '（可选）输入聊什么话题，如：「探问边关军饷去向」或「赏花品茶闲谈」…',
                value: summonTopic,
                onChange: e => setSummonTopic(e.target.value),
              }),
              h(
                'div',
                { style: { display: 'flex', gap: '6px' } },
                [
                  { id: 'minister', label: '在朝大臣' },
                  { id: 'consort', label: '六宫后妃' },
                  { id: 'folk', label: '近侍与京师奇人' },
                ].map(tb =>
                  h(
                    'button',
                    {
                      key: tb.id,
                      type: 'button',
                      className: 'tm12-tone-slip' + (summonTab === tb.id ? ' active' : ''),
                      onClick: () => setSummonTab(tb.id),
                    },
                    tb.label
                  )
                )
              ),
              h(
                'div',
                { className: 'tm11-popover-grid' },
                (summonTab === 'minister'
                  ? ministerList.map(m => ({
                      id: m.id,
                      name: m.name,
                      role: m.officeTitle || '廷臣',
                      kind: 'minister',
                      venueId: 'private_banquet',
                      portraitObj: m,
                    }))
                  : summonTab === 'consort'
                    ? consorts.map(c => ({
                        id: c.id,
                        name: c.name,
                        role: c.title || '后妃',
                        kind: 'consort',
                        venueId: 'harem_night',
                        portraitObj: c,
                      }))
                    : EMPEROR_LIFE_FOLK_SUMMONS.map(f => ({
                        id: f.targetId || f.id,
                        name: f.name,
                        role: f.title,
                        kind: f.kind,
                        venueId: f.venueId,
                        portraitObj: f.portrait,
                        note: f.note,
                      }))
                ).map(item => {
                  const pUrl = resolvePersonPortrait(item.portraitObj, props.resolveAssetUrl);
                  const mem = ev.npcMemories[item.id];
                  return h(
                    'button',
                    {
                      key: item.id,
                      type: 'button',
                      className: 'tm11-slip-choice',
                      onClick: () => {
                        const targetVenue = ev.venues.find(v => v.id === item.venueId) || ev.venues[0];
                        handleStartVenue(targetVenue, {
                          kind: item.kind,
                          id: item.id,
                          name: item.name,
                          topic: summonTopic.trim() || undefined,
                        });
                      },
                    },
                    h('div', { className: 'tm11-slip-avatar' }, pUrl ? h('img', { src: pUrl, alt: item.name }) : null),
                    h(
                      'div',
                      { style: { flex: 1, minWidth: 0 } },
                      h('div', { style: { fontWeight: 700, fontSize: '13.5px' } }, item.name),
                      h('div', { style: { fontSize: '12px', color: '#D8C49C' } }, item.role),
                      mem?.impression
                        ? h('div', { style: { fontSize: '11.5px', color: '#9BD6BE' } }, `印象：${mem.impression}`)
                        : item.note
                          ? h('div', { style: { fontSize: '11.5px', color: '#CBBBA0' } }, item.note)
                          : null
                    )
                  );
                })
              )
            )
          )
        : null,

      // ==================== MODAL 3: FREEFORM IMPERIAL EDICT (✍ 亲拟圣旨) ====================
      edictModalOpen
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': '亲拟圣旨',
              onClick: e => {
                if (e.target === e.currentTarget) setEdictModalOpen(false);
              },
            },
            h(
              'form',
              { className: 'tm11-popover-card', onSubmit: handleSubmitFreeformEdict },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } },
                h(
                  'div',
                  null,
                  h('div', { className: 'tm11-modal-title' }, '✍ 亲拟圣旨 · 任意敕令天下'),
                  h('div', { className: 'tm11-modal-sub' }, '输入任何你想颁布的政令、赏罚、调兵或宫廷安排，由 AI 与朝廷系统实时推演后果')
                ),
                h(
                  'button',
                  { type: 'button', className: 'tm11-gilded-pill-btn', onClick: () => setEdictModalOpen(false) },
                  '关闭'
                )
              ),
              h('textarea', {
                className: 'tm11-edict-textarea',
                disabled: busy,
                value: edictDraft,
                placeholder: '例如：「下旨免除陕西今年夏税，并令锦衣卫严查江南盐运司账目」…',
                onChange: e => {
                  setEdictDraft(e.target.value);
                  if (edictPreview) setEdictPreview(null);
                },
              }),
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                EMPEROR_LIFE_QUICK_EDICT_HINTS.map((hint, i) =>
                  h(
                    'button',
                    {
                      key: i,
                      type: 'button',
                      className: 'tm11-hint-chip',
                      onClick: () => setEdictDraft(hint),
                    },
                    `✦ ${hint}`
                  )
                )
              ),
              edictPreview
                ? h(
                    'div',
                    { className: 'tm11-whisper-box' },
                    h('div', { className: 'tm11-whisper-head' }, '内阁拟议预估'),
                    h(
                      'div',
                      null,
                      typeof edictPreview === 'string'
                        ? edictPreview
                        : edictPreview.summary || edictPreview.explanation || '圣旨已拟妥，钤宝即发六科施行。'
                    )
                  )
                : null,
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } },
                typeof props.onPreviewFreeform === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm11-gilded-pill-btn',
                        disabled: busy || !edictDraft.trim(),
                        onClick: handlePreviewEdict,
                      },
                      '预演影响'
                    )
                  : null,
                h(
                  'button',
                  {
                    type: 'submit',
                    className: 'tm12-speak-seal',
                    disabled: busy || !edictDraft.trim(),
                  },
                  busy ? '颁行中…' : '钤宝颁旨'
                )
              )
            )
          )
        : null,

      // ==================== MODAL 4: AI SLEEP DREAM OMEN SCROLL ====================
      dreamModalOpen && ev.sleepDream
        ? h(
            'div',
            {
              className: 'tm11-popover-backdrop',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-label': `昨夜梦兆：${ev.sleepDream.title || '紫禁玄梦'}`,
              onClick: e => {
                if (e.target === e.currentTarget) setDreamModalOpen(false);
              },
            },
            h(
              'div',
              { className: 'tm11-dream-scroll' },
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' } },
                h('span', { className: 'tm12-ai-crest' }, '☾ 昨夜梦兆与伏笔回响'),
                ev.sleepDream.omen ? h('span', { className: 'tm11-persona-seal' }, ev.sleepDream.omen) : null
              ),
              h(
                'h2',
                { className: 'tm11-modal-title', style: { margin: '0 0 10px', fontSize: '22px' } },
                ev.sleepDream.title || '紫禁夜梦 · 暗流初生'
              ),
              h(
                'p',
                { style: { margin: '0 0 12px', fontSize: '14.5px', lineHeight: 1.8, color: '#EFE5D2' } },
                ev.sleepDream.narrative || '更漏将残，殿外风雪微鸣，昨夜私晤之余波已在京师暗处悄然成形……'
              ),
              Array.isArray(ev.sleepDream.echoes) && ev.sleepDream.echoes.length > 0
                ? h(
                    'div',
                    { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' } },
                    ev.sleepDream.echoes.map((ec, i) =>
                      h(
                        'div',
                        { key: i, className: 'tm11-thread-item' },
                        `✦ ${typeof ec === 'string' ? ec : ec?.text || ec?.summary || ''}`
                      )
                    )
                  )
                : null,
              h(
                'div',
                { style: { display: 'flex', justifyContent: 'flex-end' } },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm12-speak-seal',
                    onClick: () => {
                      fireSfx('scroll', props);
                      setDreamModalOpen(false);
                    },
                  },
                  '晨钟破晓 · 收卷起驾'
                )
              )
            )
          )
        : null
    );
  };
}
