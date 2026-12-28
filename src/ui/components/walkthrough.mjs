import { walkStep } from './walkthrough-steps.mjs';

const WALK_STYLE = `
.tm-teach {position:absolute;inset:0;z-index:9500;pointer-events:none;overflow:hidden}
.tm-teach-ring {position:absolute;outline:2px solid #ffdf81;border-radius:6px;border:1px solid #7f4219;
  box-shadow:0 0 0 3px #3b1a10a8,0 0 24px #ffbb35,0 0 0 3000px #100b071a}
.tm-teach-pointer {position:absolute;width:24px;height:30px;filter:drop-shadow(0 2px 2px #190904)}
.tm-teach-pointer i,.tm-teach-pointer i:after {content:'';position:absolute;inset:0;
  clip-path:polygon(0 0,100% 57%,63% 63%,83% 91%,60% 100%,39% 70%,12% 96%)}
.tm-teach-pointer i{background:#552718;animation:tm-teach-tap 1.6s ease-in-out infinite}
.tm-teach-pointer i:after{background:linear-gradient(115deg,#fffad0,#ffbf3c);transform:scale(.76) translate(-1px,1px)}
@keyframes tm-teach-tap{0%,55%,100%{transform:translate(5px,6px)}25%{transform:translate(-1px,-2px)}}
@media(prefers-reduced-motion:reduce){.tm-teach-pointer i{animation:none}}
.tm-teach-tip {position:absolute;box-sizing:border-box;width:min(282px,88%);background:linear-gradient(110deg,#332315,#211911);
  padding:10px 13px;border:1px solid #dfb969;box-shadow:0 4px 16px #14080370;border-radius:5px;
  text-align:left;color:#ffefd1;font:14px/1.6 var(--tm-ui-font)}
.tm-teach-tip header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px}
.tm-teach-tip strong{font:700 17px/1.3 var(--tm-kaiti);color:#ffe097}
.tm-teach-tip button{pointer-events:auto;flex:none;background:#543926;color:#ffeabe;
  border:1px solid #b99a63;border-radius:3px;padding:3px 6px;font:12px/1.4 var(--tm-ui-font);cursor:pointer}
.tm-teach-tip button:hover,.tm-teach-tip button:focus-visible{background:#853727}
@media(max-height:550px){.tm-teach-tip{font-size:12px;line-height:1.4;padding:6px 10px}.tm-teach-tip strong{font-size:15px}}
`;

// Coordinates are local to the game, including when the host scales the whole stage.
function walkPosition(layer, target, tip) {
  const host = layer.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  const w = layer.clientWidth, h = layer.clientHeight;
  const x = (rect.left - host.left) * w / host.width;
  const y = (rect.top - host.top) * h / host.height;
  const width = rect.width * w / host.width, height = rect.height * h / host.height;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  const below = h - y - height, right = w - x - width;
  const fit = (v, limit) => Math.max(8, Math.min(v, limit - 8));
  const cx = x + width / 2, cy = y + height / 2;
  let left = fit(cx - tw / 2, w - tw);
  let top = fit(cy - th / 2, h - th);
  let px, py, flipX = 1, flipY = 1;
  if (right >= tw + 44 || x >= tw + 44) {
    flipX = right >= x ? 1 : -1;
    left = flipX === 1 ? x + width + 36 : x - tw - 36;
    px = flipX === 1 ? x + width - 6 : x + 6;
    py = cy;
  } else {
    flipY = below >= y ? 1 : -1;
    top = fit(flipY === 1 ? y + height + 35 : y - th - 35, h - th);
    px = cx;
    py = flipY === 1 ? y + height - 5 : y + 5;
  }
  // Prefer the margin of a scroll or ledger so every alternative and its price stay readable.
  const paper = target.closest('.tm-rite-paper,.hc-paper,.tm04-audience-scroll,.tm02-page,.tm-modal-scroll,.tm-dispatch-box,.tm-night-sheet,.wms-region-slip,.tm09-intel-card,.tm05-abacus-stack');
  if (paper) {
    const area = paper.getBoundingClientRect();
    const marginLeft = (area.left - host.left) * w / host.width;
    const marginRight = (host.right - area.right) * w / host.width;
    const marginTop = (area.top - host.top) * h / host.height;
    const marginBottom = (host.bottom - area.bottom) * h / host.height;
    if (Math.max(marginLeft, marginRight) > tw + 26) {
      left = marginRight > marginLeft ? w - marginRight + 15 : marginLeft - tw - 15;
      top = fit(cy - th / 2, h - th);
    } else if (Math.max(marginTop, marginBottom) > th + 26) {
      left = fit(cx - tw / 2, w - tw);
      top = marginTop > marginBottom ? marginTop - th - 15 : h - marginBottom + 15;
    }
  }
  const ring = layer.querySelector('.tm-teach-ring');
  Object.assign(ring.style, { left: x - 4 + 'px', top: y - 4 + 'px', width: width + 8 + 'px', height: height + 8 + 'px' });
  Object.assign(tip.style, { left: left + 'px', top: top + 'px' });
  const pointer = layer.querySelector('.tm-teach-pointer');
  pointer.style.transform = 'translate(' + (px - (flipX < 0 ? 24 : 0)) + 'px,' + (py - (flipY < 0 ? 30 : 0)) + 'px) scale(' + flipX + ',' + flipY + ')';
}

export function createWalkthrough(React) {
  const h = React.createElement;
  return function Walkthrough({ lesson, busy, report, dream, exhausted, onClose }) {
    const ref = React.useRef(null);
    React.useEffect(() => {
      const layer = ref.current;
      const root = layer?.parentElement;
      if (!root) return;
      const view = root.ownerDocument.defaultView;
      const tip = layer.querySelector('.tm-teach-tip');
      const heading = tip.querySelector('strong');
      const hint = tip.querySelector('div');
      let current, frame;
      function update() {
        frame = null;
        const step = walkStep(root, lesson, { busy, report, dream, exhausted });
        if (!step) {
          layer.style.visibility = 'hidden';
          if (current) resize?.unobserve(current);
          current = null;
          return;
        }
        if (step.target !== current) {
          if (current) resize?.unobserve(current);
          current = step.target;
          current.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
          resize?.observe(current);
        }
        if (heading.textContent !== step.title) heading.textContent = step.title;
        if (hint.textContent !== step.hint) hint.textContent = step.hint;
        walkPosition(layer, current, tip);
        layer.style.visibility = 'visible';
      }
      function schedule() {
        if (!frame) frame = view.requestAnimationFrame(update);
      }
      const resize = view.ResizeObserver && new view.ResizeObserver(schedule);
      resize?.observe(layer);
      resize?.observe(tip);
      const changes = new view.MutationObserver(records => {
        if (records.some(record => !layer.contains(record.target))) schedule();
      });
      changes.observe(root, { subtree: true, childList: true, attributes: true,
        attributeFilter: ['disabled', 'open', 'data-teach', 'aria-pressed', 'aria-expanded'] });
      root.addEventListener('scroll', schedule, true);
      root.addEventListener('animationend', schedule);
      root.addEventListener('transitionend', schedule);
      update();
      return () => {
        changes.disconnect();
        resize?.disconnect();
        root.removeEventListener('scroll', schedule, true);
        root.removeEventListener('animationend', schedule);
        root.removeEventListener('transitionend', schedule);
        if (frame) view.cancelAnimationFrame(frame);
      };
    }, [lesson, busy, report, dream, exhausted]);

    return h('div', { className: 'tm-teach', ref, style: { visibility: 'hidden' } },
      h('style', null, WALK_STYLE),
      h('div', { className: 'tm-teach-ring', 'aria-hidden': true }),
      h('div', { className: 'tm-teach-pointer', 'aria-hidden': true }, h('i')),
      h('aside', { className: 'tm-teach-tip', 'aria-label': '操作指引', 'aria-live': 'polite' },
        h('header', null, h('strong'), h('button', { type: 'button', onClick: onClose }, '结束指引')),
        h('div')));
  };
}
