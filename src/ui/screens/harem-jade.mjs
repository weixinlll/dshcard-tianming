import { createPalaceInvitation } from '../components/palace-invitation.mjs';
import { weeklyOrderBlocked } from '../../kernel/weekly-actions.mjs';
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
  const PalaceInvitation = createPalaceInvitation({ React, assetUrl, resolveSprite });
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
    const [invitation, setInvitation] = React.useState(props.navContext?.invitation || null);
    React.useEffect(() => {
      props.onTabletsChange?.(Boolean(invitation));
      return () => props.onTabletsChange?.(false);
    }, [Boolean(invitation)]);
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

    const evening = selected?.evening;
    const matter = evening?.matter;
    const invite = tab => setInvitation({ id: selected.id, tab });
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
    const latestEvtText = extractChamberText(recentEvents.findLast(event => event.consortId === selected?.id));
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
            `${c.name}${c.confined ? '·冷' : c.evening?.matter?.stage === 'answer' ? '·信' : c.pregnancyMonths ? '·喜' : ''}`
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
                      'data-teach': 'pageant', onClick: () => props.onOpenSelection('palace'),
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

                h('div', { style: { display: 'grid', gap: '7px' } },
                  h('button', {
                    type: 'button', className: 'tm08-vintage-btn crimson',
                    style: { width: '100%', padding: '10px 12px', fontSize: '16px', letterSpacing: '0.2em' },
                    'data-teach': 'flip', onClick: () => setInvitation({}),
                  }, '翻牌子'),
                  selected.confined
                    ? h('button', { type: 'button', className: 'tm08-sub-btn', disabled: busy,
                        onClick: () => runChamberAction('pardon', 'seal', '解除禁足') }, '解除禁足')
                    : h('div', { className: 'tm08-action-grid-sub', style: { gridTemplateColumns: matter ? 'repeat(3,1fr)' : '1fr 1fr' } },
                        h('button', { type: 'button', className: 'tm08-sub-btn', onClick: () => invite('相伴') }, '约她相见'),
                        matter && h('button', { type: 'button', className: 'tm08-sub-btn', onClick: () => invite('心事') },
                          matter.stage === 'answer' ? '拆回信' : matter.stage === 'waiting' ? '看留话' : '她的心事'),
                        h('button', { type: 'button', className: 'tm08-sub-btn', onClick: () => invite('亲近') }, '亲近'))),
                !selected.confined && evening && h('div', { className: 'tm08-heart-whisper' },
                  evening.relation, ' · 「', evening.letter || evening.invitation, '」'),
                !selected.confined && matter && h('div', { className: 'tm08-echo-slip' },
                  h('strong', null, matter.title, ' · '),
                  matter.stage === 'answer' ? '回信到了，点「拆回信」定夺。' : matter.message),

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
                        h('button', { type: 'button', className: 'tm08-curb-seal', style: { background: '#9C7328' }, disabled: busy || selected.confined || ['empress', 'imperial_noble_consort'].includes(selected.rankId), onClick: () => runChamberAction('promote', 'seal', '晋封位分') }, '晋封位分'),
                        h('button', { type: 'button', className: 'tm08-curb-seal', style: { background: '#3F5266' }, disabled: busy || selected.confined, onClick: () => runChamberAction('cold_palace', 'drum', '禁足冷宫') }, '禁足冷宫'),
                        ...heirs.map(child => {
                          const ops = [{ type: 'TUTOR_IMPERIAL_HEIR', heirId: child.id }];
                          const done = weeklyOrderBlocked(data, ops);
                          return h('button', {
                            key: child.id, type: 'button', className: 'tm08-curb-seal',
                            style: { background: '#2E564C' },
                            disabled: busy || child.talent >= 100 || Boolean(done),
                            onClick: () => onIntent(createPlayerIntent('EXECUTE_OPS', { ops }), { sfx: 'brush' }),
                          }, child.name + ' · ' + (child.talent >= 100 ? '器识已满' : done || '开经筵'));
                        }),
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

                h('div', { className: 'tm08-tavern-hint' },
                  selected.familyNews && h('div', null, selected.familyNews.eraLabel + ' · ' + selected.familyNews.cause),
                  h('button', { type: 'button', className: 'tm08-curb-seal', disabled: busy || selected.confined, onClick: () =>
                    onNavigate(V4_SCREENS.STAGE_AUDIENCE, {
                      subjectKind: 'consort', subjectId: selected.id, returnHarem: selected.id,
                      question: selected.familyNews ? '外家这件事，你有什么话想同朕说？' : '今日若由你自己拿主意，最想办哪件事？',
                    }) }, selected.familyNews ? '问问外家的事' : '去暖阁说话'))
              )
            : null
        ),
        h('div', { className: 'tm08-scroll-roller', 'aria-hidden': 'true' })
      ),
      invitation && h(PalaceInvitation, {
        data, busy, onIntent, resolveAssetUrl: props.resolveAssetUrl, playSfx: props.playSfx,
        playCue: props.playCue, start: invitation, select: setSelectedConsortId, onClose: () => setInvitation(null),
      })
    );
  };
}
