import { meetingHint } from '../../kernel/action-cost.mjs';
import { letterSummary } from '../../kernel/letter-summary.mjs';
import { assignmentsFor } from '../../kernel/order-terms.mjs';
import { weeklyOrderBlocked } from '../../kernel/weekly-actions.mjs';
import { audienceForSubject, createPlayerIntent, V4_SCREENS } from '../contracts.mjs';

export function createStageAudienceScreen({
  PALACE_WAR_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  resolveSprite,
  renderReturnSeal,
  h,
  SmokeFx,
  SpriteAura,
  assetUrl,
  sound,
  goBackMap,
  formatYearCn,
 }) {
  return function StageAudienceScreen(props) {
    const { data, busy, onIntent } = props;
    const focus = props.navContext || props.screenFocus || null;
    const ministers = Object.values(data?.courtView?.ministers || {});
    const consorts = Object.values(data?.haremView?.consorts || {});

    const initKind = focus?.subjectKind === 'consort' ? 'consort' : 'minister';
    const initId =
      focus?.subjectId || (initKind === 'consort' ? consorts[0]?.id : ministers[0]?.id) || '';

    const [subjectKind, setSubjectKind] = React.useState(initKind);
    const [subjectId, setSubjectId] = React.useState(initId);
    const [drawerOpen, setDrawerOpen] = React.useState(false);
    const [historyOpen, setHistoryOpen] = React.useState(false);
    const initialQuestion = focus?.question || (focus?.courtQuote
      ? '方才你在殿上说「' + focus.courtQuote + '」。私下里，可还有所顾虑？' : '');
    const [questions, setQuestions] = React.useState(() => ({ [initId]: initialQuestion }));
    const askText = questions[subjectId] || '';
    const setAskText = value => setQuestions(prev => ({ ...prev, [subjectId]: value }));

    // Sync if navigated from 03 Court or 08 Harem with a specific focus target
    React.useEffect(() => {
      if (focus?.subjectId) {
        setSubjectKind(focus.subjectKind === 'consort' ? 'consort' : 'minister');
        setSubjectId(focus.subjectId);
      }
    }, [focus?.subjectKind, focus?.subjectId]);

    const pool = subjectKind === 'consort' ? consorts : ministers;
    const activeSubject = pool.find(p => p.id === subjectId) || pool[0] || null;
    const bgUrl = assetUrl('bg_07_warm_pavilion.jpg', props.resolveAssetUrl);
    const actorSpriteUrl = activeSubject ? assetUrl(resolveSprite(activeSubject), props.resolveAssetUrl) : '';

    const lines = audienceForSubject(data?.chronicleView?.audienceLines || [], activeSubject);
    const latestLine = lines.at(-1)?.dialogueRole === 'question' ? null : lines.at(-1);
    const question = lines.at(-2)?.dialogueRole === 'question' ? lines.at(-2).text : '';
    const assignments = assignmentsFor(data.emperorView, activeSubject?.id);
    const assignment = assignments[0];
    const letters = activeSubject?.evening?.cases || [];
    const reviewing = focus?.returnDesk && activeSubject?.id === focus.subjectId;
    const returnItem = assignment?.status === '待验收' && data.courtView.pendingMemorials.find(m => m.id === 'return_' + activeSubject.id);
    const additional = returnItem && returnItem.options.find(item => item.id === 'personal');
    const taskQuestion = {
      待裁: '还在候旨。若银子不够，先办哪一项？',
      待验收: '复命时，你带了什么凭据？两条路你更倾向哪一条？',
      已结案: '一事，朕最后怎么批的？可又拨了银子？',
      暂缓: '一事可曾动银？若局势好转，你想怎么做？',
    };
    const followUp = assignment ? assignment.title + (taskQuestion[assignment.status] || '一事，朕当初如何批的？拿什么凭据来验明成效？')
      : letters.length ? '「' + letters.at(-1).title + '」上次朕怎么批的？凭据在哪？'
      : subjectKind === 'consort' ? '若由你自己拿主意，最想朕替你做什么？'
      : /粮|饷|银|两|账/.test(latestLine?.text || '') ? '这些数中，哪些已经实点？还缺谁的凭据？'
      : '此事若交给你，几时可有回音？谁会从中阻挠？';
    const counselBlocked = weeklyOrderBlocked(data, latestLine?.suggestion?.ops);
    const latestCounsel = !reviewing && latestLine?.suggestion && Array.isArray(latestLine.suggestion.ops) ? latestLine.suggestion : null;

    const cal = data?.calendar || { eraName: '崇祯', eraYear: 1, season: '冬' };
    const roleLabel = activeSubject?.officeTitle || activeSubject?.title || '廷臣';
    const hasHook =
      subjectKind === 'minister' &&
      activeSubject &&
      activeSubject.hookStrength !== 'none' &&
      !activeSubject.hookConsumed;

    const song = data.meta.scenarioId === 'song_1140';
    const chamber = song ? '崇政殿' : data.meta.scenarioId === 'ming_1542_jiajing' ? '无逸殿' : '文华殿暖阁';
    const command = Object.values(data.militaryView.garrisons).find(town => town.front.personaId === subjectId);
    const business = command ? command.name + '存粮尚有' + command.supplyDays + '日。陛下要先问军粮，还是听听守备？'
      : data.chapter?.due ? '今日有一议待决，' + data.chapter.topic + '臣愿陈其利害。'
        : (data.fiscalView.budgetInputs?.collection?.problem || '') + '陛下想先问哪一桩？';
    const openingLine = activeSubject
      ? subjectKind === 'consort'
        ? '臣妾' + activeSubject.name + '恭请圣安。' + (activeSubject.evening?.letter || activeSubject.evening?.invitation || '今日可有闲暇，陪臣妾说说话？')
        : '臣' + activeSubject.name + '叩见陛下。' + business
      : '请陛下宣召臣妃独对。';

    const talkHint = meetingHint({ kind: 'AUDIENCE_SPEAK', payload: {
      subjectId, petition: focus?.subjectId === subjectId && focus?.returnDesk?.memorialId || '',
    } }, data.emperorView);
    const askQuestion = async q => {
      const clean = String(q || '').trim();
      if (!clean || !activeSubject || busy) return;
      const ok = await onIntent(
        createPlayerIntent('AUDIENCE_SPEAK', {
          subjectKind,
          subjectId: activeSubject.id,
          ...(focus?.returnDesk && focus.subjectId === activeSubject.id && {
            petition: { id: focus.returnDesk.memorialId, optionId: focus.returnDesk.optionId || null },
          }),
          text: clean,
        }),
        { sfx: 'brush' }
      );
      if (ok !== false) setAskText('');
    };

    return h(
      'section',
      { className: 'tm07-root tm-scene-stage', 'aria-label': chamber + '召对' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SmokeFx
        ? h(SmokeFx, { position: 'pavilion', x: '47%', y: '26%', width: 130, height: 240 })
        : null,

      // Top-Left Minimal Plaque + Green-Headed Bamboo Tag Toggle
      h(
        'div',
        { className: 'tm07-top-left' },
        h('div', { className: 'tm07-plaque' }, `${chamber} · ${cal.eraName}${formatYearCn(cal.eraYear)}${cal.season || ''}`),
        h(
          'button',
          {
            type: 'button',
            className: 'tm07-bamboo-toggle',
            onClick: () => {
              sound('click', props.playSfx);
              setDrawerOpen(!drawerOpen);
            },
          },
          drawerOpen ? '收起绿头签' : '换召臣妃'
        )
      ),

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'square', onClick: () => goBackMap(props) }),

      // Optional Floating Green-Headed Bamboo Slips Drawer (hidden by default!)
      drawerOpen
        ? h(
            'div',
            { className: 'tm07-bamboo-drawer' },
            h(
              'div',
              { className: 'tm07-drawer-tabs' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab' + (subjectKind === 'minister' ? ' active' : ''),
                  onClick: () => {
                    sound('click', props.playSfx);
                    setSubjectKind('minister');
                    if (ministers[0]) setSubjectId(ministers[0].id);
                  },
                },
                '前朝臣工'
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab' + (subjectKind === 'consort' ? ' active' : ''),
                  onClick: () => {
                    sound('click', props.playSfx);
                    setSubjectKind('consort');
                    if (consorts[0]) setSubjectId(consorts[0].id);
                  },
                },
                '内廷六宫'
              )
            ),
            pool.map(item =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  className: 'tm07-slip-item' + (activeSubject?.id === item.id ? ' active' : ''),
                  onClick: () => {
                    sound('scroll', props.playSfx);
                    setSubjectId(item.id);
                    setDrawerOpen(false);
                  },
                },
                `${item.name} · ${item.officeTitle || item.title || ''}`
              )
            )
          )
        : null,

      // Left Stage: Frameless Transparent Stage Sprite (zero frame/box!)
      activeSubject
        ? h(
            'div',
            { className: 'tm07-actor-stage' },
            SpriteAura
              ? h(SpriteAura, {
                  src: actorSpriteUrl,
                  alt: activeSubject.name,
                  mood: 'candle',
                  speaking: true,
                  enterKey: activeSubject.id,
                  height: '100%',
                  maxWidth: '100%',
                })
              : actorSpriteUrl
                ? h('img', {
                    src: actorSpriteUrl,
                    alt: activeSubject.name,
                    className: 'tm-stage-sprite-img tm-sprite-speaking',
                  })
                : h('div', { style: { fontSize: '24px', color: '#F4E9D5' } }, activeSubject.name)
          )
        : null,

      // Optional History Scroll Popover
      historyOpen
        ? h(
            'div',
            { className: 'tm07-history-pop' },
            h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#E2C37E' } },
              h('strong', null, `暖阁起居注前文（共 ${lines.length} 节）`),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab',
                  onClick: () => setHistoryOpen(false),
                },
                '合卷'
              )
            ),
            assignments.map(assignment => h('div', { key: assignment.caseId || assignment.title, style: { marginBottom: '12px', lineHeight: 1.7 } },
              h('strong', null, assignment.title + ' · ' + assignment.status),
              h('div', null, [
                assignment.handlerName && '经手人 ' + assignment.handlerName,
                assignment.requested && '请领 ' + assignment.requested + ' 两',
                assignment.spent != null && assignment.fund + '实付 ' + assignment.spent + ' 两',
                assignment.extraSpent && '续办另支 ' + assignment.extraSpent + ' 两',
                assignment.returnDue && ['准行', '半额试办', '交接复核'].includes(assignment.status) && '第 ' + assignment.returnDue + ' 月复命',
              ].filter(Boolean).join(' · ')),
              assignment.rescript && h('div', null, '原批「' + assignment.rescript + '」'),
              assignment.report && h('div', null, assignment.report.evidence),
              assignment.finalRescript && h('div', null, '复批「' + assignment.finalRescript + '」'))),
            letters.slice().reverse().map(item => h('p', { key: item.caseId }, letterSummary(item))),
            lines.length === 0
              ? h('div', { style: { fontSize: '13px', color: '#BBAE95' } }, '今日尚无起居注奏对录。')
              : lines.map(ln =>
                  h(
                    'div',
                    {
                      key: ln.id,
                      style: {
                        padding: '6px 10px',
                        marginBottom: '6px',
                        borderLeft: '2px solid #B8954F',
                        fontSize: '13.5px',
                        lineHeight: 1.65,
                      },
                    },
                    ln.speaker ? h('strong', { style: { color: '#E8B86A' } }, `${ln.speaker}：`) : null,
                    h('span', null, ln.text)
                  )
                )
          )
        : null,

      // Bottom Translucent Black-Gold Xuan Dialogue Stage Box (1:1 vs Concept Art 07)
      h(
        'div',
        { className: 'tm07-dialogue-box' },
        h('div', { className: 'tm07-vrole-tag' }, roleLabel),

        h(
          'div',
          { className: 'tm07-speech-col' },
          h(
            'div',
            { className: 'tm07-speech-meta' },
            h(
              'span',
              null,
              activeSubject
                ? `${activeSubject.name}${latestLine?.emotion ? ` · ${latestLine.emotion}` : ''}`
                : chamber
            ),
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
              latestCounsel
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm07-drawer-tab active',
                      style: { padding: '2px 9px' },
                      disabled: busy || latestLine.adopted || !!counselBlocked,
                      'data-teach': 'adopt', title: latestCounsel.label,
                      onClick: () => {
                        onIntent(createPlayerIntent('EXECUTE_OPS', { counselLineId: latestLine.id }), {
                          sfx: 'seal',
                          sealText: '政令已办',
                        });
                      },
                    },
                    (latestLine.adopted ? '已办 · ' : counselBlocked ? counselBlocked + ' · ' : '施行 · ') + latestCounsel.label.replace(/^(准奏|准其密策)：/, '')
                  )
                : null,
              hasHook
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm07-drawer-tab active',
                      style: { padding: '2px 9px' },
                      disabled: busy,
                      onClick: () => {
                        onIntent(
                          createPlayerIntent('EXECUTE_OPS', {
                            ops: [
                              { type: 'BLACKMAIL_MINISTER', ministerId: activeSubject.id },
                              { type: 'CONSUME_MINISTER_HOOK', ministerId: activeSubject.id },
                            ],
                          }),
                          { sfx: 'seal', sealText: '亮档施压' }
                        );
                      },
                    },
                    song ? '亮出皇城司密报' : '亮出厂卫密揭'
                  )
                : null,
              returnItem && !additional && h('button', {
                type: 'button', className: 'tm07-drawer-tab', disabled: busy,
                onClick: () => askQuestion(assignment.title + '还有别的办法吗？若朕不再拨银，谁来担这份代价？'),
              }, '追问 · 不加银'),
              returnItem && !reviewing && h('button', {
                type: 'button', className: 'tm07-drawer-tab active', disabled: busy,
                onClick: () => props.onNavigate(V4_SCREENS.MEMORIAL_DESK, { memorialId: returnItem.id, optionId: additional?.id }),
              }, '阅复命折'),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm07-drawer-tab',
                  style: { padding: '2px 9px' },
                  onClick: () => {
                    sound('scroll', props.playSfx);
                    setHistoryOpen(!historyOpen);
                  },
                },
                historyOpen ? '收起前文' : assignment || letters.length ? '核对旧旨与前文' : `前文 (${lines.length})`
              )
            )
          ),
          h('div', { className: 'tm07-speech-line' },
            latestLine && h('div', { style: { color: '#f4d189', fontSize: '14px' } },
              additional ? '原折已添「' + additional.label + '」 · 批红才生效'
                : reviewing ? '听取本人意见 · 回阅原折后批红'
                : latestLine.adopted ? '此议已办 · 可查纪事'
                : latestCounsel ? '臣下建议 · 确认施行后才生效' : '本次只问话，已记入起居注'),
            question && h('div', { style: { color: '#dec393', fontSize: '13px' } }, '朕问 · ' + question),
            latestLine ? latestLine.text : openingLine),
          h(
            'div',
            { className: 'tm07-ask-row' },
            h('input', {
              type: 'text',
              className: 'tm07-ask-input',
              'data-teach': 'compose', value: askText,
              disabled: busy || !activeSubject,
              placeholder: talkHint + ' · 向' + (activeSubject?.name || '臣妃') + '发问…', title: talkHint,
              'aria-label': '暖阁天子垂询',
              onChange: e => setAskText(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) askQuestion(askText);
              },
            }),
            (latestLine || assignment) && !askText && h('button', {
              type: 'button', className: 'tm07-drawer-tab', disabled: busy, title: followUp,
              onClick: () => setAskText(followUp),
            }, assignment ? '问' + assignment.title : '拟追问'),
            h(
              'button',
              {
                type: 'button',
                className: 'tm07-ask-btn',
                disabled: busy || !askText.trim() || !activeSubject,
                'data-teach': 'ask', onClick: () => askQuestion(askText),
              },
              busy ? '奏对中…' : '宣谕'
            )
          )
        )
      )
    );
  };
}
