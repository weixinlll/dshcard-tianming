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
