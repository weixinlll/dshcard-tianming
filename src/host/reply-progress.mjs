// DSH delivers the complete text so far on every onText call, including corrections.
export function replyProgress(publishProgress, signal) {
  const lines = new Map();
  return args => {
    const forward = args?.onText;
    const speaker = args?.speaker;
    if (!speaker || args.track !== 'writer' || typeof publishProgress !== 'function') return forward;
    const key = args.id;
    const update = value => {
      if (signal?.aborted) return;
      const text = String(value ?? '').trimStart().split(/【拟议|<think/i, 1)[0];
      // Only the speaker's visible prose belongs on stage. Structured replies are shown after parsing.
      if (/^[`[{<]/.test(text)) return;
      if (lines.get(key)?.text === text) return;
      lines.set(key, { speaker, text: text.slice(-4200) });
      publishProgress({ kind: 'reply', lines: [...lines.values()].slice(-3) });
    };
    update('');
    return text => {
      forward?.(text);
      update(text);
    };
  };
}
