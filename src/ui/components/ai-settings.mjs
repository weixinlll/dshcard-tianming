import { V4_NARRATIVE_STYLES, V4_PROSE_LENGTHS, createPlayerIntent } from '../contracts.mjs';
import { createWritingLab } from './writing-lab.mjs';

export function createAiSettings(React, ImperialScrollModal) {
  const h = React.createElement;
  const WritingLab = createWritingLab(React);
  return function AiSettings({ busy, data, sendIntent, gameId, hostPanels, openHostPanel,
    hostAiCatalog, aiCatalogLoading, onClose, initialScene, error }) {
    const [aiDispatchTab, setAiDispatchTab] = React.useState('lab');
    const cfg = data?.emperorView?.aiConfig || {};
    const [aiDraft, setAiDraft] = React.useState({
      writingMode: cfg.writingMode || 'auto',
      writingChoices: cfg.writingChoices || {},
      narrativeStyle: cfg.narrativeStyle || 'palace_romance',
      proseLength: cfg.proseLength || 'standard',
      writerProvider: cfg.writerSelection?.provider || '',
      writerModel: cfg.writerSelection?.model || '',
      logicProvider: cfg.logicSelection?.provider || '',
      logicModel: cfg.logicSelection?.model || '',
      presetMode: cfg.presetMode || 'follow_game',
      presetId: cfg.presetId || '',
      writerPreset: cfg.writerPreset || '',
      customAuthorNote: cfg.customAuthorNote || '',
      autoOpenHaremTheater: cfg.autoOpenHaremTheater !== false,
    });
    return h(
      ImperialScrollModal,
      {
        open: true, wide: true,
        title: 'AI 对话',
        subtitle: '选一段你愿意接着读的答话，保存后用于下一次对话',
        badgeText:
          aiDraft.writerProvider && aiDraft.writerModel
            ? '双轨分模型'
            : data?.emperorView?.activeScene?.source === 'llm'
              ? '在线模型'
              : '默认沿用酒馆',
        sealText: '灵枢通微',
        primaryLabel: '取消',
        extraAction: h(
          'button',
          {
            type: 'button',
            className: 'tm-lacquer-btn',
            disabled: busy,
            style: { background: 'linear-gradient(180deg, #A3271E 0%, #6E140E 100%)', borderColor: '#E5C175', color: '#FFF4E0' },
            onClick: async () => {
              const ok = await sendIntent(
                createPlayerIntent('UPDATE_AI_CONFIG', {
                  config: {
                    writingMode: aiDraft.writingMode,
                    writingChoices: aiDraft.writingChoices,
                    narrativeStyle: aiDraft.narrativeStyle,
                    proseLength: aiDraft.proseLength,
                    writerSelection: {
                      provider: aiDraft.writerProvider.trim(),
                      model: aiDraft.writerModel.trim(),
                      reasoningEffort: '',
                    },
                    logicSelection: {
                      provider: aiDraft.logicProvider.trim(),
                      model: aiDraft.logicModel.trim(),
                      reasoningEffort: '',
                    },
                    presetMode: aiDraft.presetMode || 'follow_game',
                    presetId: aiDraft.presetMode === 'preset' ? aiDraft.presetId : '',
                    writerPreset: aiDraft.writerPreset,
                    customAuthorNote: aiDraft.customAuthorNote,
                    autoOpenHaremTheater: aiDraft.autoOpenHaremTheater,
                  },
                }),
                { sfx: 'seal', sealText: '灵枢生效' }
              );
              if (ok !== false) onClose();
            },
          },
          '保存并生效'
        ),
        onClose: () => onClose(),
      },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px', color: '#2B2118' } },
        h(
          'div',
          { style: { display: 'flex', gap: '8px', borderBottom: '1px solid rgba(138, 108, 62, 0.3)', paddingBottom: '8px' } },
          [['lab', '对话试读'], ['style', '文风与篇幅'], ['models', '模型与记忆']].map(([id, label]) =>
            h('button', {
              key: id, type: 'button', className: 'tm-lacquer-btn',
              'aria-pressed': aiDispatchTab === id,
              style: aiDispatchTab === id ? { background: '#7E1D17', color: '#FFF4DF' }
                : { background: 'transparent', color: '#4B3A29', borderColor: '#9e8459' },
              onClick: () => setAiDispatchTab(id),
            }, label)
          )
        ),
        error && h('div', { role: 'alert', style: { color: '#8e241c' } }, error),
        h('div', { hidden: aiDispatchTab !== 'lab' },
          h(WritingLab, { config: cfg, draft: aiDraft, setDraft: setAiDraft, initialScene, busy, sendIntent })),
        aiDispatchTab === 'lab' ? null : aiDispatchTab === 'style'
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: '11px' } },
              h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                h('strong', { style: { fontSize: '12.5px', color: '#5A3F24' } }, '演绎文风'),
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                  V4_NARRATIVE_STYLES.map(st =>
                    h(
                      'button',
                      {
                        key: st.id,
                        type: 'button',
                        title: st.hint,
                        style: {
                          fontFamily: 'inherit',
                          fontSize: '12.5px',
                          padding: '5px 11px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          border: aiDraft.narrativeStyle === st.id ? '1.5px solid #9E221B' : '1px solid rgba(138,108,62,0.42)',
                          background: aiDraft.narrativeStyle === st.id ? '#9E221B' : 'rgba(255,250,238,0.75)',
                          color: aiDraft.narrativeStyle === st.id ? '#FFF5E4' : '#3A2B1D',
                          fontWeight: aiDraft.narrativeStyle === st.id ? 700 : 500,
                        },
                        onClick: () => setAiDraft(d => ({ ...d, narrativeStyle: st.id })),
                      },
                      st.label
                    )
                  )
                ),
                h(
                  'div',
                  { style: { fontSize: '11.5px', color: '#6A5844' } },
                  (V4_NARRATIVE_STYLES.find(s => s.id === aiDraft.narrativeStyle) || V4_NARRATIVE_STYLES[0]).hint
                )
              ),
              h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                h('strong', { style: { fontSize: '12.5px', color: '#5A3F24' } }, '篇幅与响应速度'),
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
                  V4_PROSE_LENGTHS.map(len =>
                    h(
                      'button',
                      {
                        key: len.id,
                        type: 'button',
                        title: len.hint,
                        style: {
                          fontFamily: 'inherit',
                          fontSize: '12.5px',
                          padding: '5px 11px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          border: aiDraft.proseLength === len.id ? '1.5px solid #2C5E54' : '1px solid rgba(138,108,62,0.42)',
                          background: aiDraft.proseLength === len.id ? '#244D46' : 'rgba(255,250,238,0.75)',
                          color: aiDraft.proseLength === len.id ? '#EEF9F4' : '#3A2B1D',
                          fontWeight: aiDraft.proseLength === len.id ? 700 : 500,
                        },
                        onClick: () => setAiDraft(d => ({ ...d, proseLength: len.id })),
                      },
                      len.label
                    )
                  )
                )
              ),
              h(
                'label',
                { style: { display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', cursor: 'pointer', color: '#3E2D1E' } },
                h('input', {
                  type: 'checkbox',
                  checked: Boolean(aiDraft.autoOpenHaremTheater),
                  onChange: e => setAiDraft(d => ({ ...d, autoOpenHaremTheater: e.target.checked })),
                }),
                '后宫侍寝 / 赐浴 / 微醺 / 密语自动直入卡内红帐长文剧场（无需切回酒馆）'
              ),
              h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, '作者注记 / 场景偏重（可选）'),
                h('textarea', {
                  rows: 2,
                  value: aiDraft.customAuthorNote,
                  placeholder: '例如：偏重明代服饰礼仪、更细腻的心理独白、慢节奏感情拉扯…',
                  style: {
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '7px 9px',
                    fontFamily: 'inherit',
                    fontSize: '12.5px',
                    border: '1px solid rgba(138,108,62,0.48)',
                    borderRadius: '3px',
                    background: 'rgba(255,252,244,0.85)',
                    color: '#2A2016',
                    resize: 'vertical',
                  },
                  onChange: e => setAiDraft(d => ({ ...d, customAuthorNote: e.target.value })),
                })
              )
            )
          : (() => {
              const catalogGroups = Array.isArray(hostAiCatalog?.modelCatalog) ? hostAiCatalog.modelCatalog : [];
              const hostPresets = Array.isArray(hostAiCatalog?.presets) ? hostAiCatalog.presets : [];
              const boundPreset = hostAiCatalog?.gameBoundPreset || null;
              const defaultModelLabel = hostAiCatalog?.defaultModel?.model
                ? `${hostAiCatalog.defaultModel.provider ? `${hostAiCatalog.defaultModel.provider} / ` : ''}${hostAiCatalog.defaultModel.model}`
                : 'DSH 酒馆当前默认模型';
              const encodeSel = (p, m) => (p && m ? `${p}::${m}` : '');
              const decodeSel = val => {
                const idx = String(val || '').indexOf('::');
                if (idx <= 0) return { provider: '', model: '' };
                return { provider: val.slice(0, idx), model: val.slice(idx + 2) };
              };
              const subagentPanel = Array.isArray(hostPanels)
                ? hostPanels.find(p => p && p.id === 'dsh-tavern:game-subagents') || null
                : null;

              const renderModelSelect = (title, accentColor, bgColor, borderColor, curP, curM, emptyLabel, onPick) =>
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px', padding: '9px', background: bgColor, border: `1px solid ${borderColor}`, borderRadius: '3px' } },
                  h('strong', { style: { fontSize: '12px', color: accentColor } }, title),
                  catalogGroups.length > 0
                    ? h(
                        'select',
                        {
                          value: encodeSel(curP, curM),
                          style: { padding: '6px 8px', fontSize: '12px', fontFamily: 'inherit', border: '1px solid rgba(138,108,62,0.48)', borderRadius: '2px', background: '#FFFDF8', color: '#241B13' },
                          onChange: e => onPick(decodeSel(e.target.value)),
                        },
                        h('option', { value: '' }, emptyLabel),
                        catalogGroups.map(group =>
                          h(
                            'optgroup',
                            { key: group.provider, label: group.providerName || group.provider },
                            group.models.map(m =>
                              h(
                                'option',
                                { key: `${group.provider}::${m.id}`, value: `${group.provider}::${m.id}` },
                                m.name || m.id
                              )
                            )
                          )
                        )
                      )
                    : h(
                        'div',
                        { style: { fontSize: '11.5px', color: '#6E5C48', lineHeight: 1.5 } },
                        aiCatalogLoading
                          ? '正在读取 DSH 酒馆已配置模型…'
                          : `当前自动沿用：${defaultModelLabel}（在 DSH 酒馆内运行将直接列出您已配好的模型下拉框）`
                      )
                );

              return h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
                h(
                  'div',
                  { style: { fontSize: '11.5px', color: '#665340', lineHeight: 1.5 } },
                  hostAiCatalog?.connected
                    ? `已直连 DSH 酒馆原生模型与预设库（默认：${defaultModelLabel}）。留空即沿用宿主默认；选定后自动按文戏/政令双轨路由。${hostAiCatalog.useConversation ? ' 人物常驻会话已启用，同一人物会保留自己的对话与压缩记忆。' : ' 当前宿主未开放人物常驻会话，本卡会用可见记忆重建角色。'}`
                    : '当前预览没有拿到 DSH 酒馆能力清单。导入 DSH Tavern 后，这里会显示实际模型、预设和人物常驻会话状态。'
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: '5px' } },
                  [
                    ['人物代理', '同一人物跨暖阁、后宫、宫苑保留记忆'],
                    ['朝议联席', '两位臣子先后发言，后一位覆议'],
                    ['史官场记', '只整理事实，不接触人物私密会话'],
                    ['逻辑审签', '政令抽取走快模型，不污染角色历史'],
                  ].map(([label, hint]) => h('span', {
                    key: label,
                    title: hint,
                    style: { padding: '3px 7px', border: '1px solid rgba(138,108,62,0.35)', borderRadius: '12px', background: 'rgba(255,248,229,0.8)', color: '#6A4A2B' },
                  }, label))
                ),
                h(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
                  renderModelSelect(
                    '写作主力模型（后宫 · 剧场 · 召对）',
                    '#8A1F18',
                    'rgba(158,34,27,0.06)',
                    'rgba(158,34,27,0.22)',
                    aiDraft.writerProvider,
                    aiDraft.writerModel,
                    `沿用酒馆默认（${defaultModelLabel}）`,
                    ({ provider, model }) => setAiDraft(d => ({ ...d, writerProvider: provider, writerModel: model }))
                  ),
                  renderModelSelect(
                    '政令逻辑快模型（廷议 · 拟旨 · 状态抽取）',
                    '#214A43',
                    'rgba(36,77,70,0.06)',
                    'rgba(36,77,70,0.24)',
                    aiDraft.logicProvider,
                    aiDraft.logicModel,
                    '沿用酒馆默认（零等待本地抽取）',
                    ({ provider, model }) => setAiDraft(d => ({ ...d, logicProvider: provider, logicModel: model }))
                  )
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                  h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, 'DSH 酒馆原生预设库直连'),
                  h(
                    'select',
                    {
                      value: aiDraft.presetMode === 'preset' && aiDraft.presetId ? `preset:${aiDraft.presetId}` : aiDraft.presetMode || 'follow_game',
                      style: { padding: '6px 8px', fontSize: '12.5px', fontFamily: 'inherit', border: '1px solid rgba(138,108,62,0.48)', borderRadius: '3px', background: '#FFFDF8', color: '#241B13' },
                      onChange: e => {
                        const v = e.target.value;
                        if (v === 'follow_game' || v === 'none') {
                          setAiDraft(d => ({ ...d, presetMode: v, presetId: '' }));
                        } else if (v.startsWith('preset:')) {
                          setAiDraft(d => ({ ...d, presetMode: 'preset', presetId: v.slice(7) }));
                        }
                      },
                    },
                    h(
                      'option',
                      { value: 'follow_game' },
                      boundPreset
                        ? `自动同步本局酒馆绑定预设（当前：${boundPreset.name}）`
                        : '自动同步本局酒馆绑定预设（推荐 · 免重复配置）'
                    ),
                    h('option', { value: 'none' }, '仅使用本卡内置文风（不套用外部预设）'),
                    hostPresets.map(p => h('option', { key: p.id, value: `preset:${p.id}` }, `酒馆预设：${p.name}`))
                  )
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                  h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, '补充笔锋提示（可选 · 叠加在酒馆预设之上）'),
                  h('textarea', {
                    rows: 2,
                    value: aiDraft.writerPreset,
                    placeholder: '如无需额外补充可留空，直接沿用上方酒馆原生预设…',
                    style: {
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '7px 9px',
                      fontFamily: 'inherit',
                      fontSize: '12px',
                      border: '1px solid rgba(138,108,62,0.48)',
                      borderRadius: '3px',
                      background: 'rgba(255,252,244,0.85)',
                      color: '#2A2016',
                      resize: 'vertical',
                    },
                    onChange: e => setAiDraft(d => ({ ...d, writerPreset: e.target.value })),
                  })
                ),
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
                    h('strong', { style: { fontSize: '12px', color: '#5A3F24' } }, '常驻角色子代理名册（跨暖阁 / 后宫 / 宫苑共享连续记忆）'),
                    subagentPanel && typeof openHostPanel === 'function'
                      ? h(
                          'button',
                          {
                            type: 'button',
                            style: { fontSize: '11px', padding: '2px 8px', background: 'rgba(158,34,27,0.1)', border: '1px solid rgba(158,34,27,0.35)', borderRadius: '2px', color: '#8A1F18', cursor: 'pointer', fontFamily: 'inherit' },
                            onClick: e => openHostPanel(subagentPanel.id, { gameId, trigger: e.currentTarget }),
                          },
                          `查看${subagentPanel.title || '酒馆子代理'}`
                        )
                      : null
                  ),
                  (data?.emperorView?.rememberedNpcList || []).length === 0
                    ? h('div', { style: { fontSize: '11.5px', color: '#7A6854' } }, '尚未与臣妃开启对戏；首次召对、侍寝或赴宫苑即自动建立专属子代理。')
                    : h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '104px', overflowY: 'auto' } },
                        (data?.emperorView?.rememberedNpcList || []).slice(0, 6).map(npc =>
                          h(
                            'div',
                            {
                              key: npc.id,
                              style: {
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '4px 8px',
                                background: 'rgba(255,250,240,0.72)',
                                border: '1px solid rgba(138,108,62,0.26)',
                                borderRadius: '2px',
                                fontSize: '11.5px',
                              },
                            },
                            h('span', null, h('strong', null, npc.name), ` · ${npc.impression || '已建记忆'}`),
                            h(
                              'span',
                              { style: { color: '#6D5B47', whiteSpace: 'nowrap' } },
                              `记忆 ${(npc.rememberedQuotes || []).length} 条 · 眷 ${npc.trust}`
                            )
                          )
                        )
                      )
                )
              );
            })()
      )
    );
  };
}
