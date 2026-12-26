import { createPlayerIntent } from '../contracts.mjs';
import { WRITING_SAMPLES } from './writing-samples.mjs';

const MODE_LABELS = { direct: '酒馆直写', character: '角色扮演', ensemble: '场记协作', actor: '人物决策' };
const SCENE_LABELS = { court: '朝议', audience: '暖阁', theater: '私晤', palace: '后宫', exam: '殿试', selection: '选秀', dream: '梦兆' };

const LAB_STYLE = `
.tm-trial {display:grid; gap:12px; line-height:1.65}
.tm-trial-bar {display:flex; align-items:center; flex-wrap:wrap; gap:8px}
.tm-trial select,.tm-trial button {font:inherit;color:#563b21;border:1px solid #ae905f;background:#fff8e6;cursor:pointer;padding:4px 10px;border-radius:3px}
.tm-trial button[aria-pressed=true] {background:#285348;color:#fff4dc}
.tm-trial p {margin:0}
.tm-trial .tm-trial-papers {display:grid;gap:10px; grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr))}
.tm-trial .tm-trial-entry {text-align:left;display:flex;flex-direction:column;gap:5px;padding:10px 14px;box-shadow:inset 0 0 0 3px #f5ebd5}
.tm-trial-entry:hover {border-color:#8c2217}
.tm-trial-entry b {color:#852118}
.tm-trial-entry span {white-space:pre-wrap;font-size:14px}
.tm-trial-entry small {margin-top:auto;color:#6c5235}
.tm-trial-entry[aria-pressed=true] :is(small,b) {color:#ffe0a0}
.tm-trial summary {cursor:pointer;color:#7d211b}
`;

function shuffledPapers(papers) {
  const order = [...papers];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function createWritingLab(React) {
  const h = React.createElement;
  return function WritingLab({ config, draft, setDraft, initialScene, busy, sendIntent }) {
    const [scene, setScene] = React.useState(initialScene);
    const [shown, setShown] = React.useState('');
    const [running, setRunning] = React.useState(false);
    const sample = WRITING_SAMPLES[scene];
    const scores = config.writingScores?.[scene];
    const count = Number(scores?.direct?.count || 0);
    const key = scene + '-' + count;
    const revealed = shown === key;
    const papers = React.useMemo(() => {
      const rows = count ? Object.entries(scores).map(([strategy, row]) => {
        const oldSample = sample.rows.find(item => item.strategy === strategy);
        return {
          strategy,
          text: row.text || oldSample?.text || '本轮尚未保存样稿，请重新评测。',
          ms: Number.isFinite(Number(row.ms)) ? Number(row.ms) : null,
          reward: Number.isFinite(Number(row.mean)) ? Number(row.mean.toFixed(1)) : null,
          note: row.note || '这份成绩只有历史均分，没有保存匿名评语。请重新评测。',
        };
      }) : sample.rows;
      return shuffledPapers(rows);
    }, [key]);
    const selected = draft.writingChoices[scene];
    const best = count ? papers.filter(paper => paper.reward !== null).slice().sort((a, b) => b.reward - a.reward)[0]?.strategy || sample.best : sample.best;
    const choose = mode => {
      setShown(key);
      setDraft(prev => ({
        ...prev, writingMode: 'auto', writingChoices: { ...prev.writingChoices, [scene]: mode },
      }));
    };
    const run = async () => {
      setRunning(true);
      try {
        await sendIntent(createPlayerIntent('RUN_WRITING_TRIAL', { scene }));
      } finally {
        setRunning(false);
      }
    };
    return h('section', { className: 'tm-trial' },
      h('style', null, LAB_STYLE),
      h('div', { className: 'tm-trial-bar' },
        Object.entries(SCENE_LABELS).map(([id, label]) => h('button', {
          key: id, type: 'button', 'aria-pressed': scene === id, disabled: running,
          onClick: () => { setScene(id); setShown(''); },
        }, label))),
      h('p', null, count ? sample.liveQuestion : sample.question),
      h('div', { className: 'tm-trial-bar' },
        h('strong', null, revealed ? '点另一篇可改选' : '点选最想接下去的一篇'),
        h('small', null, count ? '本局重写 · 第' + count + '轮' : 'Astra 6.3 两轮匿名样稿 · 免费试读'),
        h('button', { type: 'button', onClick: () => setShown(revealed ? '' : key) },
          revealed ? '隐藏写法' : '直接揭晓')),
      h('div', { className: 'tm-trial-papers' }, papers.map((paper, index) =>
        h('button', {
          type: 'button', className: 'tm-trial-entry', key: paper.strategy,
          'aria-pressed': revealed && selected === paper.strategy, onClick: () => choose(paper.strategy),
        },
          h('b', null, '甲乙丙丁'[index] + (revealed ? ' · ' + MODE_LABELS[paper.strategy] +
            (paper.reward === null ? ' · 待重评' : '　' + paper.reward + (count ? ' 均分' : ' 综合分')) +
            (paper.ms === null ? '' : ' · ' + (paper.ms / 1000).toFixed(1) + ' 秒') : '卷')),
          h('span', null, paper.text),
          revealed && h('small', null, paper.note)
        )
      )),
      h('div', { className: 'tm-trial-bar' },
        h('label', null, SCENE_LABELS[scene] + '用法　', h('select', {
          value: selected || '', disabled: draft.writingMode !== 'auto',
          onChange: e => choose(e.target.value),
        }, h('option', { value: '' }, '自动' + (revealed ? ' · ' + MODE_LABELS[best] : '')),
        Object.entries(MODE_LABELS).map(([id, name]) => h('option', { key: id, value: id }, name)))),
        h('label', null, '全局　', h('select', {
          value: draft.writingMode, onChange: e => {
            const mode = e.target.value;
            setDraft(prev => ({ ...prev, writingMode: mode }));
          },
        }, h('option', { value: 'auto' }, '按场景选'),
        Object.entries(MODE_LABELS).map(([id, name]) => h('option', { key: id, value: id }, name)))),
      ),
      h('details', null,
        h('summary', null, '写法区别与本局重评'),
        h('p', null, '酒馆直写直接接话，角色扮演强调立场与旧事。场记协作先梳理事实和矛盾，人物决策先据原话决定举证、让步或拒绝。后两者每轮多一次调用。'),
        h('p', null, '自动选择参考两轮综合成绩。本局重评会使用已保存的酒馆模型，依次写四篇、换序评两遍，共 8 次调用。成功后立即更新本局自动评分和样稿，保留手选偏好。'),
        h('button', { type: 'button', disabled: busy || running, onClick: run },
          running ? '正在写稿与复评…' : '用本局模型重评' + SCENE_LABELS[scene]))
    );
  };
}
