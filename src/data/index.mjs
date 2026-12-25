import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  for (const value of Object.values(obj)) {
    deepFreeze(value);
  }
  return obj;
}

function loadJson(relPath) {
  const fullPath = resolve(here, relPath);
  return deepFreeze(JSON.parse(readFileSync(fullPath, 'utf8')));
}

export const CORE_BALANCE = loadJson('./balance/core-balance.json');
export const MING_FRAMEWORK = loadJson('./institutions/ming-framework.json');
export const MING_MACRO_MAP = loadJson('./geography/ming-macro-map.json');
export const SCENARIO_CHONGZHEN_1627 = loadJson('./scenarios/ming-1627-chongzhen.json');
export const CUSTOM_DYNASTY_LEXICON = loadJson('./scenarios/custom-dynasty-lexicon.json');
export const MEMORIAL_CATALOG = loadJson('./events/memorial-catalog.json');
export const EMERGENT_TWIST_DECK = loadJson('./events/emergent-twist-deck.json');
export const AFTER_COURT_SCENES = loadJson('./events/after-court-scenes.json');
export const KUNYU_WORLD_MAP = loadJson('./geography/kunyu-world-map.json');
