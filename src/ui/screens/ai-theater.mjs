import { meetingHint } from '../../kernel/action-cost.mjs';
import { weeklyOrderBlocked } from '../../kernel/weekly-actions.mjs';
import { createPlayerIntent, V4_SCREENS } from '../contracts.mjs';
import {
  EMPEROR_LIFE_DEFAULT_VENUES,
  emperorLifeNormalizeAsset,
  emperorLifeClassifyImpactPill,
  emperorLifeExtractEffects,
  emperorLifeNormalizeView,
 } from './emperor-life-theater-data.mjs';

export function createAiDramaTheaterScreen({
  EMPEROR_LIFE_THEATER_CSS,
  React,
  resolveAssetUrl,
  h,
  SnowFx,
  SmokeFx,
  StageAura,
  resolveSpriteArt,
  fireSfx,
  fireSeal,
  emitIntent,
  goToScreen,
  getAfterCourtScreenId,
  renderFrameCorners,
  renderLanternEmbers,
  FullBleedBackdrop,
 }) {
  return function AiDramaTheaterScreen(props) {
    const { data, busy = false } = props;
    const ev = emperorLifeNormalizeView(data);
    const scene = ev.activeScene || null;

    const [speechInput, setSpeechInput] = React.useState('');
    const [tone, setTone] = React.useState('温言抚慰');
    const [insightOpen, setInsightOpen] = React.useState(false);
    const [editingProse, setEditingProse] = React.useState(false);
    const [editDraft, setEditDraft] = React.useState('');
    const streamEndRef = React.useRef(null);

    React.useEffect(() => {
      try {
        if (streamEndRef.current && typeof streamEndRef.current.scrollIntoView === 'function') {
          streamEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }
      } catch {
        // Headless SSR safe
      }
    }, [scene?.id, scene?.turnCount, scene?.npcSpeech?.length]);

    // Graceful empty-stage fallback when no activeScene exists
    if (!scene) {
      return h(
        'section',
        { className: 'tm12-root', 'aria-label': 'AI 沉浸多轮对手戏剧场' },
        h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),
        h(FullBleedBackdrop, {
          primaryFile: 'bg_13_palace_banquet_night.jpg',
          fallbackFile: 'bg_11_after_court_palace.jpg',
          className: 'tm12-bg-img',
          propResolver: props.resolveAssetUrl,
        }),
        h('div', { className: 'tm12-bg-vignette', 'aria-hidden': 'true' }),
        renderLanternEmbers(14),
        h(
          'div',
          {
            style: {
              position: 'relative',
              zIndex: 20,
              flex: 1,
              display: 'grid',
              placeItems: 'center',
              padding: '24px',
            },
          },
          h(
            'div',
            {
              className: 'tm11-lacquer-glass',
              style: {
                maxWidth: '460px',
                padding: '24px 26px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                alignItems: 'center',
              },
            },
            renderFrameCorners(),
            h('span', { className: 'tm12-ai-crest' }, '✦ AI 沉浸多轮对手戏剧场'),
            h('h2', { className: 'tm11-modal-title', style: { margin: 0, fontSize: '22px' } }, '丝竹暂歇 · 宫灯未冷'),
            h(
              'p',
              { style: { margin: 0, fontSize: '13.5px', lineHeight: 1.7, color: '#DED0B6' } },
              '尚未召见。回宫后可选择去处，或点名召见大臣与宫眷。'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm12-speak-seal',
                onClick: () => {
                  fireSfx('scroll', props);
                  goToScreen(getAfterCourtScreenId(), props);
                },
              },
              props.returnLabel || '回宫'
            )
          )
        )
      );
    }

    const venueMeta = EMPEROR_LIFE_DEFAULT_VENUES.find(v => v.id === scene.venueId) || null;
    const rawBackdrop =
      (scene.venueId === 'leopard_house' || scene.venueId === 'grand_hunt') &&
      (!scene.backdropKey || scene.backdropKey === 'bg_11_after_court_palace.jpg')
        ? 'bg_15_leopard_house_archery.jpg'
        : scene.backdropKey || scene.backdrop || venueMeta?.backdropKey || 'bg_11_after_court_palace.jpg';
    const backdropFile = emperorLifeNormalizeAsset(rawBackdrop);
    const atmKind = String(scene.atmosphereKind || '');
    const isSnowScene = atmKind === 'snow' || backdropFile.includes('kunning_snow') || scene.venueId === 'harem_night';
    const isIncenseScene =
      atmKind === 'incense' ||
      backdropFile.includes('warm_pavilion') ||
      scene.venueId === 'study_arts' ||
      scene.venueId === 'alchemy_stargaze' ||
      scene.venueId === 'imperial_clinic';

    const partnerId = scene.partner?.id || scene.partnerId || null;
    const partnerObj =
      (partnerId && (data?.courtView?.ministers?.[partnerId] || data?.haremView?.consorts?.[partnerId])) ||
      scene.partner ||
      null;
    const partnerName = scene.partner?.name || scene.partnerName || partnerObj?.name || '宫廷侍从';
    const partnerTitle =
      scene.partner?.title ||
      scene.partnerTitle ||
      scene.partnerRole ||
      partnerObj?.officeTitle ||
      partnerObj?.title ||
      '御前侍对';
    const partnerMood = scene.partnerMood || scene.mood || '拱手凝神';
    const partnerSpriteInput = {
      ...(partnerObj || {}),
      ...(scene.partner || {}),
      id: partnerId || partnerObj?.id || '',
      name: partnerName,
      spriteKey: partnerObj?.spriteKey || scene.spriteKey || scene.partner?.spriteKey || undefined,
    };
    const partnerSpriteUrl = resolveSpriteArt(partnerSpriteInput, props.resolveAssetUrl);

    const history = Array.isArray(scene.history) ? scene.history : Array.isArray(scene.turns) ? scene.turns : [];
    const trustVal = Math.max(0, Math.min(100, Number(scene.trust ?? scene.favor ?? 50)));
    const fearVal = Math.max(0, Math.min(100, Number(scene.fear ?? scene.wariness ?? 30)));

    const latestTurn = history.length > 0 ? history[history.length - 1] : null;
    const stageDirection =
      scene.stageDirection ||
      latestTurn?.stageDirection ||
      `烛影轻摇，${partnerName}微微敛容，静候天子示下。`;
    const dialogueText =
      scene.npcSpeech ||
      scene.text ||
      scene.currentSpeech ||
      latestTurn?.npcSpeech ||
      latestTurn?.text ||
      '「陛下驾临，实乃意外之喜。不知圣意此来，有何垂询？」';

    const counsel = scene.counselLineId && data.chronicleView?.audienceLines.find(line => line.id === scene.counselLineId);
    const counselBlocked = weeklyOrderBlocked(data, counsel?.suggestion?.ops);
    const innerThought = scene.innerThought || latestTurn?.innerThought || '';
    const insightRevealed = Boolean(
      scene.insightUnlocked ||
        scene.insightRevealed ||
        (innerThought && scene.insightUnlocked !== false && scene.insightLocked !== true && scene.canRevealInsight !== true)
    );

    const isConcluded = Boolean(scene.concluded || scene.status === 'concluded');
    const conclusionSummary =
      scene.conclusionSummary ||
      scene.summary ||
      `是日圣驾游历${scene.venueTitle || venueMeta?.title || '宫苑'}，与${partnerName}深谈数合，起居注已录其始末。`;

    const isLiveLlm = ['llm', 'agent'].includes(scene.source || scene.directorSource);
    const aiFallbackReason = String(scene.aiFallbackReason || latestTurn?.aiFallbackReason || '').trim();

    const sceneVersions = Array.isArray(scene.versions) && scene.versions.length > 0 ? scene.versions : [];
    const activeVerIdx = Math.max(
      0,
      Math.min(Math.max(0, sceneVersions.length - 1), Number(scene.activeVersionIndex) || 0)
    );
    async function handleTavernAction(actionName, extra = {}) {
      if (busy) return;
      fireSfx(actionName === 'switch_version' ? 'click' : 'scroll', props);
      await emitIntent(
        createPlayerIntent('SCENE_INTERACT', {
          sceneId: scene.id,
          action: actionName,
          ...extra,
        }),
        props
      );
    }

    async function handleRevealInsight() {
      if (busy) return;
      fireSfx('whisper', props);
      setInsightOpen(true);
      await emitIntent(
        createPlayerIntent('SCENE_INTERACT', {
          sceneId: scene.id,
          revealInsight: true,
        }),
        props
      );
    }

    async function handleFreeformSubmit(e) {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const clean = speechInput.trim();
      if (!clean || busy || isConcluded) return;
      fireSfx('scroll', props);
      const ok = await emitIntent(
        createPlayerIntent('SCENE_INTERACT', { sceneId: scene.id, speech: clean, tone }),
        props
      );
      if (ok !== false) setSpeechInput('');
    }

    async function handleConcludeAndReturn(destScreen = null) {
      if (busy) return;
      fireSfx('scroll', props);
      fireSeal('起驾回宫', props);
      const ok = await emitIntent(createPlayerIntent('CONCLUDE_SCENE', { sceneId: scene.id }), props);
      if (ok === false) return;
      if (scene.chamberAction) goToScreen(V4_SCREENS.HAREM_JADE, props, { subjectId: partnerId });
      else goToScreen(destScreen || getAfterCourtScreenId(), props);
    }

    const overnight = action => emitIntent(createPlayerIntent('HAREM_CHAMBER_INTIMATE', {
      sceneId: scene.id, consortId: partnerId, action,
    }), props);
    const talkHint = meetingHint({ kind: 'SCENE_INTERACT', payload: { speech: speechInput } }, data.emperorView);
    const renderHistory =
      history.length > 0
        ? history
        : [
            {
              turn: 1,
              playerAction: null,
              speaker: partnerName,
              stageDirection,
              npcSpeech: dialogueText,
              text: dialogueText,
            },
          ];

    return h(
      'section',
      {
        className: 'tm12-root',
        'aria-label': `AI 对戏卷轴：${scene.venueTitle || '紫禁夜话'}`,
      },
      h('style', { 'data-tm-emperor-life': '1' }, EMPEROR_LIFE_THEATER_CSS),

      // Full-Bleed Palace / Garden / Study Backdrop
      h(FullBleedBackdrop, {
        primaryFile: backdropFile,
        fallbackFile: 'bg_11_after_court_palace.jpg',
        className: 'tm12-bg-img',
        propResolver: props.resolveAssetUrl,
      }),
      h('div', { className: 'tm12-bg-vignette', 'aria-hidden': 'true' }),
      isSnowScene && typeof SnowFx === 'function' ? h(SnowFx, { count: 24 }) : null,
      isIncenseScene && typeof SmokeFx === 'function'
        ? h(SmokeFx, { left: '34%', bottom: '42%', width: 110, height: 170 })
        : null,

      // Clean 2-Column Composition: Unobstructed Stage Sprite (Left) + Mounted Song-Ming Story Scroll (Right)
      h(
        'div',
        { className: 'tm12-minimal-shell' },

        // Left Stage: Full-Height Character Sprite
        h(
          'div',
          { className: 'tm12-stage-left' },
          h('div', { className: 'tm12-stage-plaque' }, `${scene.venueTitle || venueMeta?.title || '紫禁夜话'}`),
          h(
            'div',
            { className: 'tm12-stage-figure', 'aria-hidden': 'true' },
            typeof StageAura === 'function' && partnerSpriteUrl
              ? h(StageAura, {
                  src: partnerSpriteUrl,
                  alt: partnerName,
                  mood: isSnowScene ? 'moon' : 'candle',
                  speaking: true,
                  enterKey: `${scene.id}:${partnerName}`,
                  height: '100%',
                  maxWidth: '100%',
                })
              : partnerSpriteUrl
                ? h('img', {
                    src: partnerSpriteUrl,
                    alt: partnerName,
                    decoding: 'async',
                    className: 'tm12-sprite-standalone tm-sprite-breathe',
                  })
                : null
          ),
          h(
            'div',
            { className: 'tm12-stage-footplate' },
            h(
              'div',
              { className: 'tm12-footplate-top' },
              h('span', { className: 'tm12-footplate-name' }, partnerName),
              h('span', { className: 'tm12-footplate-mood' }, partnerMood)
            ),
            h('div', { className: 'tm12-footplate-meta' }, `${partnerTitle} · 信任 ${trustVal} · 戒心 ${fearVal}`)
          )
        ),

        // Right Column: Xuan-Paper Story Scroll
        h(
          'section',
          { className: 'tm12-scroll-book', 'aria-label': '御前对戏书卷' },
          h(
            'div',
            { className: 'tm12-scroll-paper' },

            // Scroll Header
            h(
              'header',
              { className: 'tm12-scroll-head' },
              h(
                'div',
                { className: 'tm12-scroll-title' },
                h('strong', null, `${partnerName} · ${partnerTitle}`),
                h('span', { className: 'tm12-status-badge llm' }, scene.memoryImpression || '初见')
              ),
              h(
                'div',
                { className: 'tm12-scroll-head-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm12-paper-link' + (insightOpen ? ' active' : ''),
                    onClick: () => setInsightOpen(v => !v),
                  },
                  '心声'
                ),
                scene.chamberAction && data.emperorView.meeting?.consortId === partnerId &&
                  ['stay', 'bedchamber'].map(action => h('button', {
                    key: action, type: 'button', className: 'tm12-paper-link', disabled: busy, onClick: () => overnight(action),
                  }, (action === 'stay' ? '陪宿' : '侍寝并留宿') + (data.emperorView.weekOfMonth === 4 ? ' · 月结' : '至下周'))),
                typeof props.onOpenAiDispatch === 'function'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm12-paper-link',
                        title: '设置对话风格和篇幅',
                        onClick: () => props.onOpenAiDispatch(),
                      },
                      '文风与篇幅'
                    )
                  : null,
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm12-paper-exit',
                    disabled: busy,
                    onClick: () => handleConcludeAndReturn(getAfterCourtScreenId()),
                  },
                  scene.chamberAction ? '回后宫玉牒' : '起驾回宫'
                )
              )
            ),

            // Transparent AI Fallback Notice Banner when model fell back offline
            !isLiveLlm && aiFallbackReason
              ? h(
                  'div',
                  { className: 'tm12-fallback-banner', role: 'status' },
                  h('span', null, '暂未收到回话，先按人物近况续谈。'),
                  !isConcluded
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'tm12-paper-link active',
                          disabled: busy,
                          onClick: () => handleTavernAction('regenerate'),
                        },
                        '重新听答'
                      )
                    : null
                )
              : null,

            // Optional Inline Heart-Reading Slip
            insightOpen
              ? h(
                  'div',
                  { className: 'tm12-inline-insight' },
                  insightRevealed && innerThought
                    ? h('span', null, `心声：「${innerThought}」`)
                    : h(
                        React.Fragment,
                        null,
                        h('span', null, `${partnerName}眸光深敛，尚难辨其肺腑真意。`),
                        !isConcluded
                          ? h(
                              'button',
                              {
                                type: 'button',
                                className: 'tm12-paper-link active',
                                disabled: busy,
                                onClick: handleRevealInsight,
                              },
                              '察言观色'
                            )
                          : null
                      )
                )
              : null,

            // Continuous Conversation Stream
            h(
              'div',
              { className: 'tm12-story-stream' },
              renderHistory.map((turn, idx) => {
                const isLatest = idx === renderHistory.length - 1;
                const pText = turn.playerAction?.text || turn.playerSpeech || '';
                const sDir = isLatest ? stageDirection : turn.stageDirection || '';
                const prose = isLatest ? dialogueText : turn.npcSpeech || turn.text || '';
                const turnEffects = emperorLifeExtractEffects(
                  turn.worldEffectsSummary ||
                    turn.effects ||
                    (isLatest ? scene.worldEffectsSummary || scene.effectsSummary : null)
                );
                return h(
                  'article',
                  { key: `${turn.turn || idx}-${idx}`, className: 'tm12-story-turn' },
                  pText ? h('div', { className: 'tm12-emperor-quote' }, `朕：「${pText}」`) : null,
                  sDir ? h('div', { className: 'tm12-prose-stage' }, sDir) : null,
                  isLatest && editingProse
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                        h('textarea', {
                          className: 'tm12-paper-edit',
                          value: editDraft,
                          onChange: e => setEditDraft(e.target.value),
                        }),
                        h(
                          'div',
                          { style: { display: 'flex', gap: '6px', justifyContent: 'flex-end' } },
                          h(
                            'button',
                            { type: 'button', className: 'tm12-paper-link', onClick: () => setEditingProse(false) },
                            '取消'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-paper-exit',
                              disabled: busy || !editDraft.trim(),
                              onClick: async () => {
                                await handleTavernAction('edit_text', { editedText: editDraft });
                                setEditingProse(false);
                              },
                            },
                            '保存改文'
                          )
                        )
                      )
                    : h('div', { className: 'tm12-prose-body tm12-dialogue-text' }, prose),

                  // Crisp Dialogue Impact Pills right underneath each NPC turn
                  turnEffects.length > 0
                    ? h(
                        'div',
                        { className: 'tm12-impact-strip', 'aria-label': '对话实效回响' },
                        turnEffects.map((effText, eIdx) => {
                          const pill = emperorLifeClassifyImpactPill(effText);
                          return h(
                            'span',
                            { key: eIdx, className: `tm12-impact-pill ${pill.tone}` },
                            pill.label
                          );
                        })
                      )
                    : null,

                  isLatest && counsel?.suggestion && h('div', { className: 'tm12-impact-strip' },
                    h('button', {
                      type: 'button', className: 'tm12-paper-link active', disabled: busy || !!counsel.adopted || !!counselBlocked,
                      onClick: () => props.onIntent(createPlayerIntent('EXECUTE_OPS', { counselLineId: counsel.id })),
                    }, (counsel.adopted ? '已办 · ' : '核对用度 · ') + counsel.suggestion.label),
                    !counsel.adopted && h('small', null, counselBlocked || '仅是提议，确认后办理')),

                  // Micro-Tools right under the latest reply
                  isLatest && !isConcluded && !editingProse
                    ? h(
                        'div',
                        { className: 'tm12-micro-tools tm12-tavern-bar' },
                        h(
                          'div',
                          { className: 'tm12-micro-group' },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-micro-btn',
                              disabled: busy,
                              onClick: () => handleTavernAction('continue'),
                            },
                            busy ? '续写中…' : '✦ 续写'
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-micro-btn',
                              disabled: busy,
                              onClick: () => handleTavernAction('regenerate'),
                            },
                            '↻ 重写'
                          ),
                          sceneVersions.length > 1
                            ? h(
                                'span',
                                {
                                  className: 'tm12-swipe-group',
                                  style: {
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    fontSize: '12px',
                                    color: '#745A3A',
                                  },
                                },
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm12-micro-btn',
                                    disabled: busy || activeVerIdx <= 0,
                                    onClick: () =>
                                      handleTavernAction('switch_version', { versionIndex: activeVerIdx - 1 }),
                                  },
                                  '‹'
                                ),
                                h('span', null, `${activeVerIdx + 1}/${sceneVersions.length}`),
                                h(
                                  'button',
                                  {
                                    type: 'button',
                                    className: 'tm12-micro-btn',
                                    disabled: busy || activeVerIdx >= sceneVersions.length - 1,
                                    onClick: () =>
                                      handleTavernAction('switch_version', { versionIndex: activeVerIdx + 1 }),
                                  },
                                  '›'
                                )
                              )
                            : null,
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'tm12-micro-btn',
                              disabled: busy,
                              onClick: () => {
                                setEditDraft(dialogueText);
                                setEditingProse(true);
                              },
                            },
                            '✎ 改文'
                          )
                        )
                      )
                    : null
                );
              }),
              !isConcluded && !editingProse && scene.choices?.length
                ? h('div', { className: 'tm12-replies', 'aria-label': '可选回应' },
                    scene.choices.slice(0, 4).map(choice => h('button', {
                      key: choice.id,
                      type: 'button',
                      title: choice.previewHint || '填入下方，可修改后宣谕',
                      disabled: busy,
                      onClick: () => {
                        setTone(choice.tone || '温言抚慰');
                        setSpeechInput(choice.label);
                      },
                    }, choice.label)))
                : null,
              h('div', { ref: streamEndRef })
            ),

            // Single-Row Freeform Input Bar
            isConcluded
              ? h(
                  'div',
                  { className: 'tm12-compose-bar', style: { justifyContent: 'space-between' } },
                  h('span', { style: { fontSize: '13.5px', color: '#5A4228' } }, conclusionSummary),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm12-compose-send', 'data-teach': 'speak',
                      disabled: busy,
                      onClick: () => handleConcludeAndReturn(getAfterCourtScreenId()),
                    },
                    scene.chamberAction ? '回后宫玉牒' : '起驾回宫'
                  )
                )
              : h(
                  'form',
                  { className: 'tm12-compose-bar', onSubmit: handleFreeformSubmit },
                  h('select', {
                    className: 'tm12-tone',
                    'aria-label': '宣谕语气',
                    disabled: busy,
                    value: tone,
                    onChange: e => setTone(e.target.value),
                  }, ['温言抚慰', '拍案震怒', '笑里藏刀', '随性戏谑'].map(value =>
                    h('option', { key: value, value }, value)
                  )),
                  h('input', {
                    type: 'text',
                    className: 'tm12-compose-input', title: talkHint,
                    disabled: busy,
                    value: speechInput,
                    maxLength: 1600, 'data-teach': 'compose',
                    placeholder: busy
                      ? '对方思忖回应中…'
                      : talkHint + ' · 对' + partnerName + '说…',
                    onChange: e => setSpeechInput(e.target.value),
                  }),
                  h(
                    'button',
                    {
                      type: 'submit',
                      className: 'tm12-compose-send',
                      disabled: busy || !speechInput.trim(),
                    },
                    busy ? '推演中…' : '宣谕'
                  )
                )
          )
        )
      )
    );
  };
}
