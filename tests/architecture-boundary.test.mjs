import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { UI_BUNDLE_ORDER } from '../build.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const srcRoot = resolve(here, '../src');

function walkCodeFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkCodeFiles(full, out);
    } else if (/\.(mjs|js)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

function extractImports(sourceText) {
  const specs = [];
  const importRegex = /\b(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  const dynamicRegex = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  let m;
  while ((m = importRegex.exec(sourceText)) !== null) specs.push(m[1]);
  while ((m = dynamicRegex.exec(sourceText)) !== null) specs.push(m[1]);
  return specs;
}

test('卡包客户端包含界面静态引用的全部本地模块', () => {
  const files = new Set(UI_BUNDLE_ORDER.map(file => resolve(here, '..', file)));
  for (const file of files) {
    for (const spec of extractImports(readFileSync(file, 'utf8'))) {
      if (!spec.startsWith('.')) continue;
      assert.ok(files.has(resolve(dirname(file), spec)), relative(srcRoot, file) + ' 缺少打包依赖 ' + spec);
    }
  }
});

function classifyPath(absPath) {
  const rel = relative(srcRoot, absPath).split(sep);
  return {
    layer: rel[0], // data | kernel | domains | ai | ui | host
    subModule: rel[1] || null,
    relPath: rel.join('/'),
  };
}

test('Architecture Guardrail 1: Zero cross-coupling between sibling Domain modules & strict layer dependency direction', () => {
  const files = walkCodeFiles(srcRoot);
  assert.ok(files.length >= 12, 'Expected modular source files in src/');

  const violations = [];

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const fromInfo = classifyPath(file);
    const imports = extractImports(text);

    for (const spec of imports) {
      if (!spec.startsWith('.')) continue;
      const targetAbs = resolve(dirname(file), spec);
      const toInfo = classifyPath(targetAbs);

      // Rule A: Layer 0 (data) cannot import logic layers
      if (fromInfo.layer === 'data' && toInfo.layer !== 'data') {
        violations.push(`${fromInfo.relPath} (data) illegally imports ${toInfo.relPath}`);
      }

      // Rule B: Layer 1 (kernel) cannot import domains, ai, ui, or host
      if (fromInfo.layer === 'kernel' && !['kernel', 'data'].includes(toInfo.layer)) {
        violations.push(`${fromInfo.relPath} (kernel) illegally imports upper layer ${toInfo.relPath}`);
      }

      // Rule C: Layer 2 (domains) CANNOT import sibling domains, ai, ui, or host!
      if (fromInfo.layer === 'domains') {
        if (!['domains', 'kernel', 'data'].includes(toInfo.layer)) {
          violations.push(`${fromInfo.relPath} (domain) illegally imports ${toInfo.relPath}`);
        }
        if (toInfo.layer === 'domains' && toInfo.subModule !== fromInfo.subModule) {
          violations.push(
            `SIBLING_DOMAIN_COUPLING: ${fromInfo.relPath} directly imports sibling domain "${toInfo.subModule}" (${toInfo.relPath})`
          );
        }
      }

      // Rule D: Layer 3 (ai) cannot import ui or host
      if (fromInfo.layer === 'ai' && ['ui', 'host'].includes(toInfo.layer)) {
        violations.push(`${fromInfo.relPath} (ai) illegally imports ${toInfo.relPath}`);
      }

      // Rule E: Layer 4a (ui) cannot import domains or host directly
      if (fromInfo.layer === 'ui' && ['domains', 'host'].includes(toInfo.layer)) {
        violations.push(`${fromInfo.relPath} (ui) illegally imports ${toInfo.relPath}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Architecture boundary violations detected:\n${violations.join('\n')}`);
});

test('Architecture Guardrail 2: Deterministic Kernel & Domains strictly forbid Math.random() and Date.now()', () => {
  const deterministicDirs = [join(srcRoot, 'kernel'), join(srcRoot, 'domains')];
  const violations = [];

  for (const dir of deterministicDirs) {
    for (const file of walkCodeFiles(dir)) {
      const text = readFileSync(file, 'utf8');
      const rel = relative(srcRoot, file).replaceAll(sep, '/');
      if (/\bMath\.random\s*\(/.test(text)) {
        violations.push(`${rel} uses forbidden Math.random() — use SeededRng.fork() instead`);
      }
      if (/\bDate\.now\s*\(/.test(text)) {
        violations.push(`${rel} uses forbidden Date.now() — keep rules pure & deterministic`);
      }
    }
  }

  assert.deepEqual(violations, []);
});
