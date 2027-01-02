import { V4_SCREENS, createPlayerIntent, formatSilverWan } from '../contracts.mjs';
import { orderTerms, edictPreviewText, personalMemorial, memorialSubjectId } from '../../kernel/order-terms.mjs';

export function createMemorialDeskScreen({
  DESK_COURT_CSS, React, renderReturnSeal, h, CinnabarSeal, SmokeFx,
  assetUrl, sound, goBackMap, useMemorialDraft,
}) {
  function HandwrittenEdict({ props, memorial, personal, onDone }) {
    const [text, setText] = useMemorialDraft(props, memorial);
    const [preview, setPreview] = React.useState(null);
    const [writing, setWriting] = React.useState(!memorial?.options?.length || Boolean(text));
    async function check() {
      try {
        const result = await props.onPreviewFreeform(text.trim(), memorial?.id);
        setPreview({ text, revision: props.data.meta.actionRevision, note: result.status + ' · ' + edictPreviewText(props.data, result) });
      } catch {
        setPreview({ text, revision: props.data.meta.actionRevision, note: '暂时无法核算，请稍后再试。' });
      }
    }
    async function send() {
      const ok = await props.onIntent(createPlayerIntent('FREEFORM_EDICT', {
        text: text.trim(), memorialId: memorial?.id || null,
      }), { sfx: 'seal', sealText: memorial ? '御笔亲批' : '钦此颁旨' });
      if (ok !== false) {
        setText('');
        setPreview(null);
        onDone();
      }
    }
    return h('div', { className: 'tm02-hand' },
      memorial?.options?.length > 0
        ? h('button', { className: 'tm02-write-toggle', type: 'button', 'aria-expanded': writing,
            onClick: () => setWriting(!writing) }, writing ? '收起手书' : text ? '继续手书 · 已留草稿' : '另拟朱批')
        : h('strong', null, memorial ? '亲批此折' : '亲拟圣旨'),
      writing && h('div', { className: 'tm02-ai-box' },
        personal && h('small', null, '手书可写折中批法或对应拨款，留批语则原折留中。'),
        h('textarea', {
          className: 'tm02-ai-textarea', value: text, maxLength: 320, disabled: props.busy,
          placeholder: personal ? '写折中批法，如「半额试办」' : '如「发内帑一万两」。点六科预核可先看影响。',
          'aria-label': '御笔手写朱批或圣旨', onChange: e => setText(e.target.value),
        }),
        preview?.text === text && preview.revision === props.data.meta.actionRevision && h('small', { role: 'status' }, '预核 · ' + preview.note),
        h('div', { className: 'tm02-ai-head' },
          props.onPreviewFreeform && h('button', { className: 'tm02-nav-arrow', type: 'button',
            disabled: props.busy || !text.trim(), onClick: check }, '六科预核'),
          h('button', { className: 'tm02-lacquer-btn crimson', type: 'button',
            disabled: props.busy || !text.trim(), onClick: send }, props.busy ? '办理中…' : memorial ? '核对另批' : '核对手旨'))));
  }

  return function MemorialDeskScreen(props) {
    const { data, busy, onIntent, onNavigate, navContext } = props;
    const memorials = data.courtView.pendingMemorials;
    const [focus, setFocus] = React.useState(navContext || {});
    const current = memorials.find(m => m.id === focus.memorialId) || memorials[0];
    const index = memorials.indexOf(current);
    const first = current?.category === 'first_assignment';
    const personal = personalMemorial(current);
    const subjectId = memorialSubjectId(current);
    const minister = data.courtView.ministers[subjectId];
    const subject = minister || data.haremView.consorts[subjectId];
    const options = (current?.options || []).map(opt => {
      const label = String(opt.label).replace(/^朱批[:：]\s*/, '');
      const terms = orderTerms(data, opt.ops);
      return { ...opt, ...terms, label: personal ? label.split(' · ')[0] : label,
        effect: terms.effect || (personal && label.split(' · ').slice(1).join(' · ')) || '留中归档，不另调钱粮' };
    });
    const selected = current && current.id === focus.memorialId && options.find(opt => opt.id === focus.optionId);
    const bg = assetUrl('bg_02_imperial_desk.jpg', props.resolveAssetUrl);
    const esp = data.espionageView;
    const agent = data.meta.scenarioId === 'song_1140' ? '亲事官' : '缇骑';
    const investigating = current?.authorId && esp.missions?.some(m => m.targetMinisterId === current.authorId);
    const canInvestigate = minister && !investigating && !esp.hooks?.[minister.id]?.investigated && esp.agentsActive < esp.agentsTotal;
    const fiscal = data.fiscalView;
    const last = data.chronicleView.journal?.at(-1);

    function turnPage(id) {
      sound('scroll', props.playSfx);
      setFocus({ memorialId: id });
    }
    function ask() {
      const question = first ? '这份' + current.title + '，你准备如何验明成效？'
        : personal ? current.title + '，照朕上次批的银数，办到了哪一步？拿什么作证，还有什么难处？'
        : '这份' + current.title + '，' + (selected ? '若按「' + selected.label + '」办，' : '') + '谁得益，谁要吃亏？';
      onNavigate(V4_SCREENS.STAGE_AUDIENCE, {
        subjectKind: minister ? 'minister' : 'consort', subjectId, question,
        returnDesk: { ...navContext, memorialId: current.id, optionId: selected?.id },
      });
    }
    async function approve() {
      const ok = await onIntent(createPlayerIntent('RESOLVE_MEMORIAL_OPTION', {
        memorialId: current.id, optionId: selected.id,
      }), { sfx: 'seal', sealText: personal ? selected.label : '御笔朱批' });
      if (ok !== false) setFocus({});
    }
    function investigate() {
      if (!canInvestigate) return onNavigate(V4_SCREENS.JINYIWEI_WEB);
      return onIntent(createPlayerIntent('EXECUTE_OPS', {
        ops: [{ type: 'DISPATCH_JINYIWEI_INVESTIGATION', targetMinisterId: current.authorId }],
      }), { sfx: 'whisper' });
    }

    return h('section', { className: 'tm02-root tm-scene-stage', 'aria-label': '御案批红' },
      h('style', null, DESK_COURT_CSS),
      h('div', { className: 'tm-v4-bg-plate', style: bg ? { backgroundImage: 'url("' + bg + '")' } : undefined }),
      SmokeFx && h(SmokeFx, { position: 'desk', x: '65.5%', y: '0%', width: 120, height: 195 }),
      h('div', { className: 'tm02-topbar-meta' },
        current ? h('select', { 'aria-label': '待批奏折目录', value: current.id, disabled: busy,
          onChange: e => turnPage(e.target.value) },
          memorials.map((m, i) => h('option', { key: m.id, value: m.id },
            (i + 1) + '/' + memorials.length + '  ' + (m.urgency === 'urgent' ? '急 · ' : '') + m.title))) : '御案',
        memorials.length > 1 && h('button', { type: 'button', className: 'tm02-nav-arrow', disabled: busy,
          onClick: () => turnPage(memorials[(index + 1) % memorials.length].id) }, '下折 ›')),
      renderReturnSeal({ label: props.returnLabel || '回紫禁城', variant: 'plaque', onClick: () => goBackMap(props) }),
      h('div', { className: 'tm02-book-frame', key: current?.id || 'edict' },
        h('div', { className: 'tm02-page' },
          current ? h(React.Fragment, null,
            h('div', { className: 'tm02-mem-head' },
              h('div', { className: 'tm02-mem-title-row' },
                current.urgency === 'urgent' && h('span', { className: 'tm02-urgent-dot' }, '急奏'),
                h('h2', { className: 'tm02-mem-title' }, current.title)),
              h('div', { className: 'tm02-ai-head' },
                h('span', { className: 'tm02-mem-author' }, current.authorName || '廷臣'),
                subject && h('button', { type: 'button', className: 'tm02-chip', disabled: busy, onClick: ask },
                  '问' + subject.name + '本人'))),
            h('div', { className: 'tm02-mem-body' }, current.excerpt),
            current.cabinetDraft && h('div', { className: 'tm02-cabinet-card' },
              h('strong', null, data.meta.scenarioId === 'song_1140' ? '宰执拟议　' : '内阁票拟　'), current.cabinetDraft.replace(/^内阁票拟[:：]\s*/, '')),
            current.secretWhisper ? h('div', { className: 'tm02-whisper-card' }, '密报　' + current.secretWhisper)
              : current.whisperLocked && !personal && h('div', { className: 'tm02-whisper-card' },
                investigating ? '已派' + agent + '，等候回报。' : canInvestigate ? '若疑奏臣有隐情，可派一名' + agent + '查访。' : '可查阅密档。',
                h('button', { type: 'button', className: 'tm02-nav-arrow', disabled: busy, onClick: investigate },
                  canInvestigate ? '密查' + minister.name : '北镇抚司')))
            : h('h2', { className: 'tm02-mem-title' }, '案头已清，本月奏折悉数归档'),
          h('div', { className: 'tm02-ledger' },
            h('strong', null, '户部报数'),
            h('span', null, '太仓账面 ' + formatSilverWan(fiscal.treasuryReported)),
            h('span', null, '内帑 ' + formatSilverWan(fiscal.innerTreasury)),
            h('span', null, '欠饷 ' + formatSilverWan(fiscal.arrearsReported))),
          last?.title === '御笔朱批' && h('div', { className: 'tm02-last', role: 'status' },
            '上折已批 · ' + (last.changes?.slice(0, 3).join(' · ') || last.text))),
        h('div', { className: 'tm02-page' },
          options.length > 0 && h(React.Fragment, null,
            h('div', { className: 'tm02-ai-head' },
              h('h2', { className: 'tm02-mem-title' }, first ? '初任请示' : personal ? '复命验收' : '择一批复'),
              h('small', null, personal && !first && options.length === 2 ? '可问本人，另寻省银的办法' : '先看利弊，批红后生效')),
            h('div', { className: 'tm02-opt-list' }, options.map((opt, i) =>
              h('button', { key: opt.id, type: 'button', 'data-teach': opt.blocked ? undefined : 'option', 'aria-pressed': selected?.id === opt.id,
                className: 'tm02-opt-card' + (selected?.id === opt.id ? ' active' : ''), disabled: busy,
                onClick: () => {
                  sound('brush', props.playSfx);
                  setFocus({ memorialId: current.id, optionId: opt.id });
                } },
                h('span', { className: 'tm02-opt-card-title' },
                  opt.id === 'personal' && personal ? (subject?.name || '本人') + '补议　' + opt.label : '方案' + '一二三四'[i] + '　' + opt.label),
                h('span', { className: 'tm02-opt-card-sub' }, opt.effect),
                opt.blocked && h('strong', null, opt.blocked)))),
            selected && h('div', { className: 'tm02-rescript', 'aria-live': 'polite' },
              h('div', null, selected.rescriptText),
              first && ['pilot', 'half'].includes(selected.id) && h('small', null, '下月由' + (subject?.name || '承办人') + '带凭据复命。'),
              h('div', { className: 'tm02-ai-head' },
                CinnabarSeal && h(CinnabarSeal, { text: '御览之宝', size: 38 }),
                h('button', { type: 'button', className: 'tm02-lacquer-btn crimson',
                  'data-teach': 'approve', disabled: busy || Boolean(selected.blocked), onClick: approve },
                  '批红 · ' + (personal ? selected.label : '方案' + '一二三四'[options.indexOf(selected)]))))),
          h(HandwrittenEdict, { props, memorial: current, personal, onDone: () => setFocus({}) }))));
  };
}
