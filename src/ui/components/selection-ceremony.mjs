import { actionPrice, meetingHint } from '../../kernel/action-cost.mjs';
import { createPlayerIntent } from '../contracts.mjs';
import { CEREMONY_STYLE } from '../theme/ceremony-style.mjs';

export function createSelectionCeremony(React) {
  const h = React.createElement;
  return function SelectionCeremony({ selection, data, onClose, onIntent, resolveAssetUrl, playSfx, busy, error }) {
    const exam = selection === 'exam';
    const [custom, setCustom] = React.useState(false);
    const [name, setName] = React.useState('');
    const [profile, setProfile] = React.useState('');
    const [index, select] = React.useState(0);
    const [drafts, setDrafts] = React.useState({});
    const [confirm, setConfirm] = React.useState(false);
    const [skip, setSkip] = React.useState(false);
    const candidates = data.shortlists[selection];
    const person = candidates[index];
    const lines = data.chronicleView.audienceLines.filter(line => line.subjectId === person.id);
    const current = lines.at(-1);
    const question = drafts[person.id] ?? (current ? '' : person.question);
    const setQuestion = text => setDrafts(prev => ({ ...prev, [person.id]: text }));
    const title = exam ? '御前殿试' : '御苑选秀';
    const decree = exam ? '钦点状元' : '册封入宫';
    const background = exam ? 'bg_04_golden_hall.jpg' : 'bg_23_taiye_garden_guqin.jpg';
    const cal = data.calendar;
    const interview = createPlayerIntent('INTERVIEW_CANDIDATE', { selection, candidateId: person.id });
    const price = actionPrice(interview, data.emperorView);
    const cannotAsk = Boolean(price.blocked) || data.emperorView.energy < price.cost;
    const ask = async text => {
      if (busy || cannotAsk || !text.trim()) return;
      const ok = await onIntent(createPlayerIntent('INTERVIEW_CANDIDATE', {
        ...interview.payload, text: text.trim(),
      }), { sfx: 'scroll', sealText: '' });
      if (ok !== false && text === question) setQuestion('');
    };
    const choose = async () => {
      if (!confirm) return setConfirm(true);
      const intent = exam ? 'HOLD_IMPERIAL_EXAM' : 'HOLD_HAREM_SELECTION';
      const choice = custom ? { chosenName: name.trim(), customPrompt: profile.trim() } : { candidateId: person.id };
      const ok = await onIntent(createPlayerIntent(intent, choice));
      if (ok !== false) onClose();
    };

    return h('section', {
      className: 'tm-rite' + (skip ? ' is-still' : '') + (exam ? ' exam' : ' palace'),
      role: 'dialog', 'aria-modal': true, 'aria-label': title,
      style: { backgroundImage: 'url("' + resolveAssetUrl(background) + '")' },
      onKeyDown: e => {
        if (e.key === 'Escape' && !busy) confirm ? setConfirm(false) : onClose();
      },
    },
      h('style', null, CEREMONY_STYLE),
      h('div', { className: 'tm-rite-curtain', 'aria-hidden': true }),
      h('div', { className: 'tm-rite-gold', 'aria-hidden': true }, Array.from({ length: 22 }, (_, i) =>
        h('i', { key: i, style: { left: ((i * 37) % 100) + '%', animationDelay: -(i * 0.84) + 's', animationDuration: (7 + i % 7) + 's' } })
      )),
      h('header', null,
        h('div', null, h('small', null, cal.eraName + cal.eraYear + '年 · ' + cal.month + '月'), h('h2', null, title)),
        h('p', null, exam ? '点选贡士阅卷，可亲自出题。择一人为状元，入翰林候任。' : '点选一人听她自述，亦可亲自问话。择一人入宫，或暂缓册封。'),
        h('button', {
          type: 'button', disabled: busy, onClick: () => { setCustom(!custom); setConfirm(false); },
        }, custom ? '回到名册' : '另荐人选'),
        h('button', { type: 'button', onClick: () => setSkip(!skip) }, skip ? '开启动效' : '关闭动效'),
        h('button', { type: 'button', disabled: busy, onClick: onClose }, '暂缓离席'),
      ),
      h('div', { className: 'tm-rite-body' },
        h('div', { className: 'tm-rite-lineup' }, candidates.map((p, i) =>
          h('button', {
            type: 'button', key: p.id, disabled: busy, 'aria-pressed': !custom && index === i,
            className: 'tm-rite-person', style: { '--entrance': i * 125 + 'ms' },
            onClick: () => { select(i); setConfirm(false); setCustom(false); playSfx('lantern'); },
          },
            h('img', { src: resolveAssetUrl(p.spriteKey), alt: '' }),
            h('span', null, p.skill), h('strong', null, p.name),
            h('small', null, p.title),
          )
        )),
        custom ? h('article', { className: 'tm-rite-paper' },
          h('h3', null, '另荐人选'),
          h('p', null, '按姓名和所长直接' + decree + '。用印后生成生平，名册中的三人本次不取。'),
          h('input', { maxLength: 10, value: name, disabled: busy || confirm, placeholder: '姓名',
            style: { flex: 'none' }, onChange: e => setName(e.target.value) }),
          h('input', { maxLength: 120, value: profile, disabled: busy || confirm, style: { flex: 'none' },
            placeholder: exam ? '所长，如熟知河道漕运' : '出身与才艺，如书香门第，善琴',
            onChange: e => setProfile(e.target.value) }),
          error && h('div', { role: 'alert' }, error),
          confirm && h('button', { type: 'button', disabled: busy, onClick: () => setConfirm(false) }, '再作斟酌'),
          h('button', { type: 'button', className: 'tm-rite-issue', disabled: busy || !name.trim(), onClick: choose },
            confirm ? '用印确认 · ' + name : decree)
        ) : h('article', { key: person.id, className: 'tm-rite-paper' },
          h('h3', null, person.name, h('small', null, exam ? '策论摘录' : person.origin)),
          exam && h('p', null, person.origin),
          exam && h('small', null, '治政已计圣学 +' + data.emperorView.benefits.scholarBonus + '，最高 95'),
          h('div', { className: 'tm-rite-stats' }, Object.entries(person.traits).map(([key, value]) =>
            h('span', { key }, key, h('b', null, value))
          )),
          h('div', { key: current?.id || person.id, className: 'tm-rite-reply', 'aria-live': 'polite' },
            current && h('small', null, '御问 · ' + lines.at(-2)?.text),
            h('blockquote', null, '「' + (current?.text || person.answer) + '」'),
            !confirm && h('small', null, meetingHint(interview, data.emperorView) + ' · 用印另计'),
          ),
          !confirm && (person.halfAsked
            ? h('small', { className: 'tm-rite-plan' }, '已议半额 · 获选后可在首任请示中批复')
            : h('button', {
                type: 'button', className: 'tm-rite-bargain', disabled: busy || cannotAsk,
                onClick: () => ask(person.halfQuestion),
              }, '追问 · ' + person.halfQuestion)),
          confirm
            ? h('div', { className: 'tm-rite-confirm' },
                h('strong', null, exam ? '授' + person.name + '侍读，列入吏部候补' : '将' + person.name + '录入后宫玉牒'),
                h('p', null, '下月起，御案将呈递' + person.name + '的第一件请示。' + (person.halfAsked ? '可批半额试办。' : '')),
                h('button', { type: 'button', disabled: busy, onClick: () => setConfirm(false) }, '再作斟酌'))
            : h('form', { onSubmit: event => { event.preventDefault(); ask(question); } },
                h('input', { value: question, disabled: busy, maxLength: 360, onChange: e => setQuestion(e.target.value), 'aria-label': '御前问话', placeholder: '写下你的追问…' }),
                h('button', { type: 'submit', 'data-teach': current ? undefined : 'interview', disabled: busy || cannotAsk || !question.trim() }, busy ? '候答…' : price.renew ? '续谈' : '面询')),
          error && h('div', { role: 'alert' }, error),
          h('button', { type: 'button', className: 'tm-rite-issue', 'data-teach': confirm ? 'appoint' : 'consider', disabled: busy, onClick: choose },
            confirm ? '用印确认 · ' + person.name : decree + ' · ' + person.name),
        )
      )
    );
  };
}
