import { actionPrice, meetingHint } from '../kernel/action-cost.mjs';
import {
  createPlayerIntent,
  audienceForSubject,
  formatDayPhase,
  formatSilverWan,
  formatLunarMonth,
  formatEraYearLabel,
  computePopularMorale,
} from './contracts.mjs';

/**
 * Layer 4a DSH Tavern Stage Seamless Lease Adapter (`presentation: 'stage'`)
 * Conforms strictly to DSH `plugin-api-ui.md`:
 * - In Warm Pavilion Audience mode, leases DSH Stage natively (`actors`, `hudNames`, `lines`, `input`)
 *   with a pure Song-Ming classical Chinese HUD bar using `--gal-ui-*` tokens.
 * - In full-screen Ink Map, Inner Scrolls & Emperor's Day modes, sets `overlay: true` cleanly.
 */

const STAGE_ADAPTER_HUD_CSS = `
.tm-stage-hud-root {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.tm-stage-strip {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  max-width: calc(100% - 28px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  pointer-events: auto;
  color: var(--gal-ui-ink, #f4ebd9);
  background: var(--gal-ui-surface, rgba(18, 15, 12, 0.90));
  backdrop-filter: blur(8px);
  border: 1px solid var(--gal-ui-line, rgba(206, 170, 98, 0.62));
  border-radius: var(--gal-ui-radius, 4px);
  box-shadow: var(--gal-ui-shadow, 0 8px 26px rgba(0,0,0,0.52));
  font: 13px/1.4 var(--gal-ui-font, "Noto Serif SC", "Songti SC", serif);
  letter-spacing: 0.06em;
}
.tm-stage-strip button, .tm-stage-strip select {
  font: inherit;
  pointer-events: auto;
  cursor: pointer;
  color: var(--gal-ui-ink, #f4ebd9);
  background: var(--gal-ui-surface-2, rgba(40, 33, 26, 0.92));
  border: 1px solid var(--gal-ui-line, rgba(206, 170, 98, 0.55));
  border-radius: var(--gal-ui-radius, 3px);
  padding: 5px 11px;
}
.tm-stage-strip button.accent {
  background: var(--gal-ui-accent, #9e221b);
  color: var(--gal-ui-accent-ink, #fff6ea);
  border-color: rgba(224, 186, 114, 0.7);
  font-weight: 700;
}
.tm-stage-overlay-full {
  position: absolute;
  inset: 0;
  pointer-events: auto;
  overflow: hidden;
}
`;

export function createStageBridge({ React, renderFullChronicle }) {
  const h = React.createElement;

  const clientStageModeByGame = new Map();
  const audienceTargetByGame = new Map();
  const readingAudience = new Set();

  function getClientMode(gameId, data) {
    if (data?.chapter || data?.meta?.turnPhase === 'setup') return 'overlay_chronicle';
    return clientStageModeByGame.get(gameId) || 'overlay_chronicle';
  }

  function scene(props) {
    const { gameId, data, advance, invalidate } = props;
    if (!data) return null;

    const mode = getClientMode(gameId, data);
    const ministers = Object.values(data.courtView?.ministers || {});
    const targetId = audienceTargetByGame.get(gameId) || ministers[0]?.id;
    const targetMinister = data.courtView?.ministers?.[targetId] || ministers[0];
    const allLines = data.stageView?.lines || [];
    const visibleLines = mode === 'overlay_chronicle' ? allLines : audienceForSubject(allLines, targetMinister);
    const lines = visibleLines.map(l => ({
      id: String(l.id),
      speaker: l.speaker || undefined,
      text: l.text,
      emotion: l.emotion || undefined,
    }));
    if (mode === 'native_stage_audience' && props.progress?.kind === 'reply') {
      const live = props.progress.lines.find(line => line.speaker === targetMinister?.name && line.text);
      if (live) lines.push({ id: 'live-' + targetMinister.id, speaker: live.speaker, text: live.text });
    }
    if (mode === 'overlay_chronicle') {
      return {
        hudNames: data.stageView?.castNames || [],
        lines,
        overlay: true,
      };
    }

    const actors = targetMinister ? [{ name: targetMinister.name, focus: true }] : [];
    return {
      actors,
      hudNames: data.stageView?.castNames || [],
      lines,
      menu: [
        {
          id: 'open-ink-map',
          label: '结束召对',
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
            submitLabel: actionPrice({ kind: 'AUDIENCE_SPEAK', payload: { subjectId: targetMinister.id } }, data.emperorView).renew
              ? '确认续谈 · 1 点' : '宣谕垂询',
            async onSubmit(text) {
              if (!String(text || '').trim()) return false;
              return advance({
                ...createPlayerIntent('AUDIENCE_SPEAK', { subjectKind: 'minister', subjectId: targetMinister.id, text,
                  renew: actionPrice({ kind: 'AUDIENCE_SPEAK', payload: { subjectId: targetMinister.id } }, data.emperorView).renew }),
                checkpoint: true,
              });
            },
          }
        : undefined,
    };
  }

  function StageHud(props) {
    const { gameId, data, busy, invalidate, GameControls } = props;
    if (!data) return null;
    const mode = getClientMode(gameId, data);
    const ministers = Object.values(data.courtView?.ministers || {});
    const target = data.courtView?.ministers?.[audienceTargetByGame.get(gameId)] || ministers[0];
    const targetId = target?.id || '';
    const answer = target && audienceForSubject(data.stageView?.lines || [], target).at(-1);

    if (mode === 'overlay_chronicle') {
      return h(
        'div',
        { className: 'tm-stage-hud-root' },
        h('style', null, STAGE_ADAPTER_HUD_CSS),
        h(
          'div',
          { className: 'tm-stage-overlay-full' },
          renderFullChronicle({
            ...props,
            page: true,
            initialAudienceTarget: readingAudience.has(gameId) ? targetId : null,
            onEnterNativeStage(focus) {
              readingAudience.delete(gameId);
              if (focus?.subjectId && focus.subjectKind === 'minister') {
                audienceTargetByGame.set(gameId, focus.subjectId);
              }
              clientStageModeByGame.set(gameId, 'native_stage_audience');
              invalidate?.();
            },
          })
        )
      );
    }

    const cal = data.calendar || {};
    const morale = computePopularMorale(data.strataView?.psiEstimate);
    const dayPhaseShort =
      data.emperorView?.dayPhaseShortLabel || formatDayPhase(data.emperorView?.dayPhase).shortLabel;
    return h(
      'div',
      { className: 'tm-stage-hud-root' },
      h('style', null, STAGE_ADAPTER_HUD_CSS),
      h(
        'div',
        { className: 'tm-stage-strip', role: 'region', 'aria-label': '文华殿暖阁召对' },
        h(
          'strong',
          null,
          `${cal.dynastyName || '大明'} · ${cal.eraName || '崇祯'}${formatEraYearLabel(cal.eraYear)}·${formatLunarMonth(cal.month)}（${dayPhaseShort}）`
        ),
        h('span', null, `${formatSilverWan(data.fiscalView?.treasuryReported)} · 民心 ${morale} · 精力 ${data.emperorView.energy} · ${meetingHint({ kind: 'AUDIENCE_SPEAK', payload: { subjectId: targetId } }, data.emperorView)}`),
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
          '结束召对'
        ),
        h(
          'button',
          {
            type: 'button',
            disabled: busy,
            onClick: () => {
              readingAudience.add(gameId);
              clientStageModeByGame.set(gameId, 'overlay_chronicle');
              invalidate?.();
            },
          },
          answer?.suggestion && !answer.adopted ? '核对提议与用度' : '查阅暖阁答复'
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
