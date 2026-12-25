import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pluginManifestProblem } from './lib/plugin-manifest.mjs';
import { writeZipEntries, readZipEntries } from './lib/zip-entries.mjs';
import { GAME_MODE_NAME, PLUGIN_PACKAGE_NAME } from './src/host/game-mode-controller.mjs';

const here = dirname(fileURLToPath(import.meta.url));

const UI_BUNDLE_ORDER = [
  'src/ui/contracts.mjs',
  'src/ui/theme/chronicle-styles.mjs',
  'src/ui/components/primitives.mjs',
  'src/ui/components/ink-map-canvas.mjs',
  'src/ui/screens/setup-lobby.mjs',
  'src/ui/screens/workspace-screens.mjs',
  'src/ui/stage-adapter.mjs',
  'src/ui/app.mjs',
];

function stripEsmSyntax(source) {
  return source
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');
}

export async function compileDshClientBundle() {
  const chunks = [];
  for (const rel of UI_BUNDLE_ORDER) {
    const raw = await readFile(resolve(here, rel), 'utf8');
    chunks.push(`// --- ${rel} ---\n${stripEsmSyntax(raw).trim()}`);
  }

  const clientCode = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(PLUGIN_PACKAGE_NAME)},
  factory: require => {
    const React = require('react');
    const { createPortal } = require('react-dom');

${chunks.join('\n\n')}

    return {
      name: ${JSON.stringify(PLUGIN_PACKAGE_NAME)},
      inject: ['tavernUi'],
      apply(ctx) {
        const hostUi = ctx.tavernUi;
        let latestPerceived = null;

        const ui = createTianmingUi({
          React,
          createPortal,
          previewFreeformHandler: ({ text }) =>
            hostUi.callHost(${JSON.stringify(PLUGIN_PACKAGE_NAME + ':preview-edict')}, {
              text,
              perceivedView: latestPerceived,
            }),
        });

        function WrappedPageView(props) {
          latestPerceived = props.data || null;
          return React.createElement(ui.PageView, props);
        }

        const pageView = {
          name: ${JSON.stringify(GAME_MODE_NAME)},
          presentation: 'page',
          render: WrappedPageView,
          lobby: ui.LobbyView,
        };

        let stageSupported = false;
        const stageView = {
          ...pageView,
          presentation: 'stage',
          get stage() {
            stageSupported = true;
            return {
              scene(props) {
                latestPerceived = props.data || null;
                return ui.stage.scene(props);
              },
              hud: ui.stage.hud,
            };
          },
        };

        const dispose = hostUi.registerGameModeView(stageView);
        if (!stageSupported) {
          dispose?.();
          hostUi.registerGameModeView(pageView);
        }
      },
    };
  },
});
`;

  // Compile-time syntax verification
  new Function('window', clientCode);
  return clientCode;
}

async function collectDirectoryEntries(absDir, zipPrefix) {
  const out = [];
  for (const name of await readdir(absDir)) {
    const full = join(absDir, name);
    const st = await stat(full);
    if (st.isDirectory()) {
      out.push(...(await collectDirectoryEntries(full, `${zipPrefix}${name}/`)));
    } else if (/\.(mjs|js|json)$/.test(name)) {
      out.push({ path: `${zipPrefix}${name}`, content: await readFile(full) });
    }
  }
  return out;
}

export async function buildDshCard({ outputPath = resolve(here, 'dist/tianming-shanhe.dshcard') } = {}) {
  const rootPkg = JSON.parse(await readFile(resolve(here, 'package.json'), 'utf8'));

  const pluginPkg = {
    name: PLUGIN_PACKAGE_NAME,
    version: rootPkg.version,
    description: rootPkg.description,
    type: 'module',
    exports: {
      '.': './index.mjs',
      './client': './client.js',
    },
    dsh: {
      client: {
        platform: 'web',
        inject: ['dsh-tavern-plugin'],
      },
    },
  };

  const problem = pluginManifestProblem(pluginPkg);
  if (problem) throw new Error(problem);

  const pluginIndexWrapper = `export { name, inject, apply } from './src/host/dsh-plugin-index.mjs';\n`;
  const clientJs = await compileDshClientBundle();

  const card = {
    spec: 'chara_card_v3',
    spec_version: '3.0',
    data: {
      name: '天命·山河',
      description:
        '高上限宋明水墨史书风全屏皇帝模拟程序游戏卡。支持《崇祯元年·1627》史实危局与明制架空王朝定制，内置内阁批红执行度、户部明暗双账、锦衣卫把柄暗网、六民周期律 PSI 与前朝外戚联动确定性内核。',
      personality: '庄重冷峻的明代国史馆起居注史官与内阁司礼群像。',
      scenario: '乾清宫御案展卷，天下十五布政司与九边烽火尽在泼墨舆图之中。',
      first_mes:
        '奉天承运，天子登极。请开启《天命·山河》专属全屏史书界面，择定《崇祯元年·1627》或钦定新朝国号年号，钤盖传国御宝以临万机。',
      mes_example: '',
      creator: 'weixinlll',
      character_version: rootPkg.version,
      tags: ['皇帝模拟', '水墨史书', '大明', '历史策略', '程序卡', 'DSHT'],
      creator_notes:
        '五层零耦合确定性内核（Data / Kernel / 8 Domains / AI Bridge / Song-Ming Ink UI）。支持月内自由批红施政与月末十二步流水线结算回退，暖阁召对无缝适配 DSH 舞台借用。',
      alternate_greetings: [],
      extensions: {
        dsh_tavern: {
          schemaVersion: 1,
          assetBindings: { boundPackIds: [] },
          stage: { enabled: false },
          gameMode: `${PLUGIN_PACKAGE_NAME}:${GAME_MODE_NAME}`,
        },
      },
      assets: [
        {
          type: 'icon',
          uri: 'embeded://assets/icon/images/main.jpg',
          name: 'main',
          ext: 'jpg',
        },
      ],
    },
  };

  const pluginZipRoot = `plugins/${PLUGIN_PACKAGE_NAME}/`;
  const dshManifest = {
    format: 'dshcard',
    formatVersion: 1,
    card: {
      version: rootPkg.version,
      title: card.data.name,
      author: card.data.creator,
    },
    requires: {
      tavernApi: 8,
    },
    plugins: [
      {
        name: PLUGIN_PACKAGE_NAME,
        path: pluginZipRoot,
        purpose: '接管《天命·山河》五层确定性皇帝模拟内核、十卷水墨史书全屏视图与暖阁舞台召对',
      },
    ],
  };

  const coverPath = resolve(here, 'docs/concept-art-v4/01_主界面_千里泼墨山河舆图.jpg');
  const coverBytes = await readFile(coverPath);

  const serverLayers = ['data', 'kernel', 'domains', 'ai', 'host'];
  const srcEntries = [];
  for (const layer of serverLayers) {
    srcEntries.push(
      ...(await collectDirectoryEntries(resolve(here, 'src', layer), `${pluginZipRoot}src/${layer}/`))
    );
  }

  const entries = [
    { path: 'card.json', content: JSON.stringify(card, null, 2) },
    { path: 'dsh.json', content: JSON.stringify(dshManifest, null, 2) },
    { path: 'assets/icon/images/main.jpg', content: coverBytes },
    { path: `${pluginZipRoot}package.json`, content: JSON.stringify(pluginPkg, null, 2) },
    { path: `${pluginZipRoot}index.mjs`, content: pluginIndexWrapper },
    { path: `${pluginZipRoot}client.js`, content: clientJs },
    ...srcEntries,
  ];

  const zipBuffer = writeZipEntries(entries);
  // Round-trip integrity verification
  const unpacked = readZipEntries(zipBuffer);
  if (!unpacked.has('card.json') || !unpacked.has('dsh.json') || !unpacked.has(`${pluginZipRoot}client.js`)) {
    throw new Error('.dshcard 打包自检失败：缺少核心清单或客户端入口');
  }

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, zipBuffer);

  return {
    outputPath,
    entryCount: entries.length,
    byteLength: zipBuffer.byteLength,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const customOut = process.argv[2] ? resolve(process.argv[2]) : undefined;
  const info = await buildDshCard({ outputPath: customOut });
  console.log(
    `Built ${info.outputPath} (${info.entryCount} files, ${(info.byteLength / 1024).toFixed(1)} KB)`
  );
}
