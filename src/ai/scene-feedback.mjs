import { asksForContribution, fiscalCounsel, fiscalTopic } from './fiscal-dialogue.mjs';
import { inDisguise } from './incognito.mjs';
import { publicChanges } from './reign-journal.mjs';

// A conversational turn can affect the two people involved. State orders require a separate decision.
export function personalEffects(step, words, state) {
  const person = step.scene.partner;
  const received = asksForContribution(words) && !/恕难|无力|不愿|不能|拿不出|待筹|未曾/.test(step.scene.npcSpeech);
  return (step.safeOps || step.openingSafeOps || []).flatMap(op => {
    if (op.type === 'APPLY_EMPEROR_DELTA') return [op];
    if (op.type === 'APPLY_HAREM_TWIST' && state.harem.consorts[person.id]) {
      return [{ ...op, consortId: person.id }];
    }
    if (op.type === 'APPLY_FISCAL_OUTCOME' && received) {
      const treasuryDelta = Math.max(0, op.treasuryDelta || 0);
      const innerTreasuryDelta = Math.max(0, op.innerTreasuryDelta || 0);
      if (treasuryDelta || innerTreasuryDelta) {
        return [{ type: op.type, treasuryDelta, innerTreasuryDelta, reason: person.name + '进献银两' }];
      }
    }
    return [];
  });
}

export function sceneFeedback({ before, after, scene, view, words, memorial }) {
  const previous = before.emperor.activeScene;
  const person = scene.partner;
  const effects = publicChanges(before, after, false);
  if (previous?.id === scene.id) {
    for (const [key, label] of [['trust', '信任'], ['fear', '戒心']]) {
      const delta = scene[key] - previous[key];
      if (delta) effects.push(person.name + label + (delta > 0 ? ' +' : ' ') + delta);
    }
    if (!effects.length) effects.push('已记住本次问话');
  }
  if (memorial) effects.push('新折待批 · ' + memorial.title);
  scene.worldEffectsSummary = effects;
  scene.cumulativeEffects = [...(previous?.cumulativeEffects || []), ...effects].slice(-12);
  const last = scene.history?.at(-1);
  if (last) last.effects = effects;

  const ops = [{ type: 'SET_ACTIVE_AI_SCENE', scene }];
  scene.counselLineId = null;
  if (person.kind !== 'minister' || inDisguise(scene.venueId, person) || !fiscalTopic(words) || asksForContribution(words)) return ops;
  const suggestion = fiscalCounsel(view, words);
  if (!suggestion) return ops;
  // Reuse the one-time, server-owned proposal and its adoption guard from private audiences.
  const seq = (before.chronicle.nextLineSeq || 0) + 1;
  scene.counselLineId = 'counsel_' + before.meta.turn + '_' + seq;
  ops.push({
    type: 'RECORD_AUDIENCE_LINE', lineId: scene.counselLineId, speaker: person.name, subjectId: person.id,
    dialogueRole: 'reply', source: scene.source, text: scene.npcSpeech, suggestion,
  });
  return ops;
}
