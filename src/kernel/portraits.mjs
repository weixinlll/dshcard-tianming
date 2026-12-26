import { SeededRng } from './rng.mjs';

const sprite = key => 'sprite_' + key + '.webp';
const lady = n => sprite('lady_' + String(n).padStart(2, '0'));
const LADIES = {
  grace: [3, 7, 8, 9, 13, 16, 18, 24, 26, 29].map(lady),
  wit: [2, 4, 5, 6, 14, 17, 20, 22, 27, 30].map(lady),
  clan: [1, 10, 11, 12, 15, 19, 21, 23, 25, 28].map(lady),
};
const ALL_LADIES = Object.values(LADIES).flat();
const ORIGINAL_CAST = {
  c_empress_zhou: sprite('empress_zhou'),
  c_consort_tian: lady(23),
  c_consort_yuan: lady(6),
  c_consort_chen: lady(9),
};
const LEGACY = /^sprite_consort_(?:tian|yuan|noble|scholar|dancer)\.webp$/;

function chooseLady(rng, track, used) {
  const preferred = (LADIES[track] || []).filter(file => !used.has(file));
  const available = preferred.length ? preferred : ALL_LADIES.filter(file => !used.has(file));
  return rng.pick(available.length ? available : ALL_LADIES);
}

// Reserve already assigned faces first, including those saved by earlier versions.
export function palacePortraits(state) {
  const faces = {};
  const missing = [];
  for (const [id, person] of Object.entries(state.harem?.consorts || {})) {
    if (!person) continue;
    const file = person.spriteKey;
    if (id === 'ming_1542_jiajing.fanghuanghou' && (!file || file === lady(24))) faces[id] = sprite('fanghuanghou');
    else if (id === 'ming_1542_jiajing.shufei' && (!file || file === lady(6))) faces[id] = sprite('shufei');
    else if (file && !LEGACY.test(file)) faces[id] = file;
    else if (ORIGINAL_CAST[id]) faces[id] = ORIGINAL_CAST[id];
    else missing.push(id);
  }
  const used = new Set(Object.values(faces));
  const rng = new SeededRng(state.meta.seed);
  for (const id of missing) {
    faces[id] = chooseLady(rng.fork(id), '', used);
    used.add(faces[id]);
  }
  return faces;
}

export function selectionPortraits(state, exam) {
  const assigned = exam ? [] : Object.values(palacePortraits(state));
  const used = new Set(assigned);
  const slate = new Set();
  const rng = new SeededRng(state.meta.seed).fork('portraits:' + state.meta.turn + ':' + used.size);
  return track => {
    if (exam) {
      const fields = ['military', 'fiscal', 'integrity'];
      return sprite('exam_' + (fields.includes(track) ? track : rng.pick(fields)));
    }
    // After exhausting the gallery, rotate the least-used faces without duplicating a finalist.
    if (ALL_LADIES.every(file => used.has(file))) {
      const remaining = ALL_LADIES.filter(file => !slate.has(file));
      const counts = remaining.map(file => assigned.filter(current => current === file).length);
      const minimum = Math.min(...counts);
      remaining.forEach((file, index) => {
        if (counts[index] === minimum) used.delete(file);
      });
    }
    const file = chooseLady(rng, track, used);
    slate.add(file);
    used.add(file);
    return file;
  };
}

const COURT = {
  m_han_kuang: 'senior_minister',
  m_wang_chengen: 'wang_chengen',
  m_wang_yongguang: 'civil_minister',
  m_bi_ziyan: 'bi_ziyan',
  m_xu_guangqi: 'xu_guangqi',
  m_yuan_chonghuan: 'yuan_chonghuan',
  'song_1140.zhangjun': 'zhangjun',
  'ming_1582.zhangsiwei': 'zhangsiwei',
  'ming_1582.lishengliang': 'lishengliang',
  'ming_1542_jiajing.luobang': 'lubing',
  'ming_1542_jiajing.yansongjunior': 'yanshifan',
  'ming_1542_jiajing.taozhongwen': 'taozhongwen',
  'ming_1542_jiajing.panjixun': 'panjixun',
  m_qiao_yunshang: 'elder_cabinet',
  m_liu_zongzhou: 'censor_qingliu',
  m_luo_yangxing: 'guard_chief',
  m_zhou_kui: 'nobleman',
};

const GENERIC_OFFICIAL = /^sprite_(?:court_eunuch|revenue_scholar|scientist|war_general|civil_minister|guard_chief|nobleman)\.webp$/;

export function courtPortrait(id, saved) {
  if (saved && !GENERIC_OFFICIAL.test(saved)) return saved;
  return Object.hasOwn(COURT, id) ? sprite(COURT[id]) : saved || null;
}

const ENVOYS = {
  joseon: 'joseon', japan: 'japan', ryukyu: 'ryukyu', annam: 'ryukyu',
  siam: 'siam', malacca: 'malacca', luzon: 'luzon',
  taiwan: 'holland', java: 'holland', australia: 'holland', holland: 'holland',
  india: 'portugal', europe_west: 'portugal', cape_good_hope: 'portugal',
  persia: 'persia', samarkand: 'persia', mecca: 'mecca', cairo: 'mecca',
  malindi: 'malindi', moscow: 'moscow', ottoman: 'ottoman',
  england: 'england', papal_rome: 'rome', california: 'luzon',
  mexico: 'luzon', brazil: 'portugal', americas: 'luzon',
};

export function envoyPortrait(id) {
  return ENVOYS[id] ? sprite('envoy_' + ENVOYS[id]) : null;
}
