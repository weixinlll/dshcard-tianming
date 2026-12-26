import { V4_SCREENS, createPlayerIntent, formatSilverWan } from '../contracts.mjs';
import { HAREM_V4_RANK_TABS } from './palace-war-chronicle-data.mjs';

export function createHaremJadeScreen({
  PALACE_WAR_CSS,
  React,
  resolveAssetUrl,
  playSfx,
  resolveSprite,
  renderReturnSeal,
  renderStatBar,
  h,
  SnowFx,
  SpriteAura,
  assetUrl,
  sound,
  goBackMap,
 }) {
  return function HaremJadeScreen(props) {
    const { data, busy, onIntent, onNavigate } = props;
    const harem = data?.haremView || {
      consorts: {},
      heirs: [],
      clanPopulation: 0,
      annualClanStipendLoad: 0,
      recentChamberEvents: [],
    };
    const consorts = Object.values(harem.consorts || {});
    const ministers = Object.values(data?.courtView?.ministers || {});

    const [selectedConsortId, setSelectedConsortId] = React.useState(props.navContext?.subjectId || consorts[0]?.id || '');
    const [detailsOpen, setDetailsOpen] = React.useState(false);
    const selected = consorts.find(c => c.id === selectedConsortId) || consorts[0] || null;
    const pageSize = 4;
    const selectedPage = Math.floor(Math.max(0, consorts.indexOf(selected)) / pageSize);
    const [page, setPage] = React.useState(selectedPage);
    React.useEffect(() => setPage(selectedPage), [selectedPage, selected?.id]);
    const pages = Math.ceil(consorts.length / pageSize);
    const bgUrl = assetUrl('bg_08_kunning_snow.jpg', props.resolveAssetUrl);
    const consortSpriteUrl = selected ? assetUrl(resolveSprite(selected), props.resolveAssetUrl) : '';

    const kinMinisters = selected?.clanId ? ministers.filter(m => m.clanId === selected.clanId) : [];
    const kinSummary =
      kinMinisters.length > 0
        ? kinMinisters
            .map(k => `${k.name}（${k.officeId ? k.officeTitle : '闲住/革职'} · 威望 ${k.prestige}）`)
            .join('、')
        : selected?.clanName
          ? `门第：${selected.clanName}（暂无前朝显宦）`
          : '清门出身 · 无前朝外戚干政';

    const heirs = harem.heirs || [];
    const chamberMemories = Array.isArray(selected?.bedchamberMemories) ? selected.bedchamberMemories : [];
    const recentEvents = Array.isArray(harem.recentChamberEvents) ? harem.recentChamberEvents : [];

    const curIntimacy = Number(selected?.intimacy ?? 50);
    const curFavor = Number(selected?.favor ?? 0);
    const curJealousy = Number(selected?.jealousy ?? 0);
    const curPreg = Number(selected?.pregnancyMonths ?? 0);
    const whisperUnlocked = Boolean(selected && (curIntimacy >= 50 || curFavor >= 75));
    const computeInnerWhisper = c => {
      if (!c) return '';
      const cid = String(c.id || '');
      const arch = String(c.personaArchetype || '');
      if ((c.pregnancyMonths || 0) > 0) {
        return '腹中骨肉一日日稳了……只要陛下肯常来看臣妾，外头那些风言风语，皆不足挂齿。';
      }
      if (c.confined) {
        return '窗外雪冷，殿里炭火早灰了……陛下当真忍心，连一句软话都不肯赐吗？';
      }
      if ((c.jealousy || 0) >= 60) {
        if (cid.includes('empress') || arch === 'dignified_empress') return '后宫雨露本该均沾，偏陛下今夜才想起坤宁宫……旁人若恃宠越矩，臣妾可未必纵容。';
        if (arch === 'exotic_dancer' || cid.includes('chen')) return '宫里姐姐们一个个端得那样庄重，可陛下看着奴家跳舞时，眸光明明滚烫得很呐……';
        if (arch === 'gentle_scholar' || cid.includes('yuan')) return '臣妾不善争锋，只怕哪日连在廊下吹笛给陛下听的工夫，也叫旁人占了去。';
        return '她凭什么事事压我一头？陛下今晚既然来了，可别再提那边的名字……';
      }
      if (cid.includes('empress') || arch === 'dignified_empress') {
        return '前朝风波难测，臣妾只愿夜深炭暖时，替陛下把皱着的眉头轻轻抚平。';
      }
      if (arch === 'exotic_dancer' || cid.includes('chen')) {
        return '这深宫的灯烛亮得出奇，可奴家最喜欢的，还是红纱帐落下时陛下压低的呼吸声。';
      }
      if (arch === 'gentle_scholar' || cid.includes('yuan')) {
        return '陛下若烦闷，不妨来听半卷新诗、一曲清笛……臣妾不要凤印，只要这一盏共饮的灯。';
      }
      return '金步摇虽重，比不得陛下回眸一笑；只要圣心系在此处，满殿寒霜也作春风。';
    };
    const extractChamberText = entry => {
      if (!entry) return '';
      if (typeof entry === 'string') return entry;
      if (typeof entry === 'object') {
        const body = entry.summary || entry.note || entry.text || entry.label || entry.title || '';
        const lbl = entry.actionLabel && entry.note && !entry.summary ? `${entry.actionLabel}：` : '';
        return body ? `${lbl}${body}` : '';
      }
      return '';
    };
    const latestMemText = chamberMemories.length > 0 ? extractChamberText(chamberMemories.at(-1)) : '';
    const latestEvtText = recentEvents.length > 0 ? extractChamberText(recentEvents.at(-1)) : '';
    const latestEcho = latestMemText
      ? { tag: '御前闺记', text: latestMemText }
      : latestEvtText
        ? { tag: '宫闱回响', text: latestEvtText }
        : null;

    const runChamberAction = (action, sfxKind, sealLabel) => {
      if (!selected || busy) return;
      onIntent(
        createPlayerIntent('HAREM_CHAMBER_INTIMATE', {
          consortId: selected.id,
          action,
        }),
        { sfx: sfxKind, sealText: sealLabel }
      );
    };

    return h(
      'section',
      { className: 'tm08-root tm-scene-stage', 'aria-label': '坤宁宫雪夜与后宫玉牒' },
      h('style', null, PALACE_WAR_CSS),
      h('div', {
        className: 'tm-v4-bg-plate',
        style: bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined,
      }),
      SnowFx ? h(SnowFx, { density: 42, intensity: 0.95 }) : null,

      // Top-left Consort Quick Switcher Pills
      h(
        'div',
        { className: 'tm08-consort-badges' },
        pages > 1 && h('button', {
          type: 'button', className: 'tm08-turn', 'aria-label': '上一页妃嫔',
          onClick: () => setPage((page + pages - 1) % pages),
        }, '‹'),
        consorts.slice(page * pageSize, (page + 1) * pageSize).map(c =>
          h(
            'button',
            {
              key: c.id,
              type: 'button',
              'aria-pressed': selected?.id === c.id,
              className: 'tm08-roster-dot' + (selected?.id === c.id ? ' active' : ''),
              onClick: () => {
                sound('scroll', props.playSfx);
                setSelectedConsortId(c.id);
              },
            },
            h('img', { src: assetUrl(resolveSprite(c), props.resolveAssetUrl), alt: '' }),
            `${c.name}${(c.pregnancyMonths || 0) > 0 ? '·喜' : c.confined ? '·冷' : ''}`
          )
        ),
        pages > 1 && h('button', {
          type: 'button', className: 'tm08-turn', 'aria-label': '下一页妃嫔',
          onClick: () => setPage((page + 1) % pages),
        }, (page + 1) + '/' + pages + ' ›')
      ),

      // Top-Right Carved Return Seal
      renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'square', onClick: () => goBackMap(props) }),

      // Left Half: Frameless Full-Height Transparent Stage Sprite standing in the snow courtyard!
      selected
        ? h(
            'div',
            { className: 'tm08-consort-figure' },
            SpriteAura
              ? h(SpriteAura, {
                  src: consortSpriteUrl,
                  alt: selected.name,
                  mood: 'moon',
                  speaking: true,
                  enterKey: selected.id,
                  height: '100%',
                  maxWidth: '100%',
                })
              : consortSpriteUrl
                ? h('img', {
                    src: consortSpriteUrl,
                    alt: selected.name,
                    className: 'tm-stage-sprite-img tm-sprite-speaking',
                  })
                : h('div', { style: { color: '#F5EBD8', fontSize: '24px' } }, selected.name)
          )
        : null,

      // Right Half: Celadon-Brocade Double-Roller Hanging Scroll (玉牒 · 六宫与宠幸仪注)
      h(
        'aside',
        { className: 'tm08-jade-scroll-wrap' },
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' }),
        h(
          'div',
          { className: 'tm08-scroll-body' },
          h('div', { className: 'tm08-scroll-banner' }, '玉牒 · 后宫与宠幸'),

          // Left-edge 4 vertical golden rank tabs (supports switching across multiple consorts of same rank)
          h(
            'div',
            { className: 'tm08-rank-rail' },
            HAREM_V4_RANK_TABS.map(tab => {
              const matchedList = consorts.filter(c => c.rankId === tab.rankId);
              const matched = matchedList[0] || null;
              const isActive = Boolean(selected && matchedList.some(c => c.id === selected.id));
              return h(
                'button',
                {
                  key: tab.rankId,
                  type: 'button',
                  className: 'tm08-rank-tab' + (isActive ? ' active' : ''),
                  disabled: !matched,
                  onClick: () => {
                    if (!matchedList.length) return;
                    sound('scroll', props.playSfx);
                    const curIdx = matchedList.findIndex(c => c.id === selected?.id);
                    const next = matchedList[(curIdx + 1) % matchedList.length];
                    setSelectedConsortId(next.id);
                  },
                },
                tab.label
              );
            })
          ),

          // Inner Aged Xuan Jade Scroll Content (clean primary surface + collapsible details drawer)
          selected
            ? h(
                'div',
                { className: 'tm08-xuan-inner' },
                h(
                  'div',
                  { className: 'tm08-consort-title', style: { flexWrap: 'wrap', gap: '7px' } },
                  h('span', null, `${selected.name} · ${selected.title || selected.rankTitle || '六宫嫔御'}`),
                  (selected.pregnancyMonths || 0) > 0
                    ? h('span', { className: 'tm08-status-chip pregnant' }, `喜脉 · 第${selected.pregnancyMonths}月`)
                    : null,
                  selected.confined
                    ? h('span', { className: 'tm08-status-chip cold' }, '冷宫禁足')
                    : null,
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-select-consort-btn',
                      disabled: busy,
                      title: '逐人面询、册封，或另荐人选',
                      onClick: () => props.onOpenSelection('palace'),
                    },
                    '钦选秀女'
                  )
                ),

                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '5px' } },
                  renderStatBar({ label: '恩宠', value: selected.favor, displayValue: String(selected.favor), tone: 'ink' }),
                  renderStatBar({ label: '情愫', value: selected.intimacy ?? 50, displayValue: String(selected.intimacy ?? 50), tone: 'cinnabar' }),
                  renderStatBar({ label: '醋意', value: selected.jealousy ?? 20, displayValue: String(selected.jealousy ?? 20), tone: (selected.jealousy ?? 20) >= 60 ? 'cinnabar' : 'gold' }),
                  renderStatBar({ label: '凤体', value: selected.health, displayValue: String(selected.health), tone: 'celadon' })
                ),

                // Primary Bedchamber CTA + 4 Clean Chamber Actions
                h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: '7px' } },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm08-vintage-btn crimson',
                      style: { width: '100%', padding: '10px 12px', fontSize: '15px', letterSpacing: '0.2em' },
                      disabled: busy,
                      onClick: () => runChamberAction('bedchamber', 'lantern', '红帐侍寝'),
                    },
                    selected.confined ? '诏赦出冷宫 · 红帐侍寝' : '红帐侍寝'
                  ),
                  h(
                    'div',
                    { className: 'tm08-action-grid-sub' },
                    h(
                      'button',
                      { type: 'button', className: 'tm08-sub-btn', disabled: busy, onClick: () => runChamberAction('bathe', 'goblet', '赐浴更衣') },
                      '赐浴更衣'
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'tm08-sub-btn', disabled: busy, onClick: () => runChamberAction('wine', 'goblet', '合卺微醺') },
                      '合卺微醺'
                    ),
                    h(
                      'button',
                      { type: 'button', className: 'tm08-sub-btn', disabled: busy, onClick: () => runChamberAction('pillow_talk', 'lantern', '枕边密语') },
                      '枕边密语'
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'tm08-sub-btn',
                        style: { background: 'linear-gradient(180deg, #9A2A22 0%, #6D1711 100%)' },
                        disabled: busy,
                        title: `直启与${selected.name}的椒房夜话多轮 AI 长剧`,
                        onClick: async () => {
                          if (data?.emperorView) {
                            const ok = await onIntent(
                              createPlayerIntent('START_AFTER_COURT_SCENE', {
                                venueId: 'harem_night',
                                partnerKind: 'consort',
                                partnerId: selected.id,
                              }),
                              { sfx: 'lantern', sealText: '翻牌长剧' }
                            );
                            if (ok !== false) {
                              onNavigate?.(V4_SCREENS.AI_THEATER || 'ai_theater', {
                                venueId: 'harem_night',
                                subjectKind: 'consort',
                                subjectId: selected.id,
                              });
                            }
                          }
                        },
                      },
                      '翻牌长剧'
                    )
                  )
                ),

                // Phase 6.5: Unlocked Inner Whisper & Live Chamber Echo directly on main scroll
                whisperUnlocked
                  ? h('div', { className: 'tm08-heart-whisper' }, `心声：「${computeInnerWhisper(selected)}」`)
                  : h('div', { className: 'tm08-heart-whisper locked' }, `🔒 情愫达 50 窥探心声（当前 ${Math.round(curIntimacy)}）`),
                latestEcho && latestEcho.text
                  ? h(
                      'div',
                      { className: 'tm08-echo-slip' + (curJealousy >= 60 || curPreg > 0 ? ' alert' : '') },
                      h('strong', null, `${latestEcho.tag} ·`),
                      String(latestEcho.text)
                    )
                  : null,

                // Collapsible Details Drawer: Rites, Clan Links, Heirs, Chamber Memories & Rivalry Log
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm08-drawer-toggle',
                    onClick: () => {
                      sound('click', props.playSfx);
                      setDetailsOpen(!detailsOpen);
                    },
                  },
                  detailsOpen ? '收起礼制与玉牒详情 ▴' : '更多礼制与玉牒详情 ▾'
                ),

                detailsOpen
                  ? h(
                      'div',
                      { className: 'tm08-detail-drawer' },
                      h(
                        'div',
                        { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
                        h('button', { type: 'button', className: 'tm08-curb-seal', disabled: busy, onClick: () => runChamberAction('gift', 'bell', '赏赐珠翠') }, '赏赐珠翠'),
                        h('button', { type: 'button', className: 'tm08-curb-seal', style: { background: '#9C7328' }, disabled: busy || ['empress', 'imperial_noble_consort'].includes(selected.rankId), onClick: () => runChamberAction('promote', 'seal', '晋封位分') }, '晋封位分'),
                        h('button', { type: 'button', className: 'tm08-curb-seal', style: { background: '#3F5266' }, disabled: busy || selected.confined, onClick: () => runChamberAction('cold_palace', 'drum', '禁足冷宫') }, '禁足冷宫'),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm08-curb-seal',
                            style: { background: '#2E564C' },
                            disabled: busy || !heirs.length || heirs[0].talent >= 100,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'TUTOR_IMPERIAL_HEIR' }] }), { sfx: 'brush' }),
                          },
                          heirs.length ? '经筵育储' : '尚无皇嗣'
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'tm08-curb-seal',
                            disabled: busy || (harem.annualClanStipendLoad || 0) < 80000,
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops: [{ type: 'CURB_CLAN_STIPEND' }] }), { sfx: 'seal', sealText: '裁抑宗禄' }),
                          },
                          '裁抑宗禄'
                        )
                      ),
                      h('div', null, h('strong', { style: { color: '#9E221B' } }, '外戚关联：'), kinSummary),
                      h(
                        'div',
                        null,
                        h('strong', null, '皇嗣与宗禄：'),
                        `${heirs.length ? heirs.map(hr => `${hr.name}(器识${hr.talent})`).join('、') : '尚待诞育'} · 宗禄 ${formatSilverWan(harem.annualClanStipendLoad)}`
                      ),
                      latestMemText
                        ? h('div', { className: 'tm08-mem-line' }, `近夜闺记：${latestMemText}`)
                        : null,
                      latestEvtText
                        ? h('div', { style: { fontSize: '11px', color: '#7D281E' } }, `宫闱风波：${latestEvtText}`)
                        : null
                    )
                  : null,

                h(
                  'div',
                  { className: 'tm08-tavern-hint', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } },
                  h('span', null, '※ 侍寝/赐浴/微醺/密语直入红帐长文剧场，支持续写重写'),
                  typeof props.onOpenAiDispatch === 'function'
                    ? h(
                        'button',
                        {
                          type: 'button',
                          style: {
                            background: 'none',
                            border: '1px solid rgba(158, 34, 27, 0.35)',
                            color: '#8E2019',
                            borderRadius: '2px',
                            padding: '1px 6px',
                            fontSize: '10.5px',
                            fontFamily: 'inherit',
                            cursor: 'pointer',
                            flexShrink: 0,
                          },
                          onClick: () => props.onOpenAiDispatch(),
                        },
                        'AI设置'
                      )
                    : null
                )
              )
            : null
        ),
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' })
      )
    );
  };
}
