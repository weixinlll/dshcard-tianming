import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameModeController } from '../src/host/game-mode-controller.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '..');
const uiRoot = resolve(projectRoot, 'src/ui');

/**
 * Standalone Local Browser Dev Preview Shell (`npm run dev`)
 * Zero external dependencies — includes an embedded hooks-capable Micro-React runtime
 * and connects native browser ES Modules (`/src/ui/app.mjs`) directly to our real Node 5-layer Engine!
 * Also emulates DSH Tavern's turn-based Rollback / Redo (`GameControls`) stack.
 */

const DEV_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>《天命·山河》独立水墨史书预览壳 · DSH Tavern GameMode Base</title>
  <style>
    html, body { margin: 0; padding: 0; background: #12110F; min-height: 100vh; }
    #app { min-height: 100vh; }
  </style>
</head>
<body>
  <div id="app"></div>
  <script type="module">
    import { createTianmingUi } from '/src/ui/app.mjs';

    // Zero-dependency Hooks-capable Micro-React Runtime for offline standalone preview
    const SVG_TAGS = new Set(['svg','defs','filter','feTurbulence','feDisplacementMap','linearGradient','stop','g','path','rect','circle','ellipse','polygon','polyline','line','text']);
    const Fragment = Symbol('Fragment');
    let hooks = [];
    let hookCursor = 0;
    let pendingEffects = [];
    let rerenderRoot = () => {};

    const MicroReact = {
      Fragment,
      createElement(type, props, ...children) {
        const flat = [];
        const pushChild = c => {
          if (Array.isArray(c)) c.forEach(pushChild);
          else if (c !== null && c !== undefined && c !== false && c !== true) flat.push(c);
        };
        children.forEach(pushChild);
        return { type, props: props || {}, children: flat };
      },
      useState(initial) {
        const idx = hookCursor++;
        if (!(idx in hooks)) {
          hooks[idx] = typeof initial === 'function' ? initial() : initial;
        }
        const setState = next => {
          const val = typeof next === 'function' ? next(hooks[idx]) : next;
          if (!Object.is(val, hooks[idx])) {
            hooks[idx] = val;
            rerenderRoot();
          }
        };
        return [hooks[idx], setState];
      },
      useRef(initial) {
        const idx = hookCursor++;
        if (!(idx in hooks)) hooks[idx] = { current: initial };
        return hooks[idx];
      },
      useCallback(fn) { return fn; },
      useLayoutEffect(fn, deps) { MicroReact.useEffect(fn, deps); },
      useEffect(fn, deps) {
        const idx = hookCursor++;
        const prev = hooks[idx];
        const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps?.[i]));
        if (changed) {
          pendingEffects.push(() => {
            if (typeof prev?.cleanup === 'function') prev.cleanup();
            const cleanup = fn();
            hooks[idx] = { deps, cleanup };
          });
        }
      },
    };

    function renderVNode(vnode, inSvg = false) {
      if (typeof vnode === 'string' || typeof vnode === 'number') {
        return document.createTextNode(String(vnode));
      }
      if (!vnode) return document.createComment('');
      if (vnode.type === Fragment) {
        const frag = document.createDocumentFragment();
        vnode.children.forEach(c => frag.appendChild(renderVNode(c, inSvg)));
        return frag;
      }
      if (typeof vnode.type === 'function') {
        return renderVNode(vnode.type({ ...vnode.props, children: vnode.children }), inSvg);
      }

      const isSvg = inSvg || SVG_TAGS.has(vnode.type);
      const el = isSvg
        ? document.createElementNS('http://www.w3.org/2000/svg', vnode.type)
        : document.createElement(vnode.type);

      const { ref, style, className, onChange, onClick, value, ...rest } = vnode.props || {};
      if (className) {
        if (isSvg) el.setAttribute('class', className);
        else el.className = className;
      }
      if (style && typeof style === 'object') {
        Object.assign(el.style, style);
      }
      for (const [k, v] of Object.entries(rest)) {
        if (k === 'key' || k === 'children' || v === undefined || v === null || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') {
          el.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'disabled') {
          el.disabled = Boolean(v);
        } else {
          const attr = isSvg && k === 'textAnchor' ? 'text-anchor'
            : isSvg && k === 'strokeWidth' ? 'stroke-width'
            : isSvg && k === 'strokeDasharray' ? 'stroke-dasharray'
            : isSvg && k === 'strokeLinecap' ? 'stroke-linecap'
            : isSvg && k === 'stopColor' ? 'stop-color'
            : isSvg && k === 'stopOpacity' ? 'stop-opacity'
            : isSvg && k === 'fontSize' ? 'font-size'
            : isSvg && k === 'fontWeight' ? 'font-weight'
            : isSvg && k === 'baseFrequency' ? 'baseFrequency'
            : isSvg && k === 'numOctaves' ? 'numOctaves'
            : isSvg && k === 'xChannelSelector' ? 'xChannelSelector'
            : isSvg && k === 'yChannelSelector' ? 'yChannelSelector'
            : isSvg && k === 'viewBox' ? 'viewBox'
            : k;
          el.setAttribute(attr, v === true ? '' : String(v));
        }
      }
      if (typeof onClick === 'function') el.addEventListener('click', onClick);
      if (typeof onChange === 'function') {
        const evtName = vnode.type === 'select' ? 'change' : 'input';
        el.addEventListener(evtName, onChange);
      }

      vnode.children.forEach(c => el.appendChild(renderVNode(c, isSvg)));
      if (value !== undefined && ('value' in el)) {
        el.value = String(value);
      }
      if (ref && typeof ref === 'object') ref.current = el;
      return el;
    }

    const ui = createTianmingUi({
      React: MicroReact,
      createPortal: null,
      previewFreeformHandler: async ({ text }) => {
        const r = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        return await r.json();
      },
    });

    let serverSnapshot = { data: null, revision: 0, canUndo: false, canRedo: false };
    let busyFlag = false;
    let errorMsg = '';

    async function callApi(url, body) {
      busyFlag = true;
      errorMsg = '';
      rerenderRoot();
      try {
        const r = await fetch(url, {
          method: body ? 'POST' : 'GET',
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        const json = await r.json();
        if (!r.ok || json.ok === false) {
          errorMsg = json.error || '请求失败';
          busyFlag = false;
          rerenderRoot();
          return false;
        }
        serverSnapshot = json;
        busyFlag = false;
        rerenderRoot();
        return true;
      } catch (e) {
        errorMsg = e.message;
        busyFlag = false;
        rerenderRoot();
        return false;
      }
    }

    function DevGameControls() {
      return MicroReact.createElement(
        'div',
        { style: { display: 'flex', gap: '6px' } },
        MicroReact.createElement(
          'button',
          {
            type: 'button',
            className: 'tm-btn',
            disabled: busyFlag || !serverSnapshot.canUndo,
            onClick: () => callApi('/api/undo', {}),
            title: '模拟 DSH Tavern 回退上一轮（回到上月末结算节点）',
          },
          '↶ 回退上月'
        ),
        MicroReact.createElement(
          'button',
          {
            type: 'button',
            className: 'tm-btn',
            disabled: busyFlag || !serverSnapshot.canRedo,
            onClick: () => callApi('/api/redo', {}),
            title: '模拟 DSH Tavern 撤销回退',
          },
          '↷ 撤销回退'
        )
      );
    }

    const mountNode = document.getElementById('app');
    let renderQueued = false;
    rerenderRoot = () => {
      if (renderQueued) return;
      renderQueued = true;
      queueMicrotask(() => {
        renderQueued = false;
        const activeId = document.activeElement?.tagName;
        const selStart = document.activeElement?.selectionStart;
        const placeholder = document.activeElement?.getAttribute?.('placeholder');
        const ariaLabel = document.activeElement?.getAttribute?.('aria-label');

        hookCursor = 0;
        pendingEffects = [];
        const tree = MicroReact.createElement(ui.ChronicleMainSurface, {
          gameId: 'dev-local',
          data: serverSnapshot.data,
          revision: serverSnapshot.revision,
          busy: busyFlag,
          error: errorMsg || null,
          resume: () => { errorMsg = ''; rerenderRoot(); },
          advance: intent => callApi('/api/advance', { intent }),
          page: true,
          GameControls: DevGameControls,
        });
        const dom = renderVNode(tree, false);
        mountNode.replaceChildren(dom);

        // Restore input focus during live typing
        if (activeId === 'TEXTAREA' || activeId === 'INPUT') {
          const candidates = mountNode.querySelectorAll(activeId.toLowerCase());
          for (const c of candidates) {
            if ((placeholder && c.getAttribute('placeholder') === placeholder) || (ariaLabel && c.getAttribute('aria-label') === ariaLabel)) {
              c.focus();
              if (typeof selStart === 'number' && c.setSelectionRange && c.type !== 'range' && c.type !== 'number') {
                try { c.setSelectionRange(selStart, selStart); } catch {}
              }
              break;
            }
          }
        }

        const effectsToRun = [...pendingEffects];
        pendingEffects = [];
        effectsToRun.forEach(fn => fn());
      });
    };

    await callApi('/api/state');
  </script>
</body>
</html>`;

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export async function startDevServer({ port = Number(process.env.PORT) || 4399 } = {}) {
  const controller = createGameModeController();
  const initial = await controller.gameModeSpec.create({ input: null });

  let currentState = initial.state;
  let revision = 1;
  const turnCheckpoints = [structuredClone(currentState)];
  let checkpointIndex = 0;

  function buildPayload(extra = {}) {
    return {
      ok: true,
      revision,
      canUndo: checkpointIndex > 0,
      canRedo: checkpointIndex < turnCheckpoints.length - 1,
      data: controller.gameModeSpec.project({ state: currentState }),
      ...extra,
    };
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);

      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(DEV_HTML);
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/src/ui/')) {
        const rel = normalize(url.pathname.slice('/src/ui/'.length));
        const target = resolve(uiRoot, rel);
        if (!target.startsWith(uiRoot) || extname(target) !== '.mjs') {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const code = await readFile(target, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        res.end(code);
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/state') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(buildPayload()));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/preview') {
        const body = await readJsonBody(req);
        const preview = controller.previewFreeformOnState(currentState, body.text || '');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, ...preview }));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/advance') {
        const body = await readJsonBody(req);
        const step = await controller.gameModeSpec.advance({
          gameId: 'dev-local',
          state: structuredClone(currentState),
          input: body.intent,
        });
        currentState = step.state;
        revision += 1;

        // Emulate DSH Tavern's turnEnd rollback semantics:
        // SELECT_SCENARIO resets baseline checkpoint; END_MONTH (turnEnd: true) pushes a new rollback point!
        if (body.intent?.kind === 'SELECT_SCENARIO') {
          turnCheckpoints.length = 0;
          turnCheckpoints.push(structuredClone(currentState));
          checkpointIndex = 0;
        } else if (step.turnEnd) {
          turnCheckpoints.splice(checkpointIndex + 1);
          turnCheckpoints.push(structuredClone(currentState));
          if (turnCheckpoints.length > 31) turnCheckpoints.shift();
          checkpointIndex = turnCheckpoints.length - 1;
        } else {
          // Intra-month action updates current open turn progress without adding extra undo clutter
          turnCheckpoints[checkpointIndex] = structuredClone(currentState);
        }

        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(buildPayload({ turnEnd: step.turnEnd, events: step.events })));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/undo') {
        if (checkpointIndex > 0) {
          checkpointIndex -= 1;
          currentState = structuredClone(turnCheckpoints[checkpointIndex]);
          revision += 1;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(buildPayload()));
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/redo') {
        if (checkpointIndex < turnCheckpoints.length - 1) {
          checkpointIndex += 1;
          currentState = structuredClone(turnCheckpoints[checkpointIndex]);
          revision += 1;
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify(buildPayload()));
        return;
      }

      res.writeHead(404);
      res.end('Not Found');
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err?.message || String(err) }));
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, '127.0.0.1', resolveListen);
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  return {
    server,
    port: actualPort,
    url: `http://127.0.0.1:${actualPort}`,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url } = await startDevServer();
  console.log(`《天命·山河》水墨史书独立预览壳已启动: ${url}`);
}
