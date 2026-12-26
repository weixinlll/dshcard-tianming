import { createDispatchCouncil } from '../components/dispatch-council.mjs';
import { V4_SCREENS, createPlayerIntent } from '../contracts.mjs';
import {
  warLayout,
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
    const { towns, pins, mode, projection } = warLayout(data.meta.scenarioId, garrisons);
    const song = mode === 'song_1140';
    const mapTitle = song ? '江淮军略 · 三路自由调度' : mode === 'ming_1582' ? '九边军略 · 九镇自由调度' : '九边军略 · 三大战区自由调度';
    const polities = Object.values(dip.polities || {});

    const [selectedGarrisonId, setSelectedGarrisonId] = React.useState(
      focus?.garrisonId || garrisons[0]?.id || 'liaodong'
    );
    const [overseasDrawerOpen, setOverseasDrawerOpen] = React.useState(Boolean(focus?.overseasFilter));
    const [overseasFilter, setOverseasFilter] = React.useState(focus?.overseasFilter || 'all');

    // Smooth Pan & Zoom state + refs for the War Map
    const warViewportRef = React.useRef(null);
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
      setWarZoom(nextZoom);
      setWarPan(nextPan);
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
      warDragRef.current = {
        active: true,
        pointerId: e.pointerId ?? 1,
        startX: e.clientX ?? 0,
        startY: e.clientY ?? 0,
        originX: warPanRef.current.x,
        originY: warPanRef.current.y,
        moved: 0,
      };
      setSmoothZoom(false);
    };

    const handleWarPointerMove = e => {
      const d = warDragRef.current;
      if (!d.active) return;
      const dx = (e.clientX ?? 0) - d.startX;
      const dy = (e.clientY ?? 0) - d.startY;
      const dist = Math.hypot(dx, dy);
      if (dist > d.moved) d.moved = dist;
      if (dist >= 6 && !isPanning) setIsPanning(true);
      const bounds = computeWarBounds(warZoomRef.current);
      const nextPan = {
        x: Math.max(-bounds.maxX, Math.min(bounds.maxX, d.originX + dx)),
        y: Math.max(-bounds.maxY, Math.min(bounds.maxY, d.originY + dy)),
      };
      warPanRef.current = nextPan;
      setWarPan(nextPan);
    };

    const finishWarDrag = () => {
      if (!warDragRef.current.active) return;
      warDragRef.current.active = false;
      warDragRef.current.pointerId = null;
      setIsPanning(false);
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
    const generalPortraitUrl = assetUrl(selected?.front?.sprite || 'portrait_war_general.jpg', props.resolveAssetUrl);
    const frontierCanvasRef = React.useRef(null);

    React.useEffect(() => {
      const el = frontierCanvasRef.current;
      if (!el || typeof document === 'undefined') return;
      if (el.width !== 1600 || el.height !== 900) {
        el.width = 1600;
        el.height = 900;
      }
      const ctx = el.getContext('2d');
      if (!ctx) return;
      const W = 1600;
      const H = 900;
      const paper = ctx.createLinearGradient(0, 0, W, H);
      paper.addColorStop(0, '#D9C79B');
      paper.addColorStop(0.5, '#BDA879');
      paper.addColorStop(1, '#9F8A61');
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(73, 51, 29, 0.18)';
      ctx.lineWidth = 1;
      for (let x = 40; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 40; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      const points = towns.map(t => ({ x: (Number(t.left) / 100) * W, y: (Number(t.top) / 100) * H }));
      const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
      ctx.strokeStyle = 'rgba(66, 51, 33, 0.62)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      for (let i = 1; i < sorted.length; i += 1) {
        const a = sorted[i - 1]; const b = sorted[i];
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 42, b.x, b.y); ctx.stroke();
      }
      ctx.setLineDash([]);
      const zoneColors = ['#6D231B', '#986A22', '#2B6254'];
      garrisons.forEach((g, i) => {
        const zonePosts = towns.filter(t => t.id === g.id); if (!zonePosts.length) return;
        const avgX = zonePosts.reduce((sum, t) => sum + Number(t.left), 0) / zonePosts.length / 100 * W;
        const avgY = zonePosts.reduce((sum, t) => sum + Number(t.top), 0) / zonePosts.length / 100 * H;
        ctx.fillStyle = zoneColors[i % zoneColors.length]; ctx.globalAlpha = 0.09;
        ctx.beginPath(); ctx.arc(avgX, avgY, 150, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      });
      ctx.fillStyle = 'rgba(55, 39, 23, 0.72)'; ctx.font = '700 22px Microsoft YaHei, sans-serif';
      ctx.fillText(song ? '江淮三路 · 自由军略盘' : '九边九镇 · 自由军略盘', 46, 58);
      ctx.font = '500 14px Microsoft YaHei, sans-serif'; ctx.fillStyle = 'rgba(55, 39, 23, 0.58)';
      ctx.fillText('拖拽移动 · 滚轮缩放 · 点击任一军镇召将', 48, 84);
    }, [mode, towns, garrisons]);    const canalPct = Math.round((mil.canalIntegrity || 0.8) * 100);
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
            : `预估胜率 ${combatStats.winChance}%（我军战力 ${combatStats.ourPower} vs 敌军战力 ${combatStats.enemyPower}）`);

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

    function WoodChessSvg({ active }) {
      return h(
        'svg',
        { className: 'tm09-chess-piece', viewBox: '0 0 38 50', 'aria-hidden': 'true' },
        h(
          'defs',
          null,
          h(
            'radialGradient',
            { id: active ? 'tm09-cp-head-a' : 'tm09-cp-head-n', cx: '34%', cy: '30%', r: '68%' },
            h('stop', { offset: '0%', stopColor: active ? '#CE3B2E' : '#6A513A' }),
            h('stop', { offset: '62%', stopColor: active ? '#8E1D15' : '#3E2D1F' }),
            h('stop', { offset: '100%', stopColor: active ? '#560E09' : '#231810' })
          )
        ),
        h('ellipse', { cx: 19, cy: 44.5, rx: 13.5, ry: 4.4, fill: active ? '#7A1811' : '#261C13', stroke: active ? '#F2CE7E' : '#96784B', strokeWidth: 1.4 }),
        h('path', {
          d: 'M 10.5 42.5 L 13.5 23 L 24.5 23 L 27.5 42.5 Z',
          fill: active ? '#661510' : '#37291C',
          stroke: active ? '#E8C272' : '#927449',
          strokeWidth: 1.3,
        }),
        h('ellipse', { cx: 19, cy: 23, rx: 6.4, ry: 2.1, fill: active ? '#D7AE5A' : '#8A6F46', opacity: 0.82 }),
        h('circle', {
          cx: 19,
          cy: 13.5,
          r: 9.2,
          fill: `url(#${active ? 'tm09-cp-head-a' : 'tm09-cp-head-n'})`,
          stroke: active ? '#F5D993' : '#AE8E5B',
          strokeWidth: 1.5,
        }),
        h(
          'text',
          {
            x: 19,
            y: 14.3,
            textAnchor: 'middle',
            dominantBaseline: 'central',
            fontSize: 9.5,
            fontWeight: 700,
            fill: active ? '#FCECC2' : '#E2CCA0',
            fontFamily: 'var(--tm-ui-font, "Microsoft YaHei UI", "Noto Sans SC", "PingFang SC", sans-serif)',
          },
          active ? '帅' : '镇'
        )
      );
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

    return h(
      'section',
      {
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
      councilOpen && selected && h(DispatchCouncil, {
        key: selected.id, data, busy, garrison: selected, initialPost: chosenPost, onIntent, portrait: generalPortraitUrl, onClose: () => setCouncilOpen(false),
      }),

      // Full-bleed Smooth Pan & Zoom Transformed Layer (canvas + auras + arrows + canal badge + chess pieces in 100% pixel-perfect sync!)
      h(
        'div',
        { className: 'tm09-viewport' },
        h(
          'div',
          {
            className: 'tm09-panzoom-layer' + (smoothZoom ? ' smooth' : ''),
            style: {
              transform: `translate3d(${warPan.x.toFixed(1)}px, ${warPan.y.toFixed(1)}px, 0) scale(${warZoom})`,
              transformOrigin: 'center center',
            },
          },
          h('canvas', {
            ref: frontierCanvasRef,
            width: 1600,
            height: 900,
            className: 'tm-v4-bg-plate',
            'data-wms-pure-code': 'true',
            'data-wms-map-mode': 'frontier',
            style: { width: '100%', height: '100%', display: 'block', pointerEvents: 'none' },
            'aria-hidden': 'true',
          }),

          // Grand Canal Label right along the golden dotted supply line
          h('div', { className: 'tm09-canal-badge' }, `漕运粮道 ${canalPct}%`),

          // Live Dynamic Garrison Supply Aura + Animated Grand Canal Grain Fleet (100% pure code SVG!)
          h(
            'svg',
            {
              viewBox: '0 0 100 100',
              preserveAspectRatio: 'none',
              style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 7 },
              'aria-hidden': 'true',
            },
            h(
              'defs',
              null,
              h('radialGradient', { id: 'tm09-aura-red' }, h('stop', { offset: '0%', stopColor: '#A8261C', stopOpacity: '0.38' }), h('stop', { offset: '55%', stopColor: '#A8261C', stopOpacity: '0.14' }), h('stop', { offset: '100%', stopColor: '#A8261C', stopOpacity: '0' })),
              h('radialGradient', { id: 'tm09-aura-amber' }, h('stop', { offset: '0%', stopColor: '#C49430', stopOpacity: '0.34' }), h('stop', { offset: '55%', stopColor: '#C49430', stopOpacity: '0.12' }), h('stop', { offset: '100%', stopColor: '#C49430', stopOpacity: '0' })),
              h('radialGradient', { id: 'tm09-aura-jade' }, h('stop', { offset: '0%', stopColor: '#2A7260', stopOpacity: '0.30' }), h('stop', { offset: '55%', stopColor: '#2A7260', stopOpacity: '0.11' }), h('stop', { offset: '100%', stopColor: '#2A7260', stopOpacity: '0' }))
            ),
            garrisons.map(g => {
              const pin = pins[g.id];
              if (!pin) return null;
              const critical = g.arrearsMonths >= 3 || g.morale < 50;
              const low = !critical && g.supplyDays < 35;
              const col = critical ? 'url(#tm09-aura-red)' : low ? 'url(#tm09-aura-amber)' : 'url(#tm09-aura-jade)';
              return h(
                'g',
                { key: `aura-${g.id}` },
                h('circle', { cx: pin.x, cy: pin.y, r: critical ? 11.5 : 9.2, fill: col }),
                critical
                  ? h(
                      'circle',
                      { cx: pin.x, cy: pin.y, r: 2.2, fill: 'none', stroke: 'rgba(176, 38, 28, 0.72)', strokeWidth: 0.35 },
                      h('animate', { attributeName: 'r', values: '2.2;7.8', dur: '2.8s', repeatCount: 'indefinite' }),
                      h('animate', { attributeName: 'opacity', values: '0.8;0', dur: '2.8s', repeatCount: 'indefinite' })
                    )
                  : null
              );
            }),
            (() => {
              const routeNames = song ? ['襄阳', '镇江', '顺昌', '郾城'] : ['山西', '宣府', '蓟州', '辽东'];
              const route = routeNames.map(name => {
                const town = towns.find(item => item.name === name);
                return [Number(town?.x || 50), Number(town?.y || 50)];
              });
              const [c0, c1, c2, c3] = route;
              const canalPath = 'M ' + c0[0].toFixed(2) + ' ' + c0[1].toFixed(2) + ' L ' + c1[0].toFixed(2) + ' ' + c1[1].toFixed(2) + ' L ' + c2[0].toFixed(2) + ' ' + c2[1].toFixed(2) + ' L ' + c3[0].toFixed(2) + ' ' + c3[1].toFixed(2);
              return h(
                'g',
                null,
                h('path', { d: 'M -1.1 0.3 L 1.2 0 L -1.1 -0.7 Z', fill: '#F4CE72', stroke: '#6E4612', strokeWidth: 0.16 }),
                h('animateMotion', { dur: '9s', repeatCount: 'indefinite', rotate: 'auto', path: canalPath })
              );
            })()
          ),

          // Dynamic Live War-Front Arrows (drawn strictly when real hostility/active conflict exists)
          (() => {
            const hostilePolities = polities.filter(p => Number(p.hostility || 0) >= 80 && !Number(p.truceMonths || 0));
            const activeGarrison = garrisons.find(g => g.id === 'liaodong');
            const showLiaodongIncursion =
              hostilePolities.some(p => String(p.id).includes('jin') || String(p.name).includes('后金') || Number(p.hostility) >= 88) &&
              activeGarrison &&
              activeGarrison.morale < 65;
            if (!showLiaodongIncursion) return null;
            const attackNames = song ? ['襄阳', '郾城', '颍昌'] : ['开原', '辽东', '蓟州'];
            const pointFor = name => { const town = towns.find(item => item.name === name); return [Number(town?.x || 50), Number(town?.y || 50)]; };
            const pFrom = pointFor(attackNames[0]);
            const pCtrl = pointFor(attackNames[1]);
            const pTo = pointFor(attackNames[2]);
            return h(
              'svg',
              {
                viewBox: '0 0 100 100',
                preserveAspectRatio: 'none',
                style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 8 },
                'aria-hidden': 'true',
              },
              h('path', {
                d: `M ${pFrom[0]} ${pFrom[1]} Q ${pCtrl[0]} ${pCtrl[1]} ${pTo[0]} ${pTo[1]}`,
                fill: 'none',
                stroke: 'rgba(138, 30, 22, 0.34)',
                strokeWidth: 0.56,
                strokeDasharray: '1.8 1.2',
              }),
              h('circle', { cx: pTo[0], cy: pTo[1], r: 0.78, fill: 'rgba(154, 34, 24, 0.48)' })
            );
          })(),

          h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true,
            style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' } },
            towns.map(t => h('g', { key: t.name, stroke: '#71351e' },
              h('line', { x1: t.x, y1: t.y, x2: t.left, y2: t.top, strokeWidth: 0.13 }),
              h('circle', { cx: t.x, cy: t.y, r: 0.38, strokeWidth: 0.12, fill: '#fae6ab' })))),
          towns.map(town => {
            const g = mil.garrisons[town.id];
            if (!g) return null;
            const active = selected?.id === g.id && town.post === (chosenPost || g.front.posts[0]);
            const ordered = g.front.disposition && (g.orders.post === town.post || (town.name === '辽东' && g.orders.post === '锦州'));
            return h('button', {
              key: town.name, type: 'button', 'data-war-no-drag': 'true',
              className: 'tm09-garrison-pin' + (active ? ' selected' : ''),
              title: g.name + ' · ' + town.post + ' · 点此召将',
              style: { left: town.left + '%', top: town.top + '%', transform: 'translate(-50%,-50%) scale(' + pinInvScale + ')' },
              onClick: () => {
                sound('click', props.playSfx);
                setSelectedGarrisonId(g.id);
                setChosenPost(town.post);
                setCouncilOpen(true);
              },
            }, h(WoodChessSvg, { active }),
            h('span', { className: 'tm09-pin-label' }, town.name + (ordered ? ' · ' + g.orders.label : '')),
            h('span', { className: 'tm09-pin-state' }, g.front.truce ? '休兵' : g.enemyPressure >= 75 ? '敌骑将至' : '敌压 ' + g.enemyPressure));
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
              `战事 · ${selected.name}${selected.equippedCannons ? (song ? '（床弩列装）' : '（重炮列装）') : ''} ｜ 欠饷 ${selected.arrearsMonths} 月 ｜ 存粮 ${selected.supplyDays} 日 ｜ 守军 ${(selected.troops / 10000).toFixed(1)} 万${
                deliveries.length > 0 ? ` ｜ 本镇在途军粮 ${deliveries.length} 批` : ''
              }`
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
              const isCritical = g.arrearsMonths >= 3 || g.supplyDays < 25 || g.morale < 50;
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
                isCritical ? h('span', { className: 'tm09-zone-dot', 'aria-hidden': 'true' }) : null,
                h('span', null, pin?.short || g.name)
              );
            })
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
            disabled: busy,
            onClick: () => {
              onIntent(
                createPlayerIntent('EXECUTE_OPS', {
                  ops: [{ type: 'SET_SEA_BAN_POLICY', policy: seaOpen ? 'strict' : 'licensed_trade' }],
                }),
                { sfx: 'scroll' }
              );
            },
          },
          seaOpen ? (song ? '泉州通舶（点改严禁）' : '月港开海纳银（点改严禁）') : '海禁严守（点准开海）'
        )
      ),

      // Expanded Left Theater Military Intelligence Card (战区军情与主动出击胜率预估)
      selected
        ? h(
            'aside',
            { className: 'tm09-intel-card', key: selected.id, 'data-war-no-drag': 'true', 'aria-label': `${selected.name}战区军情总览` },
            h('button', {
              type: 'button', className: 'tm09-cmd-btn hero', disabled: busy, style: { width: '100%', marginBottom: '7px' },
              onClick: () => setCouncilOpen(true),
            }, h('strong', null, '召将问策 · 下军令'), h('small', null, front?.disposition ? selected.orders.post + '已令' + selected.orders.label : '守城 · 屯田 · 探哨')),
            selected.id === 'liaodong' && joseon && h('button', {
              type: 'button', className: 'tm09-region-btn explore', disabled: busy,
              style: { width: '100%', fontSize: '13px', marginBottom: '6px', padding: '7px 0' },
              onClick: () => openEmbassy('joseon', embassy?.missionKind ||
                (joseon.warState === 'at_war' || front?.allyMonths ? 'ally' : 'urgent_aid'), true),
            }, (song ? '高丽使臣 · ' : '朝鲜使臣 · ') + aid + ' ›'),
            (selected.lastReport || front?.block) && h('p', { style: { color: '#ffe0a4', lineHeight: 1.5, margin: '3px 0 8px', fontSize: 13 } },
              [front?.block, selected.lastReport].filter(Boolean).join(' · ')),
            h(
              'div',
              { className: 'tm09-intel-head' },
              h(
                'div',
                { className: 'tm09-intel-portrait' },
                generalPortraitUrl
                  ? h('img', { src: generalPortraitUrl, alt: pins[selected.id]?.commanderTitle || '边镇总兵' })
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

            h(
              'div',
              { className: 'tm09-kpi-pair' },
              h(
                'div',
                { className: 'tm09-kpi-box' },
                h('span', { className: 'tm09-kpi-label' }, '驻军兵力'),
                h('span', { className: 'tm09-kpi-val' }, `${(selected.troops / 10000).toFixed(1)} 万`)
              ),
              h(
                'div',
                { className: 'tm09-kpi-box' },
                h('span', { className: 'tm09-kpi-label' }, '存粮天数'),
                h(
                  'span',
                  {
                    className:
                      'tm09-kpi-val' +
                      (selected.supplyDays < 15 ? ' danger' : selected.supplyDays < 30 ? ' warn' : ''),
                  },
                  `${selected.supplyDays} 日`
                ),
                deliveries.length > 0 && h('small', { style: { color: '#ffdf97' } },
                  deliveries.map(item => item.monthsRemaining + ' 月后增 ' + item.supplyDaysGain + ' 日').join('、'))
              )
            ),

            h(
              'div',
              { className: 'tm09-equip-row' },
              h(
                'div',
                { className: 'tm09-equip-left' },
                h('span', { className: 'tm09-kpi-label' }, '武器装备'),
                h('span', { className: 'tm09-equip-name' }, `Lv.${combatStats.equipLvl} ${combatStats.equipName}`)
              ),
              h(
                'div',
                { className: 'tm09-equip-pips', title: '最高可升至 Lv.4 天威精锐营' },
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
              { className: 'tm09-bars-col' },
              h(
                'div',
                { className: 'tm09-bar-item' },
                h('div', { className: 'tm09-bar-head' }, h('span', null, '军伍训练'), h('strong', null, `${combatStats.training} / 100`)),
                h('div', { className: 'tm09-bar-track' }, h('div', { className: 'tm09-bar-fill gold', style: { width: `${combatStats.training}%` } }))
              ),
              h(
                'div',
                { className: 'tm09-bar-item' },
                h('div', { className: 'tm09-bar-head' }, h('span', null, '三军士气'), h('strong', null, `${selected.morale} / 100`)),
                h(
                  'div',
                  { className: 'tm09-bar-track' },
                  h('div', {
                    className:
                      'tm09-bar-fill ' + (selected.morale >= 60 ? 'jade' : selected.morale >= 40 ? 'gold' : 'crimson'),
                    style: { width: `${Math.max(0, Math.min(100, selected.morale))}%` },
                  })
                )
              ),
              h(
                'div',
                { className: 'tm09-bar-item' },
                h('div', { className: 'tm09-bar-head' }, h('span', null, '敌军威胁'), h('strong', { style: { color: '#FF988D' } }, `敌压 ${combatStats.enemyPressure}`)),
                h('div', { className: 'tm09-bar-track' }, h('div', { className: 'tm09-bar-fill crimson', style: { width: `${combatStats.enemyPressure}%` } }))
              )
            ),

            h(
              'div',
              { className: `tm09-forecast-box ${combatStats.winTone}` },
              h(
                'div',
                { className: 'tm09-forecast-top' },
                h('span', { className: 'tm09-forecast-title' }, '⚔ 预估主动出击胜率'),
                h('span', { className: `tm09-forecast-pct ${combatStats.winTone}` }, `${combatStats.winChance}%`)
              ),
              h('div', { className: 'tm09-forecast-power' }, `我军战力 ${combatStats.ourPower} vs 敌军战力 ${combatStats.enemyPower}`),
              h('div', { className: 'tm09-forecast-advice' }, front?.block || combatStats.advice)
            )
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
        // Group 1 — 强军扩兵
        h(
          'div',
          { className: 'tm09-cmd-group g-build' },
          h('div', { className: 'tm09-cmd-group-label' }, '强军扩兵'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !selected || selected.troops >= 300000,
                title: '花6万两·5万石，为当前军镇召募精兵 +1.5 万',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('RECRUIT_GARRISON_TROOPS', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '招兵扩军' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🪖 招兵扩军'),
              h('span', { className: 'tm09-cmd-sub' }, selected.troops >= 300000 ? '已满编' : '6万两·5万石 · 增兵' + Math.min(15000, 300000 - selected.troops))
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn build',
                disabled: busy || !selected || trained,
                title: '花 8 万两，训练升至 ' + trainingTarget + '，军心 +7，军械最高四级',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('TRAIN_EQUIP_GARRISON', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '练兵列装' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '🔥 练兵列装'),
              h('span', { className: 'tm09-cmd-sub' }, trained ? '已练成' : '8 万两 · 训练 ' + selected.training + ' → ' + trainingTarget)
            )
          )
        ),

        // Group 2 — 粮草后勤
        h(
          'div',
          { className: 'tm09-cmd-group g-supply' },
          h('div', { className: 'tm09-cmd-group-label' }, '粮草后勤'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !selected,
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
              h('span', { className: 'tm09-cmd-title' }, '🌾 紧急运粮'),
              h('span', { className: 'tm09-cmd-sub' }, '拨25万石 · 下月抵镇')
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || !selected || selected.morale >= 100,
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
              h('span', { className: 'tm09-cmd-title' }, '🥁 犒赏三军'),
              h('span', { className: 'tm09-cmd-sub' }, selected.morale >= 100 ? '军心已满' : '花4万两 · 军心+' + Math.min(8, 100 - selected.morale))
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn',
                disabled: busy || (mil.canalIntegrity || 0) >= 0.99,
                title: '发夫挑浚京杭漕运水道 (+12% 漕运完好率)',
                onClick: () => {
                  onIntent(
                    createPlayerIntent('EXECUTE_OPS', {
                      ops: [{ type: 'DREDGE_GRAND_CANAL' }],
                    }),
                    { sfx: 'scroll', sealText: '疏通漕运' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '⚓ 疏通漕运'),
              h('span', { className: 'tm09-cmd-sub' }, '运河+12%')
            )
          )
        ),

        // Group 3 — 战和决断
        h(
          'div',
          { className: 'tm09-cmd-group g-war' },
          h('div', { className: 'tm09-cmd-group-label' }, '战和决断'),
          h(
            'div',
            { className: 'tm09-cmd-group-btns' },
            h(
              'button',
              {
                type: 'button',
                className: 'tm09-cmd-btn hero',
                disabled: busy || !canLaunchOffensive,
                title: offensiveDisabledReason,
                onClick: () => {
                  onIntent(
                    createPlayerIntent('LAUNCH_GARRISON_OFFENSIVE', { garrisonId: selected.id }),
                    { sfx: 'drum', sealText: '挥师进攻' }
                  );
                },
              },
              h('span', { className: 'tm09-cmd-title' }, '⚔ 挥师进攻'),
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
              h('span', { className: 'tm09-cmd-title' }, '🕊 遣使议和'),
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
              h('span', { className: 'tm09-cmd-title' }, '⛵ 海外出征'),
              h('span', { className: 'tm09-cmd-sub' }, overseasDrawerOpen ? '收起海外战局' : `万国战局 (${overseasRegions.length}域)`)
            )
          )
        )
      )
    );
  };
}
