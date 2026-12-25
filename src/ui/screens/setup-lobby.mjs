import { V4_ART_ASSETS, createPlayerIntent } from '../contracts.mjs';

/**
 * Layer 4a `00_水墨卷轴开国门扉` — Museum-Grade Two-Scroll Imperial Entry Gate
 * Authentic Song-Ming celadon-jade rollers, aged woven Xuan paper, antique-gold key-fret corners,
 * young-emperor cameo portrait, and tactile carved crimson & gilded-lacquer seals.
 */

export function createSetupLobbyScreen({ React, primitives, atmosphereFx = null, resolveAssetUrl = null, playSfx = null }) {
  const h = React.createElement;
  const { CinnabarSeal, ReturnToMapSeal, HuiwenCorners, SilkPortraitMount } = primitives;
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
    const emperorUrl = typeof resolveAssetUrl === 'function' ? resolveAssetUrl(V4_ART_ASSETS.portraits.emperorYoung) : '';
    const customSeal = sealText || `受命于天${eraName}${dynastyName}`;

    const startHistorical = () => {
      playSfx?.('bell');
      onInaugurate(
        createPlayerIntent('SELECT_SCENARIO', {
          mode: 'historical',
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
                  label: '回紫禁城',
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
          h('p', { className: 'tm-lobby-tagline' }, '十二时辰活态大明 · 朝堂批红与紫禁夜行')
        ),

        h(
          'div',
          { className: 'tm-lobby-scrolls' },
          // Left Hanging Silk Scroll: One-Click Historical Ming 1627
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
                    { style: { display: 'flex', alignItems: 'center', gap: '12px' } },
                    emperorUrl
                      ? h(SilkPortraitMount, {
                          src: emperorUrl,
                          alt: '崇祯天子御容',
                          width: 66,
                          height: 82,
                          variant: 'framed',
                          warmCandle: true,
                          showCorners: false,
                          fallbackLabel: '帝',
                        })
                      : null,
                    h(
                      'div',
                      null,
                      h('div', { className: 'tm-lobby-card-kicker' }, '卷壹 · 史实危局 · 即刻临朝'),
                      h('h3', { className: 'tm-lobby-card-h3' }, '《崇祯元年 · 1627》')
                    )
                  ),
                  h(CinnabarSeal, { text: '受命于天既寿永昌', size: 74 })
                ),
                h(
                  'p',
                  { style: { fontSize: '14px', lineHeight: 1.85, color: 'var(--tm-ink-sub)', margin: '14px 0 10px' } },
                  '信王朱由检初登大宝，晨起乾清宫听政、早朝朱批边关欠饷与陕北旱荒、午后退朝燕居、夜访前门与椒房对戏。韩爌、毕自严、袁崇焕、王承恩与周皇后皆怀活人心思。'
                ),
                h(
                  'div',
                  { className: 'tm-rescript-quote', style: { fontSize: '13.5px' } },
                  '御驾直入紫禁皇城，上朝批奏、内政钱粮、天下战事、后宫选秀与微服出宫皆由圣意自定。'
                )
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'tm-crimson-btn',
                  style: { width: '100%', padding: '12px 18px', fontSize: '16px' },
                  disabled: busy,
                  onClick: startHistorical,
                },
                busy ? '司礼监备驾中…' : '钤盖御宝 · 即刻临朝'
              )
            ),
            h('div', { className: 'tm-lobby-roller-bar', 'aria-hidden': 'true' })
          ),

          // Right Hanging Silk Scroll: Custom Fictional Dynasty Charter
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
                    h('div', { className: 'tm-lobby-card-kicker' }, '卷贰 · 自定国统 · 万象新朝'),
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
        )
      )
    );
  };
}
