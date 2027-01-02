export const CEREMONY_STYLE = `
.tm-rite {
  position:absolute; inset:0; z-index:110; isolation:isolate; overflow:auto;
  display:flex; flex-direction:column; gap:4vh; padding:4vh 5%; box-sizing:border-box;
  background-size:cover; background-position:center; color:#fae5b5; font-family:"STSong","SimSun",serif;
  --gilt:#eac480; --lacquer:#59241d;
}
.tm-rite::before {content:""; position:absolute; inset:0; z-index:-2; background:linear-gradient(180deg,#10151bf0,#13151bb0 25%,#1c100c73 60%,#110c09f0)}
.tm-rite.palace {--lacquer:#12443d}
.tm-rite header {display:flex; gap:18px; align-items:center; border-bottom:1px solid #f3cd7e69; padding-bottom:2vh}
.tm-rite header p {flex:1; line-height:1.7; font-size:clamp(14px,1.1vw,19px); color:#fff2d5; margin:0}
.tm-rite h2 {font:600 clamp(24px,2.3vw,44px)/1.5 "STKaiti","KaiTi",serif; letter-spacing:.2em; margin:0}
.tm-rite button,.tm-rite input {font:inherit; color:inherit; padding:9px 14px; border:1px solid #caa256a3; background:#21140d9e; cursor:pointer}
.tm-rite button:disabled {opacity:.62; cursor:wait}
.tm-rite button:not(:disabled):hover,.tm-rite button:focus-visible {outline:1px solid var(--gilt); outline-offset:3px}
.tm-rite-body {display:grid; grid-template-columns:1.65fr 1fr; flex:1; gap:3vw; min-height:410px; padding-bottom:3vh}
.tm-rite-lineup {display:flex; gap:1.2vw; padding:3vh 0}
.tm-rite .tm-rite-person {position:relative; flex:1; min-width:0; overflow:hidden; display:flex; align-items:center; flex-direction:column; justify-content:flex-end; padding:18px 5px; border-radius:48% 48% 2px 2px / 18% 18% 2px 2px; background:linear-gradient(#15191ddd,#51433088); box-shadow:inset 0 0 0 5px #24190ba8,inset 0 0 0 6px #bda36973; transition:transform .35s,border-color .4s; animation:tmRiteStep .82s var(--entrance) both}
.tm-rite-person::before {content:""; position:absolute; top:10%; width:85%; aspect-ratio:1; border-radius:100%; background:radial-gradient(#fee5ae8a,#ffe3a612); border:1px solid #f8dda057}
.tm-rite-person::after {content:""; position:absolute; inset:50% 0 0; background:linear-gradient(transparent,#130e0bfa 80%)}
.tm-rite-person img {position:absolute; bottom:0; width:165%; max-width:none; height:94%; object-fit:contain; object-position:center bottom; transition:transform .7s, filter .55s; filter:brightness(.78) saturate(.8)}
.tm-rite-person[aria-pressed=true] {background:linear-gradient(var(--lacquer),#b1804873); border-color:var(--gilt); box-shadow:0 0 25px #ebb85b47,inset 0 0 0 4px #401e0e,inset 0 0 0 6px var(--gilt); transform:translateY(-2vh)}
.tm-rite-person[aria-pressed=true] img {filter:none;transform:scale(1.06);transform-origin:bottom}
.tm-rite-person span,.tm-rite-person strong,.tm-rite-person small {z-index:1;text-shadow:0 2px 5px #000}
.tm-rite-person span {position:absolute; left:9%; top:14%; writing-mode:vertical-rl; letter-spacing:.24em; border:1px solid #d5ac57; padding:8px 4px; background:#762c21}
.tm-rite-person strong {font:600 clamp(21px,2vw,37px)/1.6 "STKaiti","KaiTi",serif; letter-spacing:.15em}
.tm-rite-person small {font-size:clamp(12px,1vw,16px); line-height:1.5; color:#ffecca}
.tm-rite-paper {display:flex; flex-direction:column; gap:1.7vh; min-width:0; padding:clamp(19px,2.4vw,44px); color:#372416; background:radial-gradient(ellipse at center,#fff7dc,#f3dfba 76%,#d6b884); outline:1px solid #997644;outline-offset:-9px;box-shadow:0 5px 25px #0c080aa8; animation:tmRitePage .42s both}
.tm-rite-paper h3 {display:flex; align-items:center; gap:14px; margin:0; font-size:clamp(20px,1.85vw,33px)}
.tm-rite-paper small {font-size:14px; font-weight:500; color:#754123; line-height:1.55}
.tm-rite-paper p {margin:0;line-height:1.65}
.tm-rite-reply {flex:1; min-height:95px; max-height:36vh; overflow:auto; scrollbar-width:thin; border-top:1px solid #99764470; padding-top:12px}
.tm-rite blockquote {margin:6px 0; font:500 clamp(16px,1.35vw,23px)/1.85 "STKaiti","KaiTi",serif; white-space:pre-wrap; overflow-wrap:anywhere}
.tm-rite-stats {display:flex;gap:22px;align-items:center}
.tm-rite-stats b {font-size:1.4em;color:#8c301d;margin-left:9px}
.tm-rite form {display:flex; gap:8px}
.tm-rite input {min-width:0; flex:1; background:#fffaec99;border:1px solid #966a42;cursor:text}
.tm-rite-paper button {background:var(--lacquer); color:#fff2d7; border-color:#74452a}
.tm-rite-paper .tm-rite-bargain,.tm-rite-plan {padding:7px 10px; background:#a2642410; text-align:left; color:#75301a; font-size:14px; line-height:1.5; border:1px solid #a2642450}
.tm-rite-paper .tm-rite-bargain:hover {background:#a2642426; border-color:#7b371b}
.tm-rite .tm-rite-issue {background:#902d21; padding:13px; font-weight:600; letter-spacing:.13em; box-shadow:inset 0 0 0 3px #7f2a1d,inset 0 0 0 4px #ddac68}
.tm-rite-confirm {line-height:1.6; animation:tmRitePage .28s}
.tm-rite-curtain,.tm-rite-gold {position:absolute; inset:0; pointer-events:none;overflow:hidden;z-index:-1}
.tm-rite-curtain {z-index:2; background:repeating-linear-gradient(90deg,var(--lacquer),#230f0b 4%,var(--lacquer) 8%); animation:tmRiteLift .9s cubic-bezier(.7,0,.24,1) both}
.tm-rite-gold i {position:absolute;width:5px;height:8px;border-radius:80% 0;background:#ffe49b;animation:tmRiteDrift linear infinite}
@keyframes tmRiteLift {from{clip-path:inset(0)}to{clip-path:inset(0 0 100%)}}
@keyframes tmRiteDrift {from{transform:translateY(-5vh) rotate(0);opacity:.9}to{transform:translate(5vw,100vh) rotate(500deg);opacity:.1}}
@keyframes tmRiteStep {from{opacity:0;translate:0 35px}to{opacity:1;translate:0 0}}
@keyframes tmRitePage {from{opacity:.3;transform:translateX(14px)}to{opacity:1;transform:none}}
.tm-rite.is-still * {animation:none!important;transition:none!important}
.tm-rite.is-still .tm-rite-curtain,.tm-rite.is-still .tm-rite-gold {display:none}
@media(prefers-reduced-motion:reduce){.tm-rite *{animation:none!important;transition:none!important}.tm-rite-curtain,.tm-rite-gold{display:none}}
@media(max-width:850px),(max-height:620px){
  .tm-rite {padding:12px 3%;gap:12px}
  .tm-rite header{flex-wrap:wrap;gap:7px}
  .tm-rite header p {order:4;flex-basis:100%}
  .tm-rite header div{margin-right:auto}
  .tm-rite header small{display:none}
}
@media(max-width:760px) {
  .tm-rite-body{display:flex;flex-direction:column;gap:10px;min-height:0;padding-bottom:14px}
  .tm-rite-lineup{height:30dvh;min-height:168px;gap:6px;padding:6px 0}
  .tm-rite-person span{top:10%;font-size:11.5px;padding:3px 2px}
  .tm-rite-person small{display:none}
  .tm-rite .tm-rite-person{padding:4px}
  .tm-rite-paper{padding:14px 14px;gap:8px}
  .tm-rite-reply{min-height:70px;max-height:30dvh}
}
@media(max-height:540px) {
  .tm-rite {padding:8px 12px;gap:6px}
  .tm-rite header {padding-bottom:5px;gap:8px;flex-wrap:nowrap}
  .tm-rite header p {display:none}
  .tm-rite h2 {font-size:20px;letter-spacing:.12em}
  .tm-rite button,.tm-rite input {padding:5px 9px;font-size:12.5px}
  .tm-rite-body {display:grid;grid-template-columns:1.25fr 1fr;gap:10px;min-height:0;padding-bottom:4px;overflow:hidden}
  .tm-rite-lineup {height:auto;min-height:0;padding:4px 0;gap:6px}
  .tm-rite-person strong {font-size:17px}
  .tm-rite-person span {top:8%;font-size:11px;padding:3px 2px}
  .tm-rite-person small {display:none}
  .tm-rite .tm-rite-person {padding:6px 4px}
  .tm-rite-paper {padding:10px 12px;gap:5px;overflow-y:auto;outline-offset:-5px}
  .tm-rite-paper h3 {font-size:16px}
  .tm-rite-paper small,.tm-rite-paper p {font-size:12px;line-height:1.45}
  .tm-rite-reply {min-height:46px;max-height:26dvh;padding-top:6px}
  .tm-rite blockquote {font-size:13.5px;line-height:1.5}
  .tm-rite .tm-rite-issue {padding:7px 10px;font-size:13px}
}
`;
