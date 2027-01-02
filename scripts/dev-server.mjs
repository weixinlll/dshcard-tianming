import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, normalize, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLIENT_KERNEL_MODULES } from '../lib/client-modules.mjs';
import { createGameModeController } from '../src/host/game-mode-controller.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '..');
const uiRoot = resolve(projectRoot, 'src/ui');
const sharedModulePaths = new Set(['/src/data/writing-cases.mjs', ...CLIENT_KERNEL_MODULES.map(file => '/' + file)]);
const assetsRoot = resolve(projectRoot, 'assets');

const ASSET_MIME_TYPES = Object.freeze({
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
});

function isSafeSubpath(baseDir, candidateAbs) {
  const rel = relative(baseDir, candidateAbs);
  return Boolean(rel) && !rel.startsWith('..') && !isAbsolute(rel);
}

/**
 * Standalone Local Browser Dev Preview Shell (`npm run dev`)
 * Zero external dependencies — includes a hooks-capable, reconciling Micro-React runtime
 * and connects native browser ES Modules (`/src/ui/app.mjs`) directly to our real Node 5-layer Engine!
 * Also serves `/assets/*` Song-Ming art plates and emulates DSH Tavern's Rollback / Redo (`GameControls`).
 */

const DEV_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>《天命·山河》宋明水墨史书预览壳 · DSH Tavern GameMode</title>
  <style>
    html, body { margin: 0; padding: 0; background: #12110F; width: 100%; height: 100vh; height: 100dvh; overflow: hidden; overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
    #app { width: 100%; height: 100vh; height: 100dvh; overflow: hidden; }
  </style>
</head>
<body>
  <div id="app"></div>
  <script type="module">
    import { createTianmingUi } from '/src/ui/app.mjs';

    // Zero-dependency Hooks-capable, Non-Destructive Reconciling Micro-React Runtime
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const XLINK_NS = 'http://www.w3.org/1999/xlink';
    const SVG_TAGS = new Set([
      'svg', 'defs', 'filter', 'feTurbulence', 'feDisplacementMap', 'feGaussianBlur',
      'feDropShadow', 'feColorMatrix', 'feMerge', 'feMergeNode', 'feOffset', 'feFlood',
      'feComposite', 'feBlend', 'linearGradient', 'radialGradient', 'stop', 'clipPath',
      'mask', 'pattern', 'marker', 'symbol', 'use', 'image', 'desc', 'g', 'path',
      'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text', 'tspan',
      'animate', 'animateTransform', 'animateMotion', 'set', 'foreignObject',
    ]);
    const SVG_CAMEL_PRESERVE = new Set([
      'viewBox', 'preserveAspectRatio', 'stdDeviation', 'baseFrequency', 'numOctaves',
      'xChannelSelector', 'yChannelSelector', 'gradientUnits', 'gradientTransform',
      'patternUnits', 'patternTransform', 'clipPathUnits', 'filterUnits', 'primitiveUnits',
      'markerWidth', 'markerHeight', 'refX', 'refY', 'markerUnits', 'spreadMethod',
      'surfaceScale', 'specularConstant', 'specularExponent', 'diffuseConstant',
      'kernelMatrix', 'targetX', 'targetY', 'edgeMode', 'tableValues', 'pathLength',
      'startOffset', 'textLength', 'lengthAdjust', 'zoomAndPan', 'attributeName',
      'attributeType', 'repeatCount', 'repeatDur', 'calcMode', 'keyTimes', 'keySplines',
      'stitchTiles',
    ]);
    const UNITLESS_CSS = new Set([
      'animationIterationCount', 'aspectRatio', 'borderImageOutset', 'borderImageSlice',
      'borderImageWidth', 'boxFlex', 'boxFlexGroup', 'boxOrdinalGroup', 'columnCount',
      'columns', 'flex', 'flexGrow', 'flexPositive', 'flexShrink', 'flexNegative',
      'flexOrder', 'gridArea', 'gridRow', 'gridRowEnd', 'gridRowSpan', 'gridRowStart',
      'gridColumn', 'gridColumnEnd', 'gridColumnSpan', 'gridColumnStart', 'fontWeight',
      'lineClamp', 'lineHeight', 'opacity', 'order', 'orphans', 'scale', 'tabSize',
      'widows', 'zIndex', 'zoom', 'fillOpacity', 'floodOpacity', 'stopOpacity',
      'strokeDasharray', 'strokeDashoffset', 'strokeMiterlimit', 'strokeOpacity', 'strokeWidth',
    ]);
    const BOOL_PROPS = new Set([
      'disabled', 'checked', 'readOnly', 'selected', 'multiple',
      'muted', 'loop', 'autoPlay', 'playsInline', 'hidden', 'open',
    ]);

    const Fragment = Symbol('Fragment');
    const componentIds = new WeakMap();
    let nextCompId = 1;
    function getCompId(fn) {
      let id = componentIds.get(fn);
      if (!id) {
        id = nextCompId++;
        componentIds.set(fn, id);
      }
      return id;
    }

    const instances = new Map(); // instKey -> { type, hooks: [] }
    let currentInstance = null;
    let hookCursor = 0;
    let pendingLayoutEffects = [];
    let pendingEffects = [];
    let nextAutoId = 1;
    let rerenderRoot = () => {};

    function depsChanged(prevDeps, nextDeps) {
      if (!prevDeps || !nextDeps) return true;
      if (prevDeps.length !== nextDeps.length) return true;
      for (let i = 0; i < nextDeps.length; i++) {
        if (!Object.is(prevDeps[i], nextDeps[i])) return true;
      }
      return false;
    }

    function createEffectHook(queue, fn, deps) {
      const inst = currentInstance;
      const idx = hookCursor++;
      let slot = inst.hooks[idx];
      if (!slot) {
        slot = { kind: 'effect', deps: undefined, cleanup: null };
        inst.hooks[idx] = slot;
      }
      if (slot.deps === undefined || depsChanged(slot.deps, deps)) {
        queue.push(() => {
          if (typeof slot.cleanup === 'function') {
            try { slot.cleanup(); } catch (err) { console.error(err); }
            slot.cleanup = null;
          }
          slot.deps = deps;
          const ret = fn();
          slot.cleanup = typeof ret === 'function' ? ret : null;
        });
      }
    }

    const MicroReact = {
      Fragment,
      memo(comp) { return comp; },
      forwardRef(renderFn) {
        function Forwarded(props) {
          return renderFn(props, props?.ref ?? null);
        }
        return Forwarded;
      },
      Children: {
        toArray(c) {
          if (c == null || c === false || c === true) return [];
          return Array.isArray(c) ? c.flat(Infinity).filter(x => x != null && x !== false && x !== true) : [c];
        },
      },
      createElement(type, props, ...children) {
        const flat = [];
        const pushChild = c => {
          if (Array.isArray(c)) c.forEach(pushChild);
          else if (c !== null && c !== undefined && c !== false && c !== true) flat.push(c);
        };
        if (children.length > 0) children.forEach(pushChild);
        else if (props && props.children !== undefined) pushChild(props.children);
        return { type, props: props || {}, children: flat };
      },
      cloneElement(el, extraProps, ...children) {
        if (!el || typeof el !== 'object') return el;
        return MicroReact.createElement(
          el.type,
          { ...(el.props || {}), ...(extraProps || {}) },
          ...(children.length > 0 ? children : el.children || [])
        );
      },
      useState(initial) {
        const inst = currentInstance;
        const idx = hookCursor++;
        let slot = inst.hooks[idx];
        if (!slot) {
          const val = typeof initial === 'function' ? initial() : initial;
          slot = {
            kind: 'state',
            value: val,
            setState(next) {
              const nextVal = typeof next === 'function' ? next(slot.value) : next;
              if (!Object.is(nextVal, slot.value)) {
                slot.value = nextVal;
                rerenderRoot();
              }
            },
          };
          inst.hooks[idx] = slot;
        }
        return [slot.value, slot.setState];
      },
      useReducer(reducer, initialArg, init) {
        const inst = currentInstance;
        const idx = hookCursor++;
        let slot = inst.hooks[idx];
        if (!slot) {
          const val = typeof init === 'function' ? init(initialArg) : initialArg;
          slot = {
            kind: 'state',
            value: val,
            dispatch(action) {
              const nextVal = reducer(slot.value, action);
              if (!Object.is(nextVal, slot.value)) {
                slot.value = nextVal;
                rerenderRoot();
              }
            },
          };
          inst.hooks[idx] = slot;
        }
        return [slot.value, slot.dispatch];
      },
      useRef(initial) {
        const inst = currentInstance;
        const idx = hookCursor++;
        let slot = inst.hooks[idx];
        if (!slot) {
          slot = { kind: 'ref', current: initial };
          inst.hooks[idx] = slot;
        }
        return slot;
      },
      useMemo(factory, deps) {
        const inst = currentInstance;
        const idx = hookCursor++;
        let slot = inst.hooks[idx];
        if (!slot || depsChanged(slot.deps, deps)) {
          slot = { kind: 'memo', deps, value: factory() };
          inst.hooks[idx] = slot;
        }
        return slot.value;
      },
      useCallback(fn, deps) {
        return MicroReact.useMemo(() => fn, deps);
      },
      useId() {
        const inst = currentInstance;
        const idx = hookCursor++;
        let slot = inst.hooks[idx];
        if (!slot) {
          slot = { kind: 'id', value: ':tm-' + (nextAutoId++) + ':' };
          inst.hooks[idx] = slot;
        }
        return slot.value;
      },
      useLayoutEffect(fn, deps) {
        createEffectHook(pendingLayoutEffects, fn, deps);
      },
      useEffect(fn, deps) {
        createEffectHook(pendingEffects, fn, deps);
      },
    };

    function cleanupInstance(inst) {
      if (!inst?.hooks) return;
      for (const slot of inst.hooks) {
        if (slot && slot.kind === 'effect' && typeof slot.cleanup === 'function') {
          try { slot.cleanup(); } catch (err) { console.error(err); }
          slot.cleanup = null;
        }
      }
    }

    function expandToHostList(vnode, path, activeKeys, out) {
      if (vnode === null || vnode === undefined || vnode === false || vnode === true) return;
      if (Array.isArray(vnode)) {
        vnode.forEach((child, i) => expandToHostList(child, path + '[' + i + ']', activeKeys, out));
        return;
      }
      if (typeof vnode === 'string' || typeof vnode === 'number') {
        out.push({ kind: 'text', value: String(vnode), key: null });
        return;
      }
      if (vnode.type === Fragment) {
        const fkey = vnode.props?.key != null ? 'k:' + vnode.props.key : 'frag';
        vnode.children.forEach((c, i) => expandToHostList(c, path + '/' + fkey + ':' + i, activeKeys, out));
        return;
      }
      if (typeof vnode.type === 'function') {
        const compKey = vnode.props?.key != null ? 'k:' + vnode.props.key : 'fn';
        const instKey = path + '/' + compKey + '@' + getCompId(vnode.type);
        let inst = instances.get(instKey);
        if (!inst || inst.type !== vnode.type) {
          if (inst) cleanupInstance(inst);
          inst = { type: vnode.type, hooks: [] };
          instances.set(instKey, inst);
        }
        activeKeys.add(instKey);

        const prevInst = currentInstance;
        const prevCursor = hookCursor;
        currentInstance = inst;
        hookCursor = 0;
        let rendered;
        try {
          rendered = vnode.type({ ...vnode.props, children: vnode.children });
        } finally {
          currentInstance = prevInst;
          hookCursor = prevCursor;
        }

        const startIdx = out.length;
        expandToHostList(rendered, instKey, activeKeys, out);
        if (vnode.props?.key != null && out.length === startIdx + 1 && out[startIdx].key == null) {
          out[startIdx].key = String(vnode.props.key);
        }
        return;
      }

      const tag = String(vnode.type);
      const props = vnode.props || {};
      const key = props.key != null ? String(props.key) : null;
      const children = [];
      const childPath = path + '/' + tag + (key != null ? '[k:' + key + ']' : '');
      vnode.children.forEach((c, i) => expandToHostList(c, childPath + ':' + i, activeKeys, children));
      out.push({ kind: 'el', tag, key, props, children });
    }

    function applyStyleProp(el, k, v) {
      if (k.startsWith('--') || k.includes('-')) {
        if (v === null || v === undefined || v === '') el.style.removeProperty(k);
        else el.style.setProperty(k, String(v));
      } else if (v === null || v === undefined || v === '') {
        el.style[k] = '';
      } else if (typeof v === 'number' && v !== 0 && !UNITLESS_CSS.has(k)) {
        el.style[k] = v + 'px';
      } else {
        el.style[k] = String(v);
      }
    }

    function resolveSvgAttr(k) {
      if (k === 'xlinkHref') return 'href';
      if (SVG_CAMEL_PRESERVE.has(k)) return k;
      if (k.startsWith('data-') || k.startsWith('aria-')) return k;
      return k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
    }

    function resolveDomAttr(k, isSvg) {
      if (isSvg) return resolveSvgAttr(k);
      if (k === 'htmlFor') return 'for';
      if (k === 'tabIndex') return 'tabindex';
      if (k === 'colSpan') return 'colspan';
      if (k === 'rowSpan') return 'rowspan';
      if (k === 'autoComplete') return 'autocomplete';
      if (k === 'maxLength') return 'maxlength';
      if (k === 'minLength') return 'minlength';
      if (k === 'contentEditable') return 'contenteditable';
      if (k === 'spellCheck') return 'spellcheck';
      return k;
    }

    function resolveEventName(propKey, tag, props) {
      if (propKey === 'onDoubleClick') return 'dblclick';
      if (propKey === 'onChange') {
        const inputType = String(props?.type || '').toLowerCase();
        if (tag === 'select' || inputType === 'checkbox' || inputType === 'radio' || inputType === 'file') {
          return 'change';
        }
        if (tag === 'input' || tag === 'textarea') return 'input';
        return 'change';
      }
      return propKey.slice(2).toLowerCase();
    }

    function setRefValue(ref, node) {
      if (!ref) return;
      if (typeof ref === 'function') ref(node);
      else if (typeof ref === 'object') ref.current = node;
    }

    function detachRefsDeep(node) {
      if (!node || node.nodeType !== 1) return;
      if (node.__ref) {
        setRefValue(node.__ref, null);
        node.__ref = null;
      }
      for (const child of node.childNodes) detachRefsDeep(child);
    }

    function patchProps(el, oldProps, newProps, tag, isSvg) {
      const prev = oldProps || {};
      const next = newProps || {};

      // Style diffing
      const prevStyle = prev.style && typeof prev.style === 'object' ? prev.style : null;
      const nextStyle = next.style && typeof next.style === 'object' ? next.style : null;
      if (prevStyle) {
        for (const k of Object.keys(prevStyle)) {
          if (!nextStyle || !(k in nextStyle)) applyStyleProp(el, k, '');
        }
      }
      if (nextStyle) {
        for (const [k, v] of Object.entries(nextStyle)) {
          if (!prevStyle || !Object.is(prevStyle[k], v)) applyStyleProp(el, k, v);
        }
      }

      // Class diffing
      const prevClass = prev.className ?? prev.class ?? '';
      const nextClass = next.className ?? next.class ?? '';
      if (prevClass !== nextClass) {
        if (isSvg) {
          if (nextClass) el.setAttribute('class', String(nextClass));
          else el.removeAttribute('class');
        } else {
          el.className = nextClass ? String(nextClass) : '';
        }
      }

      // Event listeners via stable delegating dispatcher
      const nextHandlers = Object.create(null);
      for (const [k, v] of Object.entries(next)) {
        if (k.startsWith('on') && k.length > 2 && typeof v === 'function') {
          const evtName = resolveEventName(k, tag, next);
          if (nextHandlers[evtName]) {
            const existing = nextHandlers[evtName];
            nextHandlers[evtName] = e => { existing(e); v(e); };
          } else {
            nextHandlers[evtName] = v;
          }
        }
      }
      if (!el.__handlers) el.__handlers = Object.create(null);
      if (!el.__boundEvents) el.__boundEvents = new Set();
      for (const evtName of Object.keys(el.__handlers)) {
        if (!(evtName in nextHandlers)) delete el.__handlers[evtName];
      }
      for (const [evtName, fn] of Object.entries(nextHandlers)) {
        el.__handlers[evtName] = fn;
        if (!el.__boundEvents.has(evtName)) {
          el.__boundEvents.add(evtName);
          el.addEventListener(evtName, e => el.__handlers[evtName]?.(e));
        }
      }

      // Remove stale attributes/props
      for (const k of Object.keys(prev)) {
        if (k === 'key' || k === 'children' || k === 'style' || k === 'className' || k === 'class' || k === 'ref' || k === 'value' || k === 'defaultValue' || k === 'dangerouslySetInnerHTML') continue;
        if (k.startsWith('on') && k.length > 2) continue;
        if (!(k in next) || next[k] === undefined || next[k] === null || next[k] === false) {
          if (BOOL_PROPS.has(k)) {
            el[k] = false;
            el.removeAttribute(k.toLowerCase());
          } else if (isSvg && k === 'xlinkHref') {
            el.removeAttributeNS(XLINK_NS, 'href');
            el.removeAttribute('href');
          } else {
            el.removeAttribute(resolveDomAttr(k, isSvg));
          }
        }
      }

      // Apply new/changed attributes/props
      for (const [k, v] of Object.entries(next)) {
        if (k === 'key' || k === 'children' || k === 'style' || k === 'className' || k === 'class' || k === 'ref' || k === 'value' || k === 'defaultValue' || k === 'dangerouslySetInnerHTML') continue;
        if (k.startsWith('on') && k.length > 2) continue;
        if (v === undefined || v === null || v === false) continue;
        if (Object.is(prev[k], v)) continue;

        if (BOOL_PROPS.has(k)) {
          el[k] = Boolean(v);
        } else if (isSvg && k === 'xlinkHref') {
          el.setAttribute('href', String(v));
          el.setAttributeNS(XLINK_NS, 'xlink:href', String(v));
        } else {
          el.setAttribute(resolveDomAttr(k, isSvg), v === true ? '' : String(v));
        }
      }

      // innerHTML escape hatch
      const prevHtml = prev.dangerouslySetInnerHTML?.__html;
      const nextHtml = next.dangerouslySetInnerHTML?.__html;
      if (nextHtml !== undefined && prevHtml !== nextHtml) {
        el.innerHTML = String(nextHtml);
      }

      // Ref binding
      if (prev.ref !== next.ref) {
        if (prev.ref) setRefValue(prev.ref, null);
        if (next.ref) setRefValue(next.ref, el);
        el.__ref = next.ref || null;
      }
    }

    function applyFormValue(el, oldProps, newProps) {
      if (!newProps) return;
      if (newProps.value !== undefined && 'value' in el) {
        const strVal = newProps.value === null ? '' : String(newProps.value);
        if (el.value !== strVal) el.value = strVal;
      } else if (!oldProps && newProps.defaultValue !== undefined && 'value' in el) {
        el.value = String(newProps.defaultValue);
      }
      if (!oldProps && newProps.autoFocus && typeof el.focus === 'function') {
        queueMicrotask(() => { try { el.focus(); } catch {} });
      }
    }

    function createHostDom(node, inSvg) {
      if (node.kind === 'text') {
        return document.createTextNode(node.value);
      }
      const isSvg = node.tag === 'svg' || (inSvg && node.tag !== 'html') || (node.tag !== 'title' && SVG_TAGS.has(node.tag));
      const el = isSvg
        ? document.createElementNS(SVG_NS, node.tag)
        : document.createElement(node.tag);
      patchProps(el, null, node.props, node.tag, isSvg);
      const childInSvg = node.tag === 'svg' ? true : node.tag === 'foreignObject' ? false : isSvg;
      if (!node.props.dangerouslySetInnerHTML) {
        for (const child of node.children) {
          el.appendChild(createHostDom(child, childInSvg));
        }
        el.__vchildren = node.children;
      }
      applyFormValue(el, null, node.props);
      return el;
    }

    function sameHostNode(a, b) {
      if (!a || !b || a.kind !== b.kind) return false;
      if (a.kind === 'text') return true;
      return a.tag === b.tag && a.key === b.key;
    }

    function patchHostDom(dom, oldNode, newNode, inSvg) {
      if (newNode.kind === 'text') {
        if (dom.nodeValue !== newNode.value) dom.nodeValue = newNode.value;
        return dom;
      }
      const isSvg = newNode.tag === 'svg' || (inSvg && newNode.tag !== 'html') || (newNode.tag !== 'title' && SVG_TAGS.has(newNode.tag));
      patchProps(dom, oldNode.props, newNode.props, newNode.tag, isSvg);
      const childInSvg = newNode.tag === 'svg' ? true : newNode.tag === 'foreignObject' ? false : isSvg;
      if (!newNode.props.dangerouslySetInnerHTML) {
        reconcileChildren(dom, oldNode.children || [], newNode.children || [], childInSvg);
      }
      applyFormValue(dom, oldNode.props, newNode.props);
      return dom;
    }

    function reconcileChildren(parentEl, oldNodes, newNodes, inSvg) {
      const oldDoms = Array.from(parentEl.childNodes);
      const usedOld = new Set();
      const keyedOld = new Map();

      for (let i = 0; i < oldNodes.length; i++) {
        const on = oldNodes[i];
        if (on && on.key != null && oldDoms[i]) {
          keyedOld.set(on.key, { idx: i, node: on, dom: oldDoms[i] });
        }
      }

      const nextDoms = [];
      for (let i = 0; i < newNodes.length; i++) {
        const nn = newNodes[i];
        let matched = null;

        if (nn.key != null && keyedOld.has(nn.key)) {
          const entry = keyedOld.get(nn.key);
          if (!usedOld.has(entry.idx) && sameHostNode(entry.node, nn)) {
            matched = entry;
          }
        } else if (i < oldNodes.length && !usedOld.has(i) && oldNodes[i].key == null && sameHostNode(oldNodes[i], nn)) {
          matched = { idx: i, node: oldNodes[i], dom: oldDoms[i] };
        }

        if (matched) {
          usedOld.add(matched.idx);
          patchHostDom(matched.dom, matched.node, nn, inSvg);
          nextDoms.push(matched.dom);
        } else {
          nextDoms.push(createHostDom(nn, inSvg));
        }
      }

      for (let i = 0; i < oldDoms.length; i++) {
        if (!usedOld.has(i)) {
          detachRefsDeep(oldDoms[i]);
          if (oldDoms[i].parentNode === parentEl) parentEl.removeChild(oldDoms[i]);
        }
      }

      for (let i = 0; i < nextDoms.length; i++) {
        const desired = nextDoms[i];
        const currentAtPos = parentEl.childNodes[i] || null;
        if (currentAtPos !== desired) {
          parentEl.insertBefore(desired, currentAtPos);
        }
      }
      parentEl.__vchildren = newNodes;
    }

    const ui = createTianmingUi({
      React: MicroReact,
      createPortal: null,
      resolveAssetUrl: rel => {
        const clean = String(rel || '').replace(/^\\/+/, '').replace(/^art\\/+/, '');
        return clean ? '/assets/art/' + clean : '';
      },
      previewFreeformHandler: async ({ text, memorialId }) => {
        const r = await fetch('/api/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, memorialId }),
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
        { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
        MicroReact.createElement(
          'button',
          {
            type: 'button',
            className: 'tm-btn tm-btn-compact',
            disabled: busyFlag || !serverSnapshot.canUndo,
            onClick: () => callApi('/api/undo', {}),
            title: '回退上一步',
          },
          '↶ 回退'
        ),
        MicroReact.createElement(
          'button',
          {
            type: 'button',
            className: 'tm-btn tm-btn-compact',
            disabled: busyFlag || !serverSnapshot.canRedo,
            onClick: () => callApi('/api/redo', {}),
            title: '撤销回退',
          },
          '↷ 重做'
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
        pendingLayoutEffects = [];
        pendingEffects = [];

        const activeKeys = new Set();
        const nextHostNodes = [];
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

        expandToHostList(tree, 'root', activeKeys, nextHostNodes);

        for (const [k, inst] of Array.from(instances.entries())) {
          if (!activeKeys.has(k)) {
            cleanupInstance(inst);
            instances.delete(k);
          }
        }

        reconcileChildren(mountNode, mountNode.__vchildren || [], nextHostNodes, false);

        const layoutToRun = pendingLayoutEffects.splice(0);
        const effectsToRun = pendingEffects.splice(0);
        for (const fn of layoutToRun) fn();
        for (const fn of effectsToRun) fn();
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

export async function startDevServer({
  port = Number(process.env.PORT) || 4399,
  initialInput = { mode: 'historical', seed: 20261225 },
} = {}) {
  const controller = createGameModeController();
  const initial = await controller.gameModeSpec.create({ input: initialInput });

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

      if (req.method === 'GET' && url.pathname === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        });
        res.end(DEV_HTML);
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/assets/')) {
        let decodedRel;
        try {
          decodedRel = decodeURIComponent(url.pathname.slice('/assets/'.length));
        } catch {
          res.writeHead(400);
          res.end('Bad Request');
          return;
        }
        if (decodedRel.includes('\0') || decodedRel.includes('..') || decodedRel.includes('\\')) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const target = resolve(assetsRoot, normalize(decodedRel));
        const ext = extname(target).toLowerCase();
        const mime = ASSET_MIME_TYPES[ext];
        if (!isSafeSubpath(assetsRoot, target) || !mime) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        let st;
        try {
          st = await stat(target);
        } catch (err) {
          if (err?.code === 'ENOENT') {
            res.writeHead(404);
            res.end('Not Found');
            return;
          }
          throw err;
        }
        if (!st.isFile()) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        const etag = `W/"${st.size}-${Math.trunc(st.mtimeMs)}"`;
        if (req.headers['if-none-match'] === etag) {
          res.writeHead(304, {
            ETag: etag,
            'Cache-Control': 'public, max-age=86400',
          });
          res.end();
          return;
        }
        const bytes = await readFile(target);
        res.writeHead(200, {
          'Content-Type': mime,
          'Content-Length': String(bytes.byteLength),
          'Cache-Control': 'public, max-age=86400',
          ETag: etag,
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(bytes);
        return;
      }

      if (req.method === 'GET' && sharedModulePaths.has(url.pathname)) {
        const code = await readFile(resolve(projectRoot, url.pathname.slice(1)), 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
        res.end(code);
        return;
      }

      if (req.method === 'GET' && url.pathname.startsWith('/src/ui/')) {
        let decodedRel;
        try {
          decodedRel = decodeURIComponent(url.pathname.slice('/src/ui/'.length));
        } catch {
          res.writeHead(400);
          res.end('Bad Request');
          return;
        }
        if (decodedRel.includes('\0') || decodedRel.includes('..')) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        const target = resolve(uiRoot, normalize(decodedRel));
        if (!isSafeSubpath(uiRoot, target) || extname(target) !== '.mjs') {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        let code;
        try {
          code = await readFile(target, 'utf8');
        } catch (err) {
          if (err?.code === 'ENOENT') {
            res.writeHead(404);
            res.end('Not Found');
            return;
          }
          throw err;
        }
        res.writeHead(200, {
          'Content-Type': 'text/javascript; charset=utf-8',
          'Cache-Control': 'no-cache',
        });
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
        const preview = controller.previewFreeformOnState(currentState, body.text || '', body.memorialId);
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
        if (body.intent?.kind === 'SELECT_SCENARIO' && !step.turnEnd) {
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
  const { url } = await startDevServer({ initialInput: { mode: 'setup' } });
  console.log(`《天命·山河》水墨史书独立预览壳已启动: ${url}`);
}
