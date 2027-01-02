import { WMS_ProceduralMapCanvas } from '../components/world-map-stage.mjs';
import { createDispatchCouncil } from '../components/dispatch-council.mjs';
import { V4_SCREENS, createPlayerIntent } from '../contracts.mjs';
import {
  warLayout,
  warBrief,
  warPriority,
  WAR_V4_computeGarrisonCombat,
  WAR_V4_extractOverseasRegions,
 } from './palace-war-chronicle-data.mjs';

export function createFrontierWarScreen({
  PALACE_WAR_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  renderReturnSeal,
  h,
  BeaconFx,
  assetUrl,
  sound,
  goBackMap,
 }) {
  const DispatchCouncil = createDispatchCouncil(React);
  return function FrontierWarScreen(props) {
    const { data, busy, onIntent } = props;
    const focus = props.navContext || props.screenFocus || null;
    const [chosenPost, setChosenPost] = React.useState(focus?.post || null);
    const [councilOpen, setCouncilOpen] = React.useState(Boolean(focus?.openCouncil));
    const mil = data?.militaryView || { canalIntegrity: 0.8, garrisons: {}, courierQueue: [] };
    const dip = data?.diplomacyView || { seaBanPolicy: 'strict', polities: {} };
    const garrisons = Object.values(mil.garrisons || {});
    const { towns, pins, mode } = warLayout(data.meta.scenarioId, garrisons);
    const song = mode === 'song_1140';
    const jiajing = mode === 'ming_1542_jiajing';
    const mapTitle = song ? '江淮防务图' : mode === 'ming_1582' ? '蓟辽宣大边防图' : jiajing ? '蓟镇与浙闽海防图' : '九边军略图';
    const polities = Object.values(dip.polities || {}).filter(p => garrisons.some(g => g.front.polityId === p.id));

    const [selectedGarrisonId, setSelectedGarrisonId] = React.useState(
      focus?.garrisonId || warPriority(garrisons, data.meta.turn)?.id || 'liaodong'
    );
    const [overseasDrawerOpen, setOverseasDrawerOpen] = React.useState(Boolean(focus?.overseasFilter));
    const [overseasFilter, setOverseasFilter] = React.useState(focus?.overseasFilter || 'all');

    // Smooth Pan & Zoom state + refs for the War Map (with Mobile Two-Finger Pinch & RAF Coalescing!)
    const warViewportRef = React.useRef(null);
    const warPanzoomRef = React.useRef(null);
    const warPointersRef = React.useRef(new Map());
    const warPinchRef = React.useRef(null);
    const warRafRef = React.useRef(0);
    const warZoomRef = React.useRef(1);
    const warPanRef = React.useRef({ x: 0, y: 0 });
    const warDragRef = React.useRef({
      active: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      originX: 0,
      originY: 0,
      moved: 0,
    });
    const [warZoom, setWarZoom] = React.useState(1);
    const [warPan, setWarPan] = React.useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = React.useState(false);
    const [smoothZoom, setSmoothZoom] = React.useState(false);

    warZoomRef.current = warZoom;
    warPanRef.current = warPan;

    const syncWarTransformDom = (nextPan, nextZoom) => {
      const el = warPanzoomRef.current;
      if (el && el.style) {
        el.style.transform = `translate3d(${nextPan.x.toFixed(1)}px, ${nextPan.y.toFixed(1)}px, 0) scale(${nextZoom})`;
      }
    };

    const scheduleWarTransformCommit = (immediate = false) => {
      if (immediate || typeof requestAnimationFrame !== 'function') {
        if (warRafRef.current && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(warRafRef.current);
          warRafRef.current = 0;
        }
        setWarZoom(warZoomRef.current);
        setWarPan({ x: warPanRef.current.x, y: warPanRef.current.y });
        return;
      }
      if (warRafRef.current) return;
      warRafRef.current = requestAnimationFrame(() => {
        warRafRef.current = 0;
        setWarZoom(warZoomRef.current);
        setWarPan({ x: warPanRef.current.x, y: warPanRef.current.y });
      });
    };

    React.useEffect(() => {
      return () => {
        if (warRafRef.current && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(warRafRef.current);
          warRafRef.current = 0;
        }
      };
    }, []);

    React.useEffect(() => {
      if (focus?.garrisonId && mil.garrisons?.[focus.garrisonId]) {
        setSelectedGarrisonId(focus.garrisonId);
      }
    }, [focus?.garrisonId]);

    const computeWarBounds = z => {
      const rect = warViewportRef.current?.getBoundingClientRect?.();
      const w = rect?.width || 1280;
      const hPx = rect?.height || 720;
      const excess = Math.max(0, z - 1);
      const slackX = z <= 1.02 ? 64 : 48;
      const slackY = z <= 1.02 ? 40 : 34;
      return {
        maxX: (w * excess) / 2 + slackX,
        maxY: (hPx * excess) / 2 + slackY,
      };
    };

    const applyWarZoomAt = (nextZoomRaw, clientX, clientY, smooth = false) => {
      const prevZoom = warZoomRef.current;
      const nextZoom = Math.max(1, Math.min(3.5, Number(nextZoomRaw.toFixed(3))));
      const rect = warViewportRef.current?.getBoundingClientRect?.();
      const cx = rect ? rect.left + rect.width / 2 : 0;
      const cy = rect ? rect.top + rect.height / 2 : 0;
      const px = typeof clientX === 'number' ? clientX - cx : 0;
      const py = typeof clientY === 'number' ? clientY - cy : 0;
      const ratio = nextZoom / prevZoom;
      const rawX = px - (px - warPanRef.current.x) * ratio;
      const rawY = py - (py - warPanRef.current.y) * ratio;
      const bounds = computeWarBounds(nextZoom);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, rawX)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, rawY)),
      };
      warZoomRef.current = nextZoom;
      warPanRef.current = nextPan;
      setSmoothZoom(smooth);
      if (smooth) {
        scheduleWarTransformCommit(true);
      } else {
        syncWarTransformDom(nextPan, nextZoom);
        scheduleWarTransformCommit(false);
      }
    };

    const resetWarView = () => {
      sound('click', props.playSfx);
      warZoomRef.current = 1;
      warPanRef.current = { x: 0, y: 0 };
      setSmoothZoom(true);
      setWarZoom(1);
      setWarPan({ x: 0, y: 0 });
    };

    const focusGarrisonCamera = garrisonId => {
      setChosenPost(null);
      setDetailsOpen(false);
      setSelectedGarrisonId(garrisonId);
      const pin = pins[garrisonId];
      if (!pin) return;
      const rect = warViewportRef.current?.getBoundingClientRect?.();
      const w = rect?.width || 1280;
      const hPx = rect?.height || 720;
      const targetZoom = Math.max(warZoomRef.current, 1.35);
      const dx = (pin.x / 100 - 0.5) * w;
      const dy = (pin.y / 100 - 0.5) * hPx;
      const bounds = computeWarBounds(targetZoom);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, -dx * targetZoom)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, -dy * targetZoom)),
      };
      warZoomRef.current = targetZoom;
      warPanRef.current = nextPan;
      setSmoothZoom(true);
      setWarZoom(targetZoom);
      setWarPan(nextPan);
    };

    // Non-passive wheel listener anchored around cursor on warViewportRef (zero passive-listener errors!)
    React.useEffect(() => {
      const el = warViewportRef.current;
      if (!el || typeof el.addEventListener !== 'function') return undefined;
      const onWheel = e => {
        if (e.target?.closest?.('[data-war-no-drag="true"]')) return;
        if (e.cancelable) e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        applyWarZoomAt(warZoomRef.current * factor, e.clientX, e.clientY, false);
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return () => el.removeEventListener('wheel', onWheel);
    }, []);

    const handleWarPointerDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target?.closest?.('[data-war-no-drag="true"]')) return;
      const pid = e.pointerId ?? 1;
      const cx = e.clientX ?? 0;
      const cy = e.clientY ?? 0;
      warPointersRef.current.set(pid, { x: cx, y: cy });
      setSmoothZoom(false);

      if (warPointersRef.current.size === 2) {
        const pts = Array.from(warPointersRef.current.values());
        const startDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        warPinchRef.current = {
          startDist,
          startZoom: warZoomRef.current,
          lastMidX: (pts[0].x + pts[1].x) * 0.5,
          lastMidY: (pts[0].y + pts[1].y) * 0.5,
        };
        warDragRef.current.moved = 10;
        if (!isPanning) setIsPanning(true);
        return;
      }

      warPinchRef.current = null;
      warDragRef.current = {
        active: true,
        pointerId: pid,
        startX: cx,
        startY: cy,
        originX: warPanRef.current.x,
        originY: warPanRef.current.y,
        moved: 0,
      };
    };

    const handleWarPointerMove = e => {
      const pid = e.pointerId ?? 1;
      const cx = e.clientX ?? 0;
      const cy = e.clientY ?? 0;
      if (warPointersRef.current.has(pid)) {
        warPointersRef.current.set(pid, { x: cx, y: cy });
      }

      if (warPointersRef.current.size >= 2 && warPinchRef.current) {
        const pts = Array.from(warPointersRef.current.values());
        const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        const p = warPinchRef.current;
        const nextZoom = Math.max(1, Math.min(3.5, Number((p.startZoom * (dist / p.startDist)).toFixed(3))));
        const prevZoom = warZoomRef.current;
        const rect = warViewportRef.current?.getBoundingClientRect?.();
        const centerX = rect ? rect.left + rect.width / 2 : 0;
        const centerY = rect ? rect.top + rect.height / 2 : 0;
        const px = midX - centerX;
        const py = midY - centerY;
        const ratio = nextZoom / prevZoom;
        const panAfterMidX = warPanRef.current.x + (midX - p.lastMidX);
        const panAfterMidY = warPanRef.current.y + (midY - p.lastMidY);
        const rawX = px - (px - panAfterMidX) * ratio;
        const rawY = py - (py - panAfterMidY) * ratio;
        const bounds = computeWarBounds(nextZoom);
        const nextPan = {
          x: Math.max(-bounds.maxX, Math.min(bounds.maxX, rawX)),
          y: Math.max(-bounds.maxY, Math.min(bounds.maxY, rawY)),
        };
        p.lastMidX = midX;
        p.lastMidY = midY;
        warZoomRef.current = nextZoom;
        warPanRef.current = nextPan;
        syncWarTransformDom(nextPan, nextZoom);
        scheduleWarTransformCommit(false);
        return;
      }

      const d = warDragRef.current;
      if (!d.active || (d.pointerId !== null && d.pointerId !== pid)) return;
      const dx = cx - d.startX;
      const dy = cy - d.startY;
      const dist = Math.hypot(dx, dy);
      if (dist > d.moved) d.moved = dist;
      if (dist >= 6 && !isPanning) setIsPanning(true);
      const bounds = computeWarBounds(warZoomRef.current);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, d.originX + dx)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, d.originY + dy)),
      };
      warPanRef.current = nextPan;
      syncWarTransformDom(nextPan, warZoomRef.current);
      scheduleWarTransformCommit(false);
    };

    const finishWarDrag = e => {
      const pid = e?.pointerId ?? warDragRef.current.pointerId;
      if (e?.type === 'pointerleave' && e?.pointerType && e.pointerType !== 'mouse') {
        return;
      }
      if (pid !== null && pid !== undefined) {
        warPointersRef.current.delete(pid);
      } else {
        warPointersRef.current.clear();
      }
      if (warPointersRef.current.size === 1) {
        const [[remId, remPt]] = Array.from(warPointersRef.current.entries());
        warPinchRef.current = null;
        warDragRef.current = {
          active: true,
          pointerId: remId,
          startX: remPt.x,
          startY: remPt.y,
          originX: warPanRef.current.x,
          originY: warPanRef.current.y,
          moved: 10,
        };
        return;
      }
      if (warPointersRef.current.size === 0) {
        warPinchRef.current = null;
        if (!warDragRef.current.active && !isPanning) return;
        warDragRef.current.active = false;
        warDragRef.current.pointerId = null;
        setIsPanning(false);
        scheduleWarTransformCommit(true);
      }
    };

    const handleWarDoubleClick = e => {
      if (e.target?.closest?.('[data-war-no-drag="true"]')) return;
      if (warZoomRef.current > 1.18) {
        resetWarView();
      } else {
        sound('scroll', props.playSfx);
        applyWarZoomAt(1.7, e.clientX, e.clientY, true);
      }
    };

    const selected = mil.garrisons?.[selectedGarrisonId] || garrisons[0] || null;
    const front = selected?.front;
    const brief = warBrief(selected, data.meta.turn);
    const currentPost = (front.disposition && selected.orders?.post) || chosenPost || brief.plan?.post || front.posts[0];
    const [detailsOpen, setDetailsOpen] = React.useState(false);
    const [intelCollapsed, setIntelCollapsed] = React.useState(false);
    const [preparing, setPreparing] = React.useState(false);
    const weeklyIds = data.emperorView.weeklyActions.ids;
    const townDone = key => weeklyIds.includes(key + ':' + selected?.id);
    const seaDone = weeklyIds.includes('sea:policy');
    const canalDone = weeklyIds.includes('canal:dredge');
    const generalPortraitUrl = assetUrl(selected?.front?.sprite || 'portrait_war_general.jpg', props.resolveAssetUrl);
    const canalPct = Math.round((mil.canalIntegrity ?? 0.8) * 100);
    const seaOpen = dip.seaBanPolicy === 'licensed_trade';
    const combatStats = WAR_V4_computeGarrisonCombat(selected);
    const overseasRegions = WAR_V4_extractOverseasRegions(dip);
    const filteredOverseas = overseasRegions.filter(r => {
      if (overseasFilter === 'war') {
        return r.warState === 'at_war' || (r.fogLevel === 'known' && r.sovereignty !== 'ming_vassal' && r.sovereignty !== 'ming_protectorate');
      }
      if (overseasFilter === 'fog') {
        return r.fogLevel !== 'known';
      }
      if (overseasFilter === 'vassal') {
        return r.sovereignty === 'ming_vassal' || r.sovereignty === 'ming_protectorate';
      }
      return true;
    });
    const trained = selected?.training >= 100 && selected?.equipmentLevel >= 4 && selected?.morale >= 100;
    const trainingTarget = Math.min(100, (selected?.training ?? 55) + 12 + data.emperorView.benefits.drillBonus);
    const canLaunchOffensive = Boolean(
      selected && !front?.block &&
        selected.troops >= 15000 &&
        selected.supplyDays >= 10 &&
        selected.morale >= 20
    );
    const offensiveDisabledReason = front?.block || (!selected
      ? '请先择定一处军镇'
      : selected.troops < 15000
        ? '兵力不足1.5万，请先招兵扩军'
        : selected.supplyDays < 10
          ? '存粮不足10日，请先紧急运粮'
          : selected.morale < 20
            ? '士气不足20，请先犒赏或练兵'
            : `预估胜率 ${combatStats.winChance}%（我军战力 ${combatStats.ourPower} · 敌军战力 ${combatStats.enemyPower}）`);

    const returnWar = { garrisonId: selected?.id, post: chosenPost, returnGazette: focus?.returnGazette,
      overseasFilter: overseasDrawerOpen ? overseasFilter : null };
    function openEmbassy(regionId, mission, openCouncil = false) {
      sound('scroll', props.playSfx);
      props.onNavigate(V4_SCREENS.INK_MAP, { mapMode: 'world', regionId, mission, openCouncil, returnWar });
    }
    const deliveries = (mil.courierQueue || []).filter(item => item.kind === 'grain_relief' && item.garrisonId === selected?.id);
    const joseon = dip.worldNodes?.joseon;
    const embassy = dip.expeditions?.find(trip => trip.regionId === 'joseon');
    const aid = joseon?.warState === 'at_war' ? '先议停战'
      : embassy ? '使团在途 · 余 ' + embassy.monthsRemaining + ' 月'
      : front?.allyMonths ? '协防余 ' + front.allyMonths + ' 月 · 每月敌压 −5' : '问急援或半年盟约';

    function attack() {
      return onIntent(createPlayerIntent('LAUNCH_GARRISON_OFFENSIVE', { garrisonId: selected.id }),
        { sfx: 'drum', sealText: '挥师进攻' });
    }

    function issueSuggested() {
      const { kind, post } = brief.plan;
      const op = { type: 'SET_FRONTIER_ORDERS', garrisonId: selected.id, post, kind };
      return onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [op] }), { sfx: 'drum' });
    }

    function renderScrollRoller(side) {
      const isLeft = side === 'left';
      return h(
        'div',
        {
          'aria-hidden': 'true',
          style: {
            position: 'absolute',
            [side]: 0,
            top: 0,
            bottom: 0,
            width: '26px',
            display: 'flex',
            flexDirection: isLeft ? 'row' : 'row-reverse',
            zIndex: 14,
            pointerEvents: 'none',
          },
        },
        h(
          'div',
          {
            style: {
              position: 'relative',
              width: '18px',
              height: '100%',
              background: isLeft
                ? 'linear-gradient(90deg, #160E08 0%, #523924 44%, #312012 78%, #100A06 100%)'
                : 'linear-gradient(90deg, #100A06 0%, #312012 22%, #523924 56%, #160E08 100%)',
              boxShadow: isLeft ? '4px 0 18px rgba(0,0,0,0.48)' : '-4px 0 18px rgba(0,0,0,0.48)',
            },
          },
          h('div', {
            style: {
              position: 'absolute',
              top: '10px',
              left: '2px',
              right: '2px',
              height: '22px',
              borderRadius: '4px',
              background: 'linear-gradient(90deg, #4B6A5E, #9AC0B2 48%, #3B554C)',
              border: '1px solid #D9B66B',
              boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
            },
          }),
          h('div', {
            style: {
              position: 'absolute',
              bottom: '10px',
              left: '2px',
              right: '2px',
              height: '22px',
              borderRadius: '4px',
              background: 'linear-gradient(90deg, #4B6A5E, #9AC0B2 48%, #3B554C)',
              border: '1px solid #D9B66B',
              boxShadow: '0 2px 6px rgba(0,0,0,0.45)',
            },
          })
        ),
        h('div', {
          style: {
            width: '8px',
            height: '100%',
            background:
              'repeating-linear-gradient(45deg, rgba(188, 152, 82, 0.16) 0 2px, transparent 2px 7px), linear-gradient(180deg, rgba(58, 78, 72, 0.88), rgba(40, 56, 52, 0.92))',
            borderLeft: isLeft ? '1px solid #C8A458' : 'none',
            borderRight: isLeft ? '1px solid rgba(200, 164, 88, 0.65)' : '1px solid #C8A458',
          },
        })
      );
    }

    const pinInvScale = 1 / Math.pow(Math.max(1, warZoom), 0.55);

    const board = h(
      'section',
      {
        inert: councilOpen ? true : undefined,
        ref: warViewportRef,
        className: 'tm09-root tm-scene-stage' + (isPanning ? ' panning' : ''),
        'aria-label': mapTitle,
        onPointerDown: handleWarPointerDown,
        onPointerMove: handleWarPointerMove,
        onPointerUp: finishWarDrag,
        onPointerCancel: finishWarDrag,
        onPointerLeave: finishWarDrag,
        onDoubleClick: handleWarDoubleClick,
      },
      h('style', null, PALACE_WAR_CSS),
      h(
        'div',
        { className: 'tm09-viewport' },
        h(
          'div',
          {
            ref: warPanzoomRef,
            className: 'tm09-panzoom-layer' + (smoothZoom ? ' smooth' : ''),
            style: {
              transform: `translate3d(${warPan.x.toFixed(1)}px, ${warPan.y.toFixed(1)}px, 0) scale(${warZoom})`,
              transformOrigin: 'center center',
            },
          },
          h(WMS_ProceduralMapCanvas, { React, mode, zoom: warZoom, className: 'tm09-atlas' }),
          h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true, className: 'tm09-routes' },
            garrisons.map(g => {
              const points = towns.filter(t => t.id === g.id).sort((a, b) => a.x - b.x);
              return h('polyline', { key: g.id, points: points.map(t => t.x + ',' + t.y).join(' '),
                className: g.id === selected.id ? 'active' : '' });
            }),
            towns.map(t => h('g', { key: t.post },
              h('line', { x1: t.x, y1: t.y, x2: t.left, y2: t.top }),
              h('rect', { x: t.x - .28, y: t.y - .44, width: .56, height: .88 })))
          ),
          towns.map(town => {
            const g = mil.garrisons[town.id];
            if (!g) return null;
            const active = selected?.id === g.id && town.post === currentPost;
            const ordered = g.front.disposition && g.orders.post === town.post;
            return h('button', {
              key: town.post, type: 'button', 'data-war-no-drag': 'true',
              className: 'tm09-garrison-pin' + (active ? ' selected' : ''),
              title: g.name + ' · ' + town.post + ' · 点此召将', 'aria-pressed': active,
              style: { left: town.left + '%', top: town.top + '%', transform: 'translate(-50%,-50%) scale(' + pinInvScale + ')' },
              onClick: () => {
                sound('click', props.playSfx);
                setSelectedGarrisonId(g.id);
                setChosenPost(town.post);
                setCouncilOpen(true);
              },
            }, h('span', { className: 'tm09-fort', 'aria-hidden': true }),
            h('span', { className: 'tm09-pin-label' }, town.post),
            ordered && h('span', { className: 'tm09-pin-state' }, g.orders.label));
          })
        )
      ),

      // Pure-CSS antique rosewood + celadon-jade end-knob scroll rollers with silk brocade edging
      renderScrollRoller('left'),
      renderScrollRoller('right'),

      // Top-Left Antique-Gold Plaque (inside scroll)
      selected
        ? h(
            'div',
            { className: 'tm09-header-plaque', 'data-war-no-drag': 'true' },
            h('div', { className: 'tm09-header-title' }, mapTitle),
            h(
              'div',
              { className: 'tm09-header-sub' },
              '点城镇召将 · 每个战区每月可驻防或出击一次'
            )
          )
        : null,

      // Top Clickable Theater Quick-Switch Bar (战区快速切换条)
      garrisons.length > 0
        ? h(
            'div',
            { className: 'tm09-zone-bar', role: 'tablist', 'aria-label': '战区快速切换', 'data-war-no-drag': 'true' },
            h('span', { className: 'tm09-zone-prefix' }, '战区'),
            garrisons.map(g => {
              const pin = pins[g.id];
              const isSel = selected && selected.id === g.id;
              const zone = warBrief(g, data.meta.turn);
              return h(
                'button',
                {
                  key: g.id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': isSel,
                  className: 'tm09-zone-pill' + (isSel ? ' active' : ''),
                  title: `定位并查看${pin?.short || g.name}战区（欠饷${g.arrearsMonths}月 · 军心${g.morale}）`,
                  onClick: () => {
                    sound('click', props.playSfx);
                    focusGarrisonCamera(g.id);
                  },
                },
                h('span', null, pin?.short || g.name),
                h('span', { className: 'tm09-zone-status' + (zone.danger ? ' danger' : '') }, zone.status)
              );
            }),
            selected &&
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm09-zone-pill tm09-intel-toggle',
                  'aria-expanded': !intelCollapsed,
                  onClick: () => {
                    sound('click', props.playSfx);
                    setIntelCollapsed(v => !v);
                  },
                },
                intelCollapsed ? '展开军情' : '收起军情'
              )
          )
        : null,

      // Top-Right Carved Return Seal (`回紫禁城`)
      h(
        'div',
        { 'data-war-no-drag': 'true' },
        renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'inline', onClick: () => goBackMap(props) })
      ),

      // Northern Frontier Foreign Polities Tags + Sea Policy Toggle
      h(
        'div',
        { className: 'tm09-polity-strip', 'data-war-no-drag': 'true' },
        polities.slice(0, 2).map(p =>
          h(
            'span',
            { key: p.id, className: 'tm09-polity-tag' + (p.hostility >= 80 && !p.truceMonths ? ' hostile' : '') },
            `${p.name} · ${p.truceMonths > 0 ? `休兵余 ${p.truceMonths} 月` : `敌意 ${p.hostility}`}`
          )
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'tm09-polity-tag',
            style: { cursor: 'pointer' },
            disabled: busy || seaDone,
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
                }),
                { sfx: 'scroll' }
              );
            },
          },
          seaDone ? (seaOpen ? '已准通商 · 本周已办' : '已收紧海口 · 本周已办') : seaOpen ? (song || jiajing ? '泉州通舶（点改严禁）' : '月港开海纳银（点改严禁）') : '海禁严守（点准开海）'
        )
      ),

      // Expanded Left Theater Military Intelligence Card (战区军情与主动出击胜率预估)
      selected && !intelCollapsed
        ? h(
            'aside',
            { className: 'tm09-intel-card', key: selected.id, 'data-war-no-drag': 'true', 'aria-label': `${selected.name}战区军情总览` },
            h('div', { className: 'tm09-brief', 'aria-live': 'polite' },
              h('strong', null, brief.title),
              selected.scoutBonus > 0 && !brief.done && h('small', null, '上月探哨 · 本月出击战力 +' + selected.scoutBonus),
              h('p', null, brief.detail),
              brief.plan && h('button', {
                type: 'button', className: 'tm09-cmd-btn hero', disabled: busy, onClick: front.scoutWindow ? attack : issueSuggested,
              }, front.scoutWindow ? '核对出击 · 胜率 ' + front.combat.winChance + '%' : '核对军令 · ' + brief.plan.post + brief.plan.label),
              h('button', {
                type: 'button', className: 'tm09-cmd-btn', 'data-teach': brief.done ? 'deployed' : 'general', onClick: () => setCouncilOpen(true),
              }, brief.done ? '追问主将 · 查看军报' : '召将问策 · 比较三策')
            ),
            h(
              'div',
              { className: 'tm09-intel-head' },
              h(
                'div',
                { className: 'tm09-intel-portrait' },
                generalPortraitUrl
                  ? h('img', { src: generalPortraitUrl, alt: pins[selected.id]?.commanderTitle || '边镇总兵', decoding: 'async' })
                  : null
              ),
              h(
                'div',
                { className: 'tm09-intel-who' },
                h(
                  'div',
                  { className: 'tm09-intel-role' },
                  front?.title + ' · ' + front?.name
                ),
                h(
                  'div',
                  { className: 'tm09-intel-cmd-meta' },
                  h('span', null, '对峙 · ' + front?.opponent),
                  h('span', null, `忠诚 ${selected.generalLoyalty}`)
                ),
                selected.arrearsMonths > 0 ? h('button', {
                  type: 'button', className: 'tm09-intel-badge warn', disabled: busy,
                  style: { cursor: 'pointer', padding: '4px 6px', fontSize: '12px' },
                  onClick: () => props.onNavigate(V4_SCREENS.PLUM_REFORM, { returnWar }),
                }, '欠饷 ' + selected.arrearsMonths + ' 月 · 赴户部 ›')
                  : h('span', { className: 'tm09-intel-badge' }, '本镇无欠饷')
              )
            ),

            h('div', { className: 'tm09-front-stats' },
              h('span', null, '兵力 ', h('b', null, (selected.troops / 10000).toFixed(1) + '万')),
              h('span', null, '存粮 ', h('b', null, selected.supplyDays + '日')),
              h('span', null, '敌压 ', h('b', null, selected.enemyPressure))),
            deliveries.length > 0 && h('div', { className: 'tm09-incoming' },
              '军粮在途 · ' + deliveries.map(item => item.monthsRemaining + ' 月后增 ' + item.supplyDaysGain + ' 日').join('、')),
            h('div', { className: 'tm09-front-stats' },
              h('span', null, '军心 ', h('b', null, selected.morale)),
              h('span', null, '训练 ', h('b', null, selected.training)),
              h('span', null, '漕运 ', h('b', null, canalPct + '%'))),
            h('div', { className: 'tm09-battle-note' }, front.block ||
              '出击胜率 ' + combatStats.winChance + '% · ' + (selected.scoutBonus ? '已计探哨加成' : '当即交战，耗粮 10 日')),
            selected.id === 'liaodong' && joseon && h('button', {
              type: 'button', className: 'tm09-region-btn explore', disabled: busy,
              style: { width: '100%', fontSize: '13px', padding: '7px 0' },
              onClick: () => openEmbassy('joseon', embassy?.missionKind ||
                (joseon.warState === 'at_war' || front?.allyMonths ? 'ally' : 'urgent_aid'), true),
            }, (song ? '高丽使臣 · ' : '朝鲜使臣 · ') + aid + ' ›'),
            h('button', { type: 'button', className: 'tm09-details', 'aria-expanded': detailsOpen,
              onClick: () => setDetailsOpen(value => !value) }, detailsOpen ? '收起军情' : '查看装备与战力明细'),
            detailsOpen && h('div', { className: 'tm09-brief-details' },
              selected.lastReport && h('p', null, selected.lastReport),
            h(
              'div',
              { className: 'tm09-equip-row' },
              h(
                'div',
                { className: 'tm09-equip-left' },
                h('span', { className: 'tm09-kpi-label' }, '武器装备'),
                h('span', { className: 'tm09-equip-name' }, `${combatStats.equipName} · ${combatStats.equipLvl} 级`)
              ),
              h(
                'div',
                { className: 'tm09-equip-pips', title: '最高可升至四级' },
                [1, 2, 3, 4].map(lvl =>
                  h('span', {
                    key: lvl,
                    className: 'tm09-equip-pip' + (lvl <= combatStats.equipLvl ? ' on' : ''),
                  })
                )
              )
            ),
            h(
              'div',
              { className: `tm09-forecast-box ${combatStats.winTone}` },
              h(
                'div',
                { className: 'tm09-forecast-top' },
                h('span', { className: 'tm09-forecast-title' }, '预估出击胜率'),
                h('span', { className: `tm09-forecast-pct ${combatStats.winTone}` }, `${combatStats.winChance}%`)
              ),
              h('div', { className: 'tm09-forecast-power' }, `我军战力 ${combatStats.ourPower} vs 敌军战力 ${combatStats.enemyPower}`),
              h('div', { className: 'tm09-forecast-advice' }, front?.block || combatStats.advice)
            ))
          )
        : null,

      // Inline Overseas Expedition Slide-Over Drawer (海外万国战局与远征)
      overseasDrawerOpen
        ? h(
            'aside',
            { className: 'tm09-overseas-drawer', 'data-war-no-drag': 'true', 'aria-label': '海外万国战局与远征' },
            h(
              'div',
              { className: 'tm09-overseas-head' },
              h(
                'div',
                { className: 'tm09-overseas-title-row' },
                h('span', { className: 'tm09-overseas-title' }, '⛵ 海外万国战局与远征'),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm09-overseas-close',
                    title: '收起海外战局抽屉',
                    onClick: () => setOverseasDrawerOpen(false),
                  },
                  '×'
                )
              ),
              h(
                'div',
                { className: 'tm09-overseas-toolbar' },
                h(
                  'div',
                  { className: 'tm09-overseas-filters' },
                  [
                    { id: 'all', label: `全部(${overseasRegions.length})` },
                    { id: 'war', label: '可征伐' },
                    { id: 'fog', label: '待探索' },
                    { id: 'vassal', label: '藩属' },
                  ].map(tab =>
                    h(
                      'button',
                      {
                        key: tab.id,
                        type: 'button',
                        className: 'tm09-overseas-tab' + (overseasFilter === tab.id ? ' active' : ''),
                        onClick: () => setOverseasFilter(tab.id),
                      },
                      tab.label
                    )
                  )
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm09-overseas-maplink',
                    onClick: () => openEmbassy(),
                  },
                  '🗺 世界全图 ▸'
                )
              )
            ),
            h(
              'div',
              { className: 'tm09-overseas-list' },
              filteredOverseas.length === 0
                ? h(
                    'div',
                    { style: { padding: '20px 10px', textAlign: 'center', fontSize: '12px', color: '#CBB994' } },
                    '当前筛选下暂无海外邦国，可切换分类或展开坤舆世界全图。'
                  )
                : filteredOverseas.map(reg => {
                    const isFog = reg.fogLevel === 'fogged';
                    const isRumored = reg.fogLevel === 'rumored';
                    const isWar = reg.warState === 'at_war';
                    const isProt = reg.sovereignty === 'ming_protectorate';
                    const isVassal = reg.sovereignty === 'ming_vassal';
                    const statusText = isWar
                      ? `⚔ 交战中 · ${reg.campaignProgress}%`
                      : isProt
                        ? '👑 海外都护府'
                        : isVassal
                          ? '🏮 海外藩属'
                          : isFog
                            ? '☁ 迷雾未知'
                            : isRumored
                              ? '🌫 风闻未勘'
                              : `⚓ 已探明 · 守备${reg.defenseStrength}`;
                    const statusCls = isWar ? ' war' : isProt || isVassal ? ' vassal' : '';
                    const underway = dip.expeditions?.find(exp => exp.regionId === reg.id);
                    const mission = isFog || isRumored ? 'explore' : isWar ? 'invade' : isVassal ? 'annex' : 'trade';
                    return h(
                      'div',
                      { key: reg.id, className: 'tm09-region-card' + (isWar ? ' at-war' : '') },
                      h(
                        'div',
                        { className: 'tm09-region-top' },
                        h('span', { className: 'tm09-region-name' }, `${reg.name} · ${reg.polity}`),
                        h('span', { className: 'tm09-region-status' + statusCls }, statusText)
                      ),
                      h(
                        'div',
                        { className: 'tm09-region-meta' },
                        h('span', null, `航程 ${reg.distanceMonths} 月`),
                        h('span', null, isFog ? '虚实未知' : `态度 ${reg.attitude >= 0 ? '+' : ''}${reg.attitude}`),
                        reg.tributeSilver > 0
                          ? h('span', { style: { color: '#F2CE7E' } }, `年贡 ${(reg.tributeSilver / 10000).toFixed(1)}万两`)
                          : null
                      ),
                      h(
                        'div',
                        { className: 'tm09-region-actions' },
                        h('button', {
                          type: 'button', className: 'tm09-region-btn explore', disabled: busy,
                          onClick: () => openEmbassy(reg.id, underway?.missionKind || mission),
                        }, underway ? '查使团 · 余 ' + underway.monthsRemaining + ' 月'
                          : isFog || isRumored ? '拟派人探查' : isWar ? '查看战局' : '商议方略'),
                        !isFog && !isRumored && h('button', {
                          type: 'button', className: 'tm09-region-btn vassal', disabled: busy,
                          onClick: () => openEmbassy(reg.id, isWar ? 'ally' : 'trade', true),
                        }, isWar ? '召使议和' : '召见使臣')
                      )
                    );
                  })
            )
          )
        : null,

      // Floating Crisp Zoom Control Bar (Bottom-Right Above Command Bar)
      h(
        'div',
        { className: 'tm09-zoom-bar', 'data-war-no-drag': 'true' },
        h(
          'div',
          { className: 'tm09-zoom-ctrl', role: 'group', 'aria-label': '战事沙盘缩放控制' },
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-zoom-btn',
              title: '缩小战区沙盘',
              onClick: () => {
                sound('click', props.playSfx);
                applyWarZoomAt(warZoomRef.current / 1.2, undefined, undefined, true);
              },
            },
            '−'
          ),
          h('span', { className: 'tm09-zoom-readout', 'aria-label': '当前缩放比例' }, `${Math.round(warZoom * 100)}%`),
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-zoom-btn',
              title: '放大战区沙盘',
              onClick: () => {
                sound('click', props.playSfx);
                applyWarZoomAt(warZoomRef.current * 1.2, undefined, undefined, true);
              },
            },
            '+'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm09-zoom-btn reset',
              title: '重置战区沙盘视角',
              onClick: resetWarView,
            },
            '复位'
          )
        ),
        ['china', 'world'].map(mode => h('button', { key: mode, type: 'button', className: 'tm09-zoom-hint',
          style: { cursor: 'pointer' }, onClick: () => props.onNavigate(V4_SCREENS.INK_MAP, {
            mapMode: mode, returnWar,
          }),
        }, mode === 'china' ? '山河全图' : '万国舆图'))
      ),

      // Bottom 3-Group Crystal-Clear Military Command Bar (强军扩兵 · 粮草后勤 · 战和决断)
      h(
        'div',
        { className: 'tm09-command-bar', 'data-war-no-drag': 'true' },
        h('button', { type: 'button', className: 'tm09-cmd-btn build tm09-prepare',
          'aria-expanded': preparing, onClick: () => setPreparing(value => !value) },
          h('strong', null, preparing ? '返回军令' : '整军备战'),
          h('small', null, preparing ? '出击 · 议和' : '募兵 · 练兵 · 犒军')),
        preparing && h(
          'div',
          { className: 'tm09-cmd-group g-build' },
          h('div', { className: 'tm09-cmd-group-label' }, '增强战力 · 本周每项一次'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !selected || townDone('recruit') || selected.troops >= 300000,
                title: '花6万两·5万石，为当前军镇召募精兵 +1.5 万',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('RECRUIT_GARRISON_TROOPS', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '招兵扩军' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '招兵扩军'),
              h('span', { className: 'tm09-cmd-sub' }, townDone('recruit') ? '本周已办理' : selected.troops >= 300000 ? '已满编' : '6万两·5万石 · 增兵' + Math.min(15000, 300000 - selected.troops))
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !selected || townDone('train') || trained,
                title: '花 8 万两，训练升至 ' + trainingTarget + '，军心 +7，军械最高四级',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('TRAIN_EQUIP_GARRISON', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '练兵列装' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '练兵列装'),
              h('span', { className: 'tm09-cmd-sub' }, townDone('train') ? '本周已办理' : trained ? '已练成' : '8 万两 · 训练 ' + selected.training + ' → ' + trainingTarget)
            )
          )
        ),

        // Group 2 — 粮草后勤
        h(
          'div',
          { className: 'tm09-cmd-group g-supply' },
          h('div', { className: 'tm09-cmd-group-label' }, preparing ? '军心与粮道' : '补给 · 可与军令同办'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            !preparing && h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !selected || townDone('grain'),
                title: '八百里加急拨漕粮二十五万石驰援当前军镇',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'ALLOCATE_EMERGENCY_SUPPLY', garrisonId: selected.id }],
                    }),
                    { sfx: 'drum', sealText: '紧急运粮' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '紧急运粮'),
              h('span', { className: 'tm09-cmd-sub' }, townDone('grain') ? '本周已办理' : '拨25万石 · 下月抵镇')
            ),
            preparing && h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !selected || townDone('morale') || selected.morale >= 100,
                title: '花4万两传旨犒赏当前军镇将士，提振军心+8',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [
                        { type: 'APPLY_FISCAL_OUTCOME', treasuryDelta: -40000, requireFunds: true, reason: selected.name + '犒军' },
                        { type: 'BOOST_GARRISON_MORALE', garrisonId: selected.id, bonus: 8 },
                      ],
                    }),
                    { sfx: 'drum', sealText: '犒赏三军' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '犒赏本镇'),
              h('span', { className: 'tm09-cmd-sub' }, townDone('morale') ? '本周已办理' : selected.morale >= 100 ? '军心已满' : '花4万两 · 军心+' + Math.min(8, 100 - selected.morale))
            ),
            preparing && h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || canalDone || (mil.canalIntegrity || 0) >= 0.99,
                title: '疏通漕道，减少运粮损耗',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'DREDGE_GRAND_CANAL' }],
                    }),
                    { sfx: 'scroll', sealText: '疏通漕运' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '疏通漕运'),
              h('span', { className: 'tm09-cmd-sub' }, canalDone ? '本周已办理' : '漕运 ' + canalPct + '% → ' + Math.min(100, canalPct + 12) + '%')
            )
          )
        ),

        // Group 3 — 战和决断
        !preparing && h(
          'div',
          { className: 'tm09-cmd-group g-war' },
          h('div', { className: 'tm09-cmd-group-label' }, '本月战和 · 出击后不能驻防'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !canLaunchOffensive,
                title: offensiveDisabledReason,
                onClick: attack,
              },
              h('span', { className: 'tm09-cmd-title' }, '挥师进攻'),
              h('span', { className: 'tm09-cmd-sub' }, front?.block || `胜率 ${combatStats.winChance}% · 耗粮10日`)
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !front?.polityId || front.truce > 0,
                title: '与' + front?.opponent + '议和，休兵半年',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'SIGN_FRONTIER_TRUCE', polityId: front.polityId }],
                    }),
                    { sfx: 'bell', sealText: '遣使议和' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '遣使议和'),
              h('span', { className: 'tm09-cmd-sub' }, front?.truce ? '休兵余 ' + front.truce + ' 月' : front?.opponent + ' · 半年')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn world' + (overseasDrawerOpen ? ' open' : ''),
                disabled: busy,
                title: '查看海外战局，挑选出使地点',
                onClick: () => {
                  sound('scroll', props.playSfx);
                  setOverseasDrawerOpen(v => !v);
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '海外与使团'),
              h('span', { className: 'tm09-cmd-sub' }, overseasDrawerOpen ? '收起海外战局' : `万国战局 (${overseasRegions.length}域)`)
            )
          )
        )
      )
    );

    return h(React.Fragment, null, board, councilOpen && selected && h(DispatchCouncil, {
      key: selected.id, data, busy, garrison: selected, initialPost: currentPost,
      onIntent, onAttack: attack, portrait: generalPortraitUrl, onClose: () => setCouncilOpen(false),
    }));
  };
}
