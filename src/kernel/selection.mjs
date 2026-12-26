import { eraTemplate } from '../data/scenarios/reign-language.mjs';
import { imperialExamScore } from './imperial-benefits.mjs';
import { selectionPortraits } from './portraits.mjs';
import { SeededRng } from './rng.mjs';
import { EXAM_CANDIDATE_POOL, HAREM_CANDIDATE_POOL } from '../data/candidates.mjs';

const PROFILES = {
  military: ['边备', '先遣小队踏勘驿路，再让各堡轮番屯田。急在通粮，险在分兵。', '边军缺粮，你先办哪一件事？'],
  fiscal: ['钱谷', '若只拿一本总账上殿，陛下看到的永远是平账。请以船户的收条，对州县的发单。', '不用加税，如何查清亏空？'],
  integrity: ['考成', '臣愿从自己的乡里查起。先张榜公示实征数，让乡民带着完粮的小票来辨。', '若查到你的同乡，你如何处置？'],
  grace: ['礼乐', '旧谱里有一段无声的拍子，留给乐工换气。我也想给在宫里当差的人，留一日喘息。', '你最想给宫中添一条什么规矩？'],
  wit: ['文墨', '我愿把宫人识字的课挪到晚膳后。她们要是能自己读家书，便不用把心事交给旁人。', '若由你掌书，第一件事是什么？'],
  clan: ['持家', '我出阁前常替母亲管账。亲眷来求情，最难的便是头一回。只好把用度一笔笔写给众人看。', '若外家来求赏，你如何拒绝？'],
};

const EXAM_NAMES = ['林砚舟','沈廷简','夏衡','许怀川','孟闻道','罗之桢','谷澄','陆承远','徐望舒','方树德','严问渠','叶长清','崔知行','邹允平','季清和'];
const PALACE_NAMES = ['姜令仪','卢清晏','温知微','方南枝','贺兰舟','韩疏桐','陶绮云','苏月白','梅见雪','沈含章','江采蘅','陆岚','孙锦书','林清圆','乔晚晴'];

export function selectionRoster(state, kind) {
  const exam = kind === 'exam';
  const people = Object.values(exam ? state.court.ministers : state.harem.consorts);
  const taken = new Set(people.map(p => p.name));
  const rng = new SeededRng(state.meta.seed).fork('selection:' + kind + ':' + state.meta.turn + ':' + people.length);
  const pool = exam ? EXAM_CANDIDATE_POOL : HAREM_CANDIDATE_POOL;
  const tracks = exam ? ['military', 'fiscal', 'integrity'] : ['grace', 'wit', 'clan'];
  const portrait = selectionPortraits(state, exam);
  return tracks.map(track => {
    const matches = pool.filter(item => (exam ? item.focus : item.preference) === track);
    const available = matches.filter(item => !taken.has(item.name));
    const profile = eraTemplate(state.meta.scenarioId, rng.pick(available.length ? available : matches));
    const names = (exam ? EXAM_NAMES : PALACE_NAMES).filter(name => !taken.has(name));
    let name = profile.name;
    if (!exam || taken.has(name)) {
      name = names.length ? rng.pick(names) : '';
      const family = exam ? '沈夏周陈方林许孟陆徐' : '卫温姚谢陶周沈程唐苏';
      const given = exam ? '文怀清仲敬绍彦思允志' : '清云令若明素昭怀静晚';
      const ending = exam ? '修远简甫行礼平安之衡' : '兰玉荷月霜蕊柔秋微竹';
      for (let i = 0; !name && i < 1000; i++) {
        const n = (i + people.length * 37) % 1000;
        const next = family[n % 10] + given[Math.floor(n / 10) % 10] + ending[Math.floor(n / 100)];
        if (!taken.has(next)) name = next;
      }
      if (!name) name = family[0] + '承' + taken.size;
    }
    taken.add(name);
    const [skill, answer, question] = eraTemplate(state.meta.scenarioId, PROFILES[track]);
    const id = ['trial', state.meta.turn, people.length, track].join('_');
    const halfQuestion = exam ? '只拨一万五千两，你先办什么，缓办什么？' : '若内帑只给五千两，你先办什么，缓办什么？';
    const halfAsked = state.chronicle.audienceLines.some(line =>
      line.subjectId === id && line.dialogueRole === 'question' && line.text === halfQuestion);
    const candidate = { ...profile, name, spriteKey: portrait(track) };
    const publicProfile = {
      id, name, skill, question, answer, halfQuestion, halfAsked, spriteKey: candidate.spriteKey,
      title: exam ? candidate.specialty : candidate.personality,
      origin: exam ? candidate.examEssay : candidate.clanName + ' · 拟封' + candidate.rankTitle,
      traits: exam ? { 治政: imperialExamScore(state.emperor, candidate.governance), 声望: candidate.prestige }
        : { 初始恩宠: candidate.favor, 健康: candidate.health },
    };
    return { candidate, publicProfile, track };
  });
}
