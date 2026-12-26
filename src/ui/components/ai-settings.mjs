import { V4_NARRATIVE_STYLES, V4_PROSE_LENGTHS, createPlayerIntent } from '../contracts.mjs';

export function createAiSettings(React, ImperialScrollModal) {
  const h = React.createElement;
  return function AiSettings({ busy, data, sendIntent, hostAiCatalog, aiCatalogLoading, onClose, error }) {
    const config = data.emperorView.aiConfig || {};
    const [patch, setPatch] = React.useState({});
    const value = { ...config, ...patch };
    const change = fields => setPatch(prev => ({ ...prev, ...fields }));
    const models = (hostAiCatalog?.modelCatalog || []).flatMap(group =>
      group.models.map(m => ({
        id: JSON.stringify([group.provider, m.id]),
        label: (group.providerName || group.provider) + ' · ' + (m.name || m.id),
      })));
    const select = (title, current, options, onPick) => h('label', { className: 'tm-ai-field' },
      title, h('select', { value: current, onChange: e => onPick(e.target.value) },
        options.map(opt => h('option', { key: opt.id, value: opt.id }, opt.label))));
    const model = (title, key) => {
      const chosen = value[key];
      const current = chosen?.model ? JSON.stringify([chosen.provider, chosen.model]) : '';
      const choices = [{ id: '', label: '随酒馆设置' }, ...models];
      if (current && !choices.some(item => item.id === current)) choices.push({ id: current, label: chosen.model });
      return select(title, current, choices, id => {
        const [provider, model] = id ? JSON.parse(id) : [];
        change({ [key]: id ? { provider, model, reasoningEffort: '' } : null });
      });
    };
    const save = async () => {
      if (!Object.keys(patch).length) return onClose();
      if (await sendIntent(createPlayerIntent('UPDATE_AI_CONFIG', { config: patch })) !== false) onClose();
    };
    return h(ImperialScrollModal, {
      open: true, title: '对话设置', primaryLabel: '取消', onClose,
      badgeText: aiCatalogLoading ? '读取中' : hostAiCatalog?.connected ? '酒馆已连接' : '本局设置',
      extraAction: h('button', { type: 'button', className: 'tm-lacquer-btn', disabled: busy, onClick: save }, '保存并生效'),
    },
    h('style', null, `
      .tm-ai-field {display:grid;gap:6px;margin:12px 0;font:600 16px/1.5 var(--tm-kaiti);color:#572b17}
      .tm-ai-field select,.tm-ai-field textarea {box-sizing:border-box;width:100%;min-width:0;padding:9px;background:#fff9eb;color:#302215;font:inherit;border:1px solid #b79664;border-radius:4px}
      .tm-ai-more summary {cursor:pointer;color:#7e301d;font-weight:700;padding:12px 0}
    `),
    !data.chapter && select('文风', value.narrativeStyle, V4_NARRATIVE_STYLES, narrativeStyle => change({ narrativeStyle })),
    !data.chapter && select('私晤篇幅', value.proseLength, V4_PROSE_LENGTHS, proseLength => change({ proseLength })),
    h('label', { className: 'tm-ai-field' }, '想让人物怎样说话',
      h('textarea', { rows: 2, value: value.customAuthorNote || '', placeholder: '例如，少用典故，先说结果，再说缘由。', onChange: e => change({ customAuthorNote: e.target.value }) })),
    h('details', { className: 'tm-ai-more' },
      h('summary', null, '更多设置 · 模型与预设'),
      model('人物对话', 'writerSelection'), model('幕后推演', 'logicSelection'),
      select('酒馆预设', value.presetMode === 'preset' ? value.presetId : value.presetMode,
        [{ id: 'follow_game', label: '跟随本局' }, { id: 'none', label: '只用卡内文风' },
          ...(hostAiCatalog?.presets || []).map(p => ({ id: p.id, label: p.name }))],
        id => change(['none', 'follow_game'].includes(id) ? { presetMode: id, presetId: '' } : { presetMode: 'preset', presetId: id })),
      h('label', { className: 'tm-ai-field' }, '补充预设', h('textarea', { rows: 2, value: value.writerPreset || '', onChange: e => change({ writerPreset: e.target.value }) })),
      !data.chapter && h('label', null, h('input', { type: 'checkbox', checked: value.autoOpenHaremTheater !== false,
        onChange: e => change({ autoOpenHaremTheater: e.target.checked }) }), '后宫互动后自动进入私晤'),
      (value.writingMode && value.writingMode !== 'auto' || Object.keys(value.writingChoices || {}).length > 0) &&
        h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: () => change({ writingMode: 'auto', writingChoices: {} }) }, '恢复自动选用写法')),
    error && h('p', { role: 'alert' }, error));
  };
}
