import { V4_ART_ASSETS, createPlayerIntent } from '../contracts.mjs';

/**
 * Layer 4a `00_水墨卷轴开国门扉` — Museum-Grade Two-Scroll Imperial Entry Gate
 * Authentic Song-Ming celadon-jade rollers, aged woven Xuan paper, antique-gold key-fret corners,
 * young-emperor cameo portrait, and tactile carved crimson & gilded-lacquer seals.
 */

export function createSetupLobbyScreen({ React, primitives, atmosphereFx = null, resolveAssetUrl = null, playSfx = null }) {
  const h = React.createElement;
  const { CinnabarSeal, ReturnToMapSeal, HuiwenCorners } = primitives;
  const LanternEmbersOverlay = atmosphereFx?.LanternEmbersOverlay || null;

  return function SetupLobbyScreen({
    busy = false,
    onInaugurate,
    onCancel,
    canCancel = false,
    isImmersed = false,
    onToggleImmersed = null,
    isOsFullscreen = false,
    onToggleOsFullscreen = null,
  }) {
    const [custom, setCustom] = React.useState(false);
    const [dynastyName, setDynastyName] = React.useState('大宸');
    const [eraName, setEraName] = React.useState('永昌');
    const [emperorName, setEmperorName] = React.useState('萧景琰');
    const [sealText, setSealText] = React.useState('受命于天永昌大宸');
    const [startYear, setStartYear] = React.useState(1580);
    const [difficulty, setDifficulty] = React.useState('balanced');
    const [seed, setSeed] = React.useState(20261225);
    const [showAdvanced, setShowAdvanced] = React.useState(false);

    const bgUrl =
      typeof resolveAssetUrl === 'function'
        ? resolveAssetUrl(V4_ART_ASSETS.backgrounds.forbiddenCityHall || V4_ART_ASSETS.backgrounds.map)
        : '';
    const folioTexUrl =
      typeof resolveAssetUrl === 'function'
        ? resolveAssetUrl(V4_ART_ASSETS.backgrounds.chronicleXuanFolio)
        : '';
    const scrollFolioStyle = folioTexUrl
      ? {
          backgroundImage: `linear-gradient(180deg, rgba(244, 236, 218, 0.72), rgba(228, 212, 180, 0.78)), url("${folioTexUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : undefined;
    const customSeal = sealText || `受命于天${eraName}${dynastyName}`;

    const startHistorical = scenarioId => {
      playSfx?.('bell');
      onInaugurate(
        createPlayerIntent('SELECT_SCENARIO', {
          mode: 'historical', scenarioId,
          seed: Number(seed) || 20261225,
        })
      );
    };

    const startCustom = () => {
      playSfx?.('bell');
      onInaugurate(
        createPlayerIntent('SELECT_SCENARIO', {
          mode: 'custom',
          dynastyName: dynastyName.trim() || '大宸',
          eraName: eraName.trim() || '永昌',
          emperorName: emperorName.trim() || '萧景琰',
          sealText: customSeal,
          startYear: Number(startYear) || 1580,
          difficulty,
          seed: Number(seed) || 15800815,
        })
      );
    };

    return h(
      'section',
      { className: 'tm-scene-stage tm-tone-dark tm-lobby-stage', 'aria-label': '天命山河 · 水墨卷轴开国门扉' },
      bgUrl ? h('img', { className: 'tm-scene-bg', src: bgUrl, alt: '' }) : null,
      h('div', { className: 'tm-lobby-veil', 'aria-hidden': 'true' }),
      LanternEmbersOverlay ? h(LanternEmbersOverlay, { mode: 'embers', density: 18, intensity: 0.75 }) : null,

      canCancel || typeof onToggleOsFullscreen === 'function' || typeof onToggleImmersed === 'function'
        ? h(
            'div',
            { className: 'tm-lobby-win-controls' },
            typeof onToggleOsFullscreen === 'function'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-ribbon-mini-btn',
                    title: isOsFullscreen ? '退出系统全屏' : '进入系统全屏',
                    onClick: onToggleOsFullscreen,
                  },
                  isOsFullscreen ? '⛶ 退出全屏' : '⛶ 全屏'
                )
              : null,
            typeof onToggleImmersed === 'function'
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'tm-ribbon-mini-btn',
                    title: isImmersed ? '显露酒馆顶栏以返回酒馆' : '恢复全屏沉浸模式',
                    onClick: onToggleImmersed,
                  },
                  isImmersed ? '返回酒馆' : '沉浸全屏'
                )
              : null,
            canCancel
              ? h(ReturnToMapSeal, {
                  label: '继续本局',
                  playSfx,
                  onClick: onCancel,
                })
              : null
          )
        : null,

      h(
        'div',
        { className: 'tm-lobby-inner' },
        h(
          'header',
          { className: 'tm-lobby-brand' },
          h('h1', { className: 'tm-lobby-title' }, '天 命 · 山 河'),
          h('div', { className: 'tm-lobby-divider', 'aria-hidden': 'true' }),
          h('p', { className: 'tm-lobby-tagline' }, custom ? '自定国号，开一代春秋' : '择一朝局，亲断天下事')
        ),

        !custom && h('div', { className: 'tm-lobby-choice-guide', role: 'note', style: { display: 'grid', gap: '4px', margin: '0 auto 16px', maxWidth: '760px', padding: '12px 18px', border: '1px solid rgba(205,170,91,.55)', borderRadius: '6px', background: 'rgba(28,21,15,.72)', color: '#f4e5c5', textAlign: 'center' } },
          h('strong', null, '第一次玩？按这个顺序即可'),
          h('span', null, '① 选一位皇帝　② 点「临朝」　③ 先问臣子　④ 看清代价后再用印'),
          h('small', null, '不需要预先配置 AI，也不用先看所有模块。每一步都能回到理政。')
        ),
        h(
          'div',
          { className: 'tm-lobby-scrolls' + (custom ? ' custom' : ' history') },
          !custom && [
            { id: 'song_1140', era: '南宋 · 绍兴十年', name: '赵构', image: 'zhaogou',
              title: '郾城之后', note: '适合想先体验战事和人物对话的人。岳飞请进，秦桧主和。先问军粮，再决定和战。', mode: '推荐第一次玩 · 自由治国 · 逐月推演' },
            { id: 'ming_1582', era: '明 · 万历十年', name: '朱翊钧', image: 'wanli',
              title: '先生去后', note: '适合想体验改革和财政的人。清丈田亩、修堤护漕、筹饷守蓟门。', mode: '第二次玩 · 自由治国 · 逐月推演' },
            { id: 'ming_1542_jiajing', era: '明 · 嘉靖二十一年', name: '朱厚熜', image: 'wanli',
              title: '西苑听政', note: '适合想体验内阁权力、东南海防、漕运与斋醮取舍的人。每笔银都要在海防、河工和内廷之间权衡。', mode: '海防开局 · 自由治国 · 逐月推演' },
            { id: 'ming_1627_chongzhen', era: '明 · 1627 年', name: '朱由检', image: 'emperor_young',
              title: '崇祯危局', note: '适合想直接挑战复杂朝局的人。九边欠饷、民变和党争会同时出现。', mode: '挑战开局 · 自由治国 · 逐月推演' },
          ].map(entry => h('div', { key: entry.id, className: 'tm-lobby-scroll-shell' },
            h('div', { className: 'tm-lobby-roller-bar' }),
            h('article', { className: 'tm-silk-scroll-card tm-lobby-card tm-history-card', style: scrollFolioStyle },
              h(HuiwenCorners, { color: '#9C7B3E', size: 22, inset: 9, opacity: 0.7 }),
              h('div', { className: 'tm-lobby-card-kicker' }, entry.era + ' · ' + entry.name),
              h('img', { src: resolveAssetUrl?.('sprite_' + entry.image + '.webp'), alt: entry.name }),
              h('h3', { className: 'tm-lobby-card-h3' }, entry.title),
              h('p', null, entry.note),
              h('small', null, entry.mode),
              h('button', { type: 'button', className: 'tm-crimson-btn', disabled: busy,
                onClick: () => startHistorical(entry.id) }, '临朝 · ' + entry.name)),
            h('div', { className: 'tm-lobby-roller-bar' }))),
          custom &&
          h(
            'div',
            { className: 'tm-lobby-scroll-shell' },
            h('div', { className: 'tm-lobby-roller-bar', 'aria-hidden': 'true' }),
            h(
              'article',
              { className: 'tm-silk-scroll-card tm-lobby-card', style: scrollFolioStyle },
              h(HuiwenCorners, { color: '#9C7B3E', size: 22, inset: 10, opacity: 0.72 }),
              h(
                'div',
                null,
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' } },
                  h(
                    'div',
                    null,
                    h('div', { className: 'tm-lobby-card-kicker' }, '自由治国 · 逐月推演'),
                    h('h3', { className: 'tm-lobby-card-h3' }, '《钦定架空王朝》')
                  ),
                  h(CinnabarSeal, { text: customSeal, size: 74 })
                ),
                h(
                  'div',
                  { className: 'tm-lobby-form-grid', style: { marginTop: '12px' } },
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '钦定国号'),
                    h('input', { value: dynastyName, maxLength: 6, onChange: e => setDynastyName(e.target.value) })
                  ),
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '改元年号'),
                    h('input', { value: eraName, maxLength: 6, onChange: e => setEraName(e.target.value) })
                  ),
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '天子御名'),
                    h('input', { value: emperorName, maxLength: 10, onChange: e => setEmperorName(e.target.value) })
                  ),
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '开局国运'),
                    h(
                      'select',
                      { value: difficulty, onChange: e => setDifficulty(e.target.value) },
                      h('option', { value: 'balanced' }, '中兴之象（太仓尚充）'),
                      h('option', { value: 'crisis' }, '末世危局（边饷流民）')
                    )
                  )
                ),
                h(
                  'div',
                  { style: { marginTop: '8px' } },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'tm-woodblock-btn',
                      style: { padding: '4px 10px', fontSize: '11.5px' },
                      onClick: () => setShowAdvanced(v => !v),
                    },
                    showAdvanced ? '收起宝玺篆文与因果种子 ▴' : '细定宝玺篆文 / 纪年 / 种子 ▾'
                  )
                ),
                showAdvanced
                  ? h(
                      'div',
                      { className: 'tm-lobby-form-grid', style: { marginTop: '8px' } },
                      h(
                        'div',
                        { className: 'tm-field' },
                        h('label', null, '传国宝玺篆文'),
                        h('input', { value: sealText, maxLength: 8, onChange: e => setSealText(e.target.value) })
                      ),
                      h(
                        'div',
                        { className: 'tm-field' },
                        h('label', null, '起始公历年'),
                        h('input', { type: 'number', value: startYear, onChange: e => setStartYear(e.target.value) })
                      ),
                      h(
                        'div',
                        { className: 'tm-field', style: { gridColumn: '1 / -1' } },
                        h('label', null, '天命因果种子'),
                        h('input', { type: 'number', value: seed, onChange: e => setSeed(e.target.value) })
                      )
                    )
                  : null
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-lacquer-btn',
                  style: { width: '100%', padding: '12px 18px', fontSize: '15.5px' },
                  disabled: busy,
                  onClick: startCustom,
                },
                busy ? '司礼监备驾中…' : `颁诏开国 · 临御${dynastyName || '新朝'}`
              )
            ),
            h('div', { className: 'tm-lobby-roller-bar', 'aria-hidden': 'true' })
          )
        ),
        h('button', { type: 'button', className: 'tm-lacquer-btn', disabled: busy,
          onClick: () => setCustom(!custom) }, custom ? '返回历史朝局' : '另立新朝 · 自定国号与年号')
      )
    );
  };
}
