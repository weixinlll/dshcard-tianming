import { createPlayerIntent } from '../contracts.mjs';

/**
 * Layer 4a `00_开国宝典与剧本择定卷` (Dual-Mode Historical Ming 1627 & Custom Fictional Dynasty Generator)
 */

export function createSetupLobbyScreen({ React, primitives }) {
  const h = React.createElement;
  const { WoodblockFolio, CinnabarSeal } = primitives;

  return function SetupLobbyScreen({ busy, onInaugurate, onCancel, canCancel = false }) {
    const [mode, setMode] = React.useState('historical');
    const [dynastyName, setDynastyName] = React.useState('大宸');
    const [eraName, setEraName] = React.useState('永昌');
    const [emperorName, setEmperorName] = React.useState('萧景琰');
    const [sealText, setSealText] = React.useState('受命于天永昌大宸');
    const [startYear, setStartYear] = React.useState(1580);
    const [difficulty, setDifficulty] = React.useState('balanced');
    const [seed, setSeed] = React.useState(20261225);

    const effectiveSeal = mode === 'historical' ? '受命于天既寿永昌' : sealText || `受命于天${eraName}${dynastyName}`;

    const handleStart = () => {
      if (mode === 'historical') {
        onInaugurate(
          createPlayerIntent('SELECT_SCENARIO', {
            mode: 'historical',
            seed: Number(seed) || 20261225,
          })
        );
      } else {
        onInaugurate(
          createPlayerIntent('SELECT_SCENARIO', {
            mode: 'custom',
            dynastyName,
            eraName,
            emperorName,
            sealText: effectiveSeal,
            startYear: Number(startYear) || 1580,
            difficulty,
            seed: Number(seed) || 15800815,
          })
        );
      }
    };

    return h(
      WoodblockFolio,
      {
        title: '天命宝典 · 择定国统与登极诏卷',
        runningNote: '史实危局与架空开国双轨驱动 · 宋明善本监制',
        headerExtra: canCancel
          ? h('button', { type: 'button', className: 'tm-btn', onClick: onCancel }, '返回当前朝局')
          : null,
      },
      h(
        'div',
        { className: 'tm-setup-wrap' },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: '14px' } },
          h(
            'div',
            { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } },
            h(
              'button',
              {
                type: 'button',
                className: 'tm-btn ' + (mode === 'historical' ? 'tm-btn-cinnabar' : ''),
                onClick: () => setMode('historical'),
              },
              '卷壹 · 史实大明《崇祯元年·1627》'
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'tm-btn ' + (mode === 'custom' ? 'tm-btn-cinnabar' : ''),
                onClick: () => setMode('custom'),
              },
              '卷贰 · 明制母版《自定义架空王朝》'
            )
          ),

          mode === 'historical'
            ? h(
                'div',
                { className: 'tm-scroll-card' },
                h(
                  'div',
                  { className: 'tm-card-head' },
                  h('h3', { className: 'tm-card-title' }, '大明崇祯元年 · 戊辰冬十一月'),
                  h('span', { className: 'tm-card-meta' }, '危局挽天倾 · 真实名臣谱系')
                ),
                h(
                  'p',
                  { style: { lineHeight: 1.85, fontSize: '14px', margin: '0 0 10px' } },
                  '信王朱由检入继大统，阉党新黜而朝堂党争暗涌：太仓见银匮乏，辽东宁锦与陕西三边积欠月饷，建州后金虎视关外，陕北旱荒流民初聚。内阁韩爌、户部毕自严、兵部袁崇焕、礼部徐光启、锦衣卫骆养性与中宫周皇后俱在朝列。'
                ),
                h(
                  'div',
                  { className: 'tm-field' },
                  h('label', null, '天命因果种子（相同种子保证100%确定性历史推演重放）'),
                  h('input', {
                    type: 'number',
                    value: seed,
                    onChange: e => setSeed(e.target.value),
                  })
                )
              )
            : h(
                'div',
                { className: 'tm-scroll-card' },
                h(
                  'div',
                  { className: 'tm-card-head' },
                  h('h3', { className: 'tm-card-title' }, '架空皇朝 · 钦定国号年号与传国玉玺'),
                  h('span', { className: 'tm-card-meta' }, '沿用内阁六部厂卫九边底层法度')
                ),
                h(
                  'div',
                  { className: 'tm-field-grid' },
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '钦定国号（如：大宸、大虞、大乾）'),
                    h('input', { value: dynastyName, maxLength: 6, onChange: e => setDynastyName(e.target.value) })
                  ),
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '改元年号（如：永昌、景和、昭武）'),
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
                    h('label', null, '传国宝玺篆文（四至八字）'),
                    h('input', { value: sealText, maxLength: 8, onChange: e => setSealText(e.target.value) })
                  ),
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '纪元起始公历年'),
                    h('input', { type: 'number', value: startYear, onChange: e => setStartYear(e.target.value) })
                  ),
                  h(
                    'div',
                    { className: 'tm-field' },
                    h('label', null, '天下开局气数'),
                    h(
                      'select',
                      { value: difficulty, onChange: e => setDifficulty(e.target.value) },
                      h('option', { value: 'balanced' }, '中兴之象（太仓充裕 · 吏治尚清）'),
                      h('option', { value: 'crisis' }, '末世危局（九边欠饷 · 流民四起）')
                    )
                  )
                ),
                h(
                  'div',
                  { className: 'tm-field', style: { marginTop: '10px' } },
                  h('label', null, '天命种子（决定百官姓氏、能力禀赋、外戚宗族联动与边患事件）'),
                  h('input', { type: 'number', value: seed, onChange: e => setSeed(e.target.value) })
                )
              )
        ),

        // Right-hand Jade Seal Preview & Coronation Trigger
        h(
          'aside',
          { className: 'tm-scroll-card', style: { textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' } },
          h('div', { style: { fontSize: '12px', letterSpacing: '0.18em', color: 'var(--tm-ink-sub)' } }, '传国御宝 · 朱砂钤印预览'),
          h(CinnabarSeal, { text: effectiveSeal, size: 124 }),
          h(
            'div',
            { style: { fontSize: '15px', fontWeight: 700, letterSpacing: '0.12em' } },
            mode === 'historical' ? '大明 · 崇祯元年' : `${dynastyName || '新朝'} · ${eraName || '元年'}元年`
          ),
          h(
            'p',
            { style: { fontSize: '12px', color: 'var(--tm-ink-muted)', lineHeight: 1.7, margin: 0 } },
            '四重博弈内核就绪：内阁批红执行率、户部明暗双账、锦衣卫把柄暗网、六民周期律 PSI 与前朝外戚联动。'
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'tm-btn tm-btn-cinnabar',
              style: { width: '100%', padding: '11px 16px', fontSize: '15px' },
              disabled: busy,
              onClick: handleStart,
            },
            busy ? '司礼监备驾中…' : '钤盖御宝 · 奉天登极'
          )
        )
      )
    );
  };
}
