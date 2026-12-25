import { V4_SCREENS, createPlayerIntent, formatSilverWan } from './contracts.mjs';

/**
 * Layer 4a DSH Tavern Stage Seamless Lease Adapter (`presentation: 'stage'`)
 * Conforms strictly to DSH `plugin-api-ui.md`:
 * - When the Emperor enters `07_wenhua_pavilion_stage` (Warm Pavilion Audience), borrows DSH Stage
 *    natively (`actors`, `hudNames`, `lines`, `input`) with a `--gal-ui-*` token-compliant HUD bar!
 * - When viewing the Full-Screen Ink Map or Strategy Workspaces while Stage is enabled, sets `overlay: true`
 *   so the full-screen Song-Ming Ink-Wash Chronicle renders cleanly without colliding with Stage chrome.
 */

const STAGE_HUD_CSS = `
.tm-stage-hud-root {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.tm-stage-strip {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 24px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  pointer-events: auto;
  color: var(--gal-ui-ink, #f4ebd9);
  background: var(--gal-ui-surface, rgba(22, 19, 16, 0.88));
  border: 1px solid var(--gal-ui-line, rgba(184, 149, 79, 0.5));
  border-radius: var(--gal-ui-radius, 6px);
  box-shadow: var(--gal-ui-shadow, 0 8px 24px rgba(0,0,0,0.45));
  font: 13px/1.4 var(--gal-ui-font, serif);
}
.tm-stage-strip button, .tm-stage-strip select {
  font: inherit;
  pointer-events: auto;
  cursor: pointer;
  color: var(--gal-ui-ink, #f4ebd9);
  background: var(--gal-ui-surface-2, rgba(45, 38, 30, 0.9));
  border: 1px solid var(--gal-ui-line, rgba(184, 149, 79, 0.5));
  border-radius: var(--gal-ui-radius, 4px);
  padding: 5px 10px;
}
.tm-stage-strip button.accent {
  background: var(--gal-ui-accent, #9e221b);
  color: var(--gal-ui-accent-ink, #fff6ea);
  border-color: var(--gal-ui-accent, #9e221b);
  font-weight: 700;
}
.tm-stage-overlay-full {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  overflow: auto;
}
`;

export function createStageBridge({ React, renderFullChronicle }) {
  const h = React.createElement;

  // Per-game client-local UI mode when running inside DSH Stage: 'overlay_chronicle' | 'native_stage_audience'
  const clientStageModeByGame = new Map();
  const audienceTargetByGame = new Map();

  function getClientMode(gameId, data) {
    if (data?.meta?.turnPhase === 'setup') return 'overlay_chronicle';
    return clientStageModeByGame.get(gameId) || 'overlay_chronicle';
  }

  function scene(props) {
    const { gameId, data, advance, invalidate } = props;
    if (!data) return null;

    const mode = getClientMode(gameId, data);
    const lines = (data.stageView?.lines || []).map(l => ({
      id: String(l.id),
      speaker: l.speaker || undefined,
      text: l.text,
      emotion: l.emotion || undefined,
    }));
    const ministers = Object.values(data.courtView?.ministers || {});
    const targetId = audienceTargetByGame.get(gameId) || ministers[0]?.id;
    const targetMinister = data.courtView?.ministers?.[targetId] || ministers[0];

    if (mode === 'overlay_chronicle') {
      return {
        hudNames: data.stageView?.castNames || [],
        lines,
        overlay: true,
      };
    }

    // Native DSH Stage Warm-Pavilion Audience scene
    const actors = targetMinister ? [{ name: targetMinister.name, focus: true }] : [];
    return {
      actors,
      hudNames: data.stageView?.castNames || [],
      lines,
      menu: [
        {
          id: 'open-ink-map',
          label: '展开十卷山河舆图',
          onSelect() {
            clientStageModeByGame.set(gameId, 'overlay_chronicle');
            invalidate?.();
          },
        },
      ],
      input: targetMinister
        ? {
            key: `audience:${gameId}:${data.meta.turn}:${targetMinister.id}`,
            placeholder: `向 ${targetMinister.name}（${targetMinister.officeTitle}）垂询军国方略…`,
            submitLabel: '宣谕垂询',
            async onSubmit(text) {
              if (!String(text || '').trim()) return false;
              return await advance(
                createPlayerIntent('AUDIENCE_SPEAK', {
                  subjectKind: 'minister',
                  subjectId: targetMinister.id,
                  text,
                })
              );
            },
          }
        : undefined,
    };
  }

  function StageHud(props) {
    const { gameId, data, busy, advance, invalidate, GameControls } = props;
    const mode = getClientMode(gameId, data);
    const ministers = Object.values(data.courtView?.ministers || {});
    const targetId = audienceTargetByGame.get(gameId) || ministers[0]?.id || '';

    if (mode === 'overlay_chronicle') {
      return h(
        'div',
        { className: 'tm-stage-hud-root' },
        h('style', null, STAGE_HUD_CSS),
        h(
          'div',
          { className: 'tm-stage-overlay-full' },
          renderFullChronicle({
            ...props,
            page: true,
            onEnterNativeStage() {
              clientStageModeByGame.set(gameId, 'native_stage_audience');
              invalidate?.();
            },
          })
        )
      );
    }

    const cal = data.calendar;
    return h(
      'div',
      { className: 'tm-stage-hud-root' },
      h('style', null, STAGE_HUD_CSS),
      h(
        'div',
        { className: 'tm-stage-strip', role: 'region', 'aria-label': '天命山河 · 暖阁舞台召对' },
        h('strong', null, `${cal.dynastyName}·${cal.eraName}${cal.eraYear}年${cal.month}月`),
        h('span', null, `太仓奏报 ${formatSilverWan(data.fiscalView.treasuryReported)}`),
        h(
          'select',
          {
            value: targetId,
            'aria-label': '切换召见大臣',
            onChange: e => {
              audienceTargetByGame.set(gameId, e.target.value);
              invalidate?.();
            },
          },
          ministers.map(m => h('option', { key: m.id, value: m.id }, `召见：${m.name}（${m.officeTitle}）`))
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'accent',
            onClick: () => {
              clientStageModeByGame.set(gameId, 'overlay_chronicle');
              invalidate?.();
            },
          },
          '展开山河舆图与十卷朝政'
        ),
        h(
          'button',
          {
            type: 'button',
            disabled: busy,
            onClick: () => advance(createPlayerIntent('END_MONTH')),
          },
          '推进下月'
        ),
        typeof GameControls === 'function' ? h(GameControls) : null
      )
    );
  }

  return Object.freeze({
    scene,
    hud: StageHud,
  });
}
