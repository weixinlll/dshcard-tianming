/**
 * Layer 4a 100% Pure-Code Procedural Vintage Parchment & Ink Cartography Engine
 * ZERO external PNGs, ZERO JPG backgrounds, ZERO lazy base64 raster cheats!
 * Every single pixel (aged parchment grain, sepia wash, green-to-ochre terrain tinting,
 * NW-lit shaded relief, snow-capped mountain ridges, hand-drawn coastlines, rivers,
 * concentric ocean wave linework, compass rhumb lines, graticules, Great Wall,
 * Grand Canal, and stylized corner/polar cloud borders) is synthesized purely from
 * mathematical noise + Natural Earth vector geometry via Canvas 2D.
 *
 * Bundle safety (DSH build.mjs single-closure):
 * - Globally unique `WMP_` prefix for all top-level symbols.
 * - Reads `WMG_*` constants from sibling `world-geo-data.mjs`.
 * - Zero React/domain/host imports.
 */

import {
  WMG_QUANT,
  WMG_CENTER_LON,
  WMG_LAND_POLYGONS,
  WMG_BORDER_ARCS,
  WMG_RIVERS,
  WMG_MOUNTAINS,
  WMG_GREAT_WALL,
  WMG_GRAND_CANAL,
  WMG_CHINA_LAKES,
  WMG_NODE_LONLAT,
  WMG_BIOME_ARID,
  WMG_BIOME_SNOW,
} from './world-geo-data.mjs';

const WMP_DEG2RAD = Math.PI / 180;

// === Deterministic Fast Noise (Pure Integer Hashing — Zero Math.random!) ===
function WMP_hash2(ix, iy, seed = 1627) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function WMP_smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function WMP_valueNoise(x, y, seed = 1627) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = WMP_smoothstep(x - ix);
  const fy = WMP_smoothstep(y - iy);
  const v00 = WMP_hash2(ix, iy, seed);
  const v10 = WMP_hash2(ix + 1, iy, seed);
  const v01 = WMP_hash2(ix, iy + 1, seed);
  const v11 = WMP_hash2(ix + 1, iy + 1, seed);
  const i0 = v00 + (v10 - v00) * fx;
  const i1 = v01 + (v11 - v01) * fx;
  return i0 + (i1 - i0) * fy;
}

function WMP_fbm(x, y, octaves = 4, seed = 1627) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += WMP_valueNoise(x * freq, y * freq, seed + i * 97) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return val / norm;
}

function WMP_clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function WMP_lerp(a, b, t) {
  return a + (b - a) * t;
}

// Shift longitude so `centerLon` (150°E) sits dead center -> cut lies in mid-Atlantic (-30°W)
export function WMP_shiftLon(lon, centerLon = WMG_CENTER_LON) {
  let u = ((lon - centerLon + 540) % 360) - 180;
  if (u === -180 && lon > 0) u = 180;
  return u;
}

/**
 * Pure-code cartographic projections for all 3 map modes (`world`, `china`, `frontier`).
 * Every projection exposes `{ mode, width, height, project(lon, lat), unproject(x, y), wrapCut }`.
 */
export function WMP_createProjection(mode, width, height) {
  if (mode === 'china') {
    const lonMin = 66;
    const lonMax = 148;
    const latMin = 12;
    const latMax = 53;
    return {
      mode: 'china',
      width,
      height,
      lonMin,
      lonMax,
      latMin,
      latMax,
      project(lon, lat) {
        const x = ((lon - lonMin) / (lonMax - lonMin)) * width;
        const y = ((latMax - lat) / (latMax - latMin)) * height;
        return [x, y];
      },
      unproject(x, y) {
        const lon = lonMin + (x / width) * (lonMax - lonMin);
        const lat = latMax - (y / height) * (latMax - latMin);
        return [lon, lat];
      },
      isVisible(lon, lat) {
        return lon >= lonMin - 18 && lon <= lonMax + 18 && lat >= latMin - 12 && lat <= latMax + 12;
      },
    };
  }

  if (mode === 'frontier') {
    const lonMin = 104.5;
    const lonMax = 129.0;
    const latMin = 34.4;
    const latMax = 45.2;
    return {
      mode: 'frontier',
      width,
      height,
      lonMin,
      lonMax,
      latMin,
      latMax,
      project(lon, lat) {
        const x = ((lon - lonMin) / (lonMax - lonMin)) * width;
        const y = ((latMax - lat) / (latMax - latMin)) * height;
        return [x, y];
      },
      unproject(x, y) {
        const lon = lonMin + (x / width) * (lonMax - lonMin);
        const lat = latMax - (y / height) * (latMax - latMin);
        return [lon, lat];
      },
      isVisible(lon, lat) {
        return lon >= lonMin - 8 && lon <= lonMax + 8 && lat >= latMin - 6 && lat <= latMax + 6;
      },
    };
  }

  // Default: `world` — Pacific-centered Robinson-inspired vintage folio projection!
  // Eurasia / Africa / Australia on left-center, Bering Strait unbroken near x=57%, Americas on right.
  const padX = width * 0.022;
  const padY = height * 0.032;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const latMax = 84;
  const latMin = -78;

  const curveFactor = lat => {
    const t = Math.abs(lat) / 90;
    return 1 - 0.16 * t * t;
  };

  return {
    mode: 'world',
    width,
    height,
    lonMin: -180,
    lonMax: 180,
    latMin,
    latMax,
    project(lon, lat) {
      const u = WMP_shiftLon(lon, WMG_CENTER_LON);
      const cf = curveFactor(lat);
      const x = padX + (0.5 + (u / 360) * cf) * usableW;
      const latNorm = (latMax - lat) / (latMax - latMin);
      const y = padY + latNorm * usableH;
      return [x, y];
    },
    unproject(x, y) {
      const latNorm = (y - padY) / usableH;
      const lat = latMax - latNorm * (latMax - latMin);
      const cf = curveFactor(WMP_clamp(lat, -85, 85));
      const u = ((x - padX) / usableW - 0.5) * (360 / cf);
      let lon = u + WMG_CENTER_LON;
      if (lon > 180) lon -= 360;
      if (lon < -180) lon += 360;
      return [lon, lat];
    },
    isVisible() {
      return true;
    },
  };
}

export function WMP_projectNode(nodeId, proj, fallbackPctX = 50, fallbackPctY = 50) {
  const ll = WMG_NODE_LONLAT[nodeId];
  if (!ll || !proj) {
    return [(fallbackPctX / 100) * (proj?.width || 1000), (fallbackPctY / 100) * (proj?.height || 562)];
  }
  return proj.project(ll[0], ll[1]);
}

// === Polygon Path Tracer (Handles Pacific Cut `-30°W` & `±180°` Bering Seam Gracefully!) ===
function WMP_traceRing(ctx, flat, proj, closeRing = true, skipSeam = false) {
  if (!flat || flat.length < 4) return;
  const invQ = 1 / WMG_QUANT;
  let prevU = null;
  let prevRawLon = null;
  let started = false;
  const isWorld = proj.mode === 'world';

  for (let i = 0; i < flat.length; i += 2) {
    const lon = flat[i] * invQ;
    const lat = flat[i + 1] * invQ;
    const u = isWorld ? WMP_shiftLon(lon, WMG_CENTER_LON) : lon;
    const [px, py] = proj.project(lon, lat);

    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else if (isWorld && Math.abs(u - prevU) > 150) {
      // Crossed the -30°W mid-Atlantic cut — lift pen cleanly instead of slashing across the map!
      ctx.moveTo(px, py);
    } else if (skipSeam && prevRawLon !== null && Math.abs(Math.abs(lon) - 180) < 0.2 && Math.abs(Math.abs(prevRawLon) - 180) < 0.2) {
      // Hide synthetic ±180° vertical clip edge in Chukotka / Bering Strait when stroking coastlines!
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
    prevU = u;
    prevRawLon = lon;
  }

  if (closeRing && started && !skipSeam) {
    ctx.closePath();
  }
}

// Smooth closed/open ring using Chaikin corner-cutting (makes zoomed Bohai/Shandong bays buttery hand-inked!)
function WMP_chaikinSmooth(flat, passes = 1) {
  if (!flat || flat.length < 8 || passes <= 0) return flat;
  let pts = flat;
  for (let p = 0; p < passes; p++) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i += 2) {
      const x0 = pts[i];
      const y0 = pts[i + 1];
      const x1 = pts[(i + 2) % n];
      const y1 = pts[(i + 3) % n];
      if (Math.abs(x1 - x0) > 1000) {
        out.push(x0, y0);
        continue;
      }
      out.push(x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25);
      out.push(x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75);
    }
    pts = out;
  }
  return pts;
}

function WMP_traceAllLand(ctx, proj, skipSeam = false) {
  ctx.beginPath();
  const smoothPasses = proj.mode === 'frontier' ? 2 : proj.mode === 'china' ? 1 : 0;
  for (let i = 0; i < WMG_LAND_POLYGONS.length; i++) {
    const entry = WMG_LAND_POLYGONS[i];
    const outerRaw = Array.isArray(entry) ? entry : entry.o;
    const holes = Array.isArray(entry) ? null : entry.h;
    if (proj.mode !== 'world') {
      let hit = false;
      for (let j = 0; j < outerRaw.length; j += 6) {
        if (proj.isVisible(outerRaw[j] / WMG_QUANT, outerRaw[j + 1] / WMG_QUANT)) {
          hit = true;
          break;
        }
      }
      if (!hit) continue;
    }
    const outer = smoothPasses > 0 ? WMP_chaikinSmooth(outerRaw, smoothPasses) : outerRaw;
    WMP_traceRing(ctx, outer, proj, !skipSeam, skipSeam);
    if (holes && !skipSeam) {
      for (let h = 0; h < holes.length; h++) {
        WMP_traceRing(ctx, holes[h], proj, true, false);
      }
    }
  }
}

function WMP_fillAntarcticaBand(ctx, proj) {
  if (proj.mode !== 'world') return;
  // Smooth continuous polar icy coastline ribbon along bottom edge to ensure zero cut artifacts
  ctx.beginPath();
  let first = true;
  for (let s = 0; s <= 120; s++) {
    const u = -180 + (s / 120) * 360;
    let lon = u + WMG_CENTER_LON;
    if (lon > 180) lon -= 360;
    const n = WMP_fbm(s * 0.14, 7.2, 3, 409) * 3.8 + WMP_fbm(s * 0.45, 2.1, 2, 701) * 1.4;
    // Slight Antarctic Peninsula jutting north near -62°W (u ≈ +148°)
    const pen = Math.exp(-Math.pow((lon + 62) / 14, 2)) * 8.5;
    const lat = -71.5 + n + pen;
    const [x, y] = proj.project(lon, lat);
    if (first) {
      ctx.moveTo(x, y);
      first = false;
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.lineTo(proj.width, proj.height + 6);
  ctx.lineTo(0, proj.height + 6);
  ctx.closePath();
  const iceGrad = ctx.createLinearGradient(0, proj.height * 0.87, 0, proj.height);
  iceGrad.addColorStop(0, '#EBE3CE');
  iceGrad.addColorStop(1, '#DDD1B5');
  ctx.fillStyle = iceGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 46, 32, 0.72)';
  ctx.lineWidth = 1.25;
  ctx.stroke();
}

// === Elevation & Biome Math (Pure Procedural Shader!) ===
function WMP_evalAridWeight(lon, lat) {
  let w = 0;
  for (let i = 0; i < WMG_BIOME_ARID.length; i++) {
    const b = WMG_BIOME_ARID[i];
    const dl = (lon - b.lon) / b.rx;
    const dt = (lat - b.lat) / b.ry;
    const d2 = dl * dl + dt * dt;
    if (d2 < 2.2) {
      const k = Math.exp(-d2 * 1.15) * b.strength;
      if (k > w) w = k;
    }
  }
  return WMP_clamp(w, 0, 1);
}

function WMP_evalSnowWeight(lon, lat) {
  let w = 0;
  for (let i = 0; i < WMG_BIOME_SNOW.length; i++) {
    const b = WMG_BIOME_SNOW[i];
    const dl = (lon - b.lon) / b.rx;
    const dt = (lat - b.lat) / b.ry;
    const d2 = dl * dl + dt * dt;
    if (d2 < 2.0) {
      const k = Math.exp(-d2 * 1.35) * b.strength;
      if (k > w) w = k;
    }
  }
  return WMP_clamp(w, 0, 1);
}

function WMP_evalMountainElevation(lon, lat) {
  let e = 0;
  for (let i = 0; i < WMG_MOUNTAINS.length; i++) {
    const m = WMG_MOUNTAINS[i];
    const pts = m.pts;
    for (let j = 0; j < pts.length - 2; j += 2) {
      const x1 = pts[j];
      const y1 = pts[j + 1];
      const x2 = pts[j + 2];
      const y2 = pts[j + 3];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len2 = dx * dx + dy * dy + 0.001;
      const t = WMP_clamp(((lon - x1) * dx + (lat - y1) * dy) / len2, 0, 1);
      const px = x1 + t * dx;
      const py = y1 + t * dy;
      const dist2 = (lon - px) * (lon - px) + (lat - py) * (lat - py);
      if (dist2 < 18) {
        const contrib = Math.exp(-dist2 / (3.2 + m.height * 3.8)) * m.height;
        if (contrib > e) e = contrib;
      }
    }
  }
  return e;
}

// Ridged multifractal noise (`1 - |2n - 1|` sharpened) — produces authentic sculpted mountain ridges & valleys!
function WMP_ridgedFbm(x, y, octaves = 4, seed = 4219) {
  let val = 0;
  let amp = 0.52;
  let freq = 1;
  let norm = 0;
  let weight = 1;
  for (let i = 0; i < octaves; i++) {
    const n = WMP_valueNoise(x * freq, y * freq, seed + i * 131);
    let signal = 1 - Math.abs(n * 2 - 1);
    signal = signal * signal * weight;
    weight = WMP_clamp(signal * 1.9, 0.18, 1);
    val += signal * amp;
    norm += amp;
    amp *= 0.48;
    freq *= 2.08;
  }
  return WMP_clamp(val / norm, 0, 1);
}

// Smooth C1 box mask (`0` outside, smoothly ramping to `1` inside over `feather` degrees — ZERO rectangular cliff seams!)
function WMP_smoothRange(val, lo, hi, feather = 3.0) {
  const a = WMP_smoothstep(WMP_clamp((val - (lo - feather)) / feather, 0, 1));
  const b = WMP_smoothstep(WMP_clamp(((hi + feather) - val) / feather, 0, 1));
  return a * b;
}

// Broad continuous terrain relief field (`[lon, lat] -> 0..1+`) combining domain-warped ridged FBM + real mountain chains!
// 100% C1 continuous everywhere — ZERO step-function box seams in Sobel hillshade!
function WMP_sampleReliefField(lon, lat, mode) {
  const freq = mode === 'frontier' ? 0.56 : mode === 'china' ? 0.27 : 0.135;
  // Domain warp for organic geological folds & flowing Song-Ming ink-wash curves!
  const wx = WMP_fbm(lon * freq * 0.58 + 3.1, lat * freq * 0.58 + 7.4, 2, 1301) - 0.5;
  const wy = WMP_fbm(lon * freq * 0.58 + 9.2, lat * freq * 0.58 + 2.7, 2, 1907) - 0.5;
  const ridge = WMP_ridgedFbm(lon * freq + wx * 1.65, lat * freq + wy * 1.65, 4, 4219);
  const fine = WMP_ridgedFbm(lon * freq * 2.6 + wy * 0.65, lat * freq * 2.6 + wx * 0.65, 2, 7109);

  let chain = WMP_evalMountainElevation(lon, lat);
  // Extra lush sculptural mountain massifs framing Southern China (`china` mode) & Great Wall (`frontier` mode)!
  if (mode === 'china') {
    const southMask = WMP_smoothRange(lon, 96, 119.5, 4.5) * WMP_smoothRange(lat, 21, 34, 3.8);
    const basinX = (lon - 105.5) / 4.2;
    const basinY = (lat - 30.2) / 2.6;
    const sichuanDip = Math.exp(-(basinX * basinX + basinY * basinY));
    const southHills = southMask * (1 - sichuanDip * 0.7) * 0.52;
    chain = Math.max(chain, southHills);
    // Smooth Yan / Changbai / Mongolian upland arch framing North China
    const northArch = WMP_smoothRange(lon, 111, 126, 4.0) * WMP_smoothRange(lat, 39.8, 45.5, 2.8) * 0.38;
    chain = Math.max(chain, northArch);
  } else if (mode === 'frontier') {
    // Dramatic smooth Yanshan / Taihang / Liaodong mountain wall framing Great Wall & Shanhaiguan!
    const wallDist = Math.abs(lat - (40.3 + Math.sin(lon * 0.25) * 0.55));
    const wallRidge = Math.exp(-(wallDist * wallDist) / 3.4) * 0.76;
    const neMask = WMP_smoothstep(WMP_clamp((lon - 120.2) / 3.8, 0, 1)) * WMP_smoothstep(WMP_clamp((lat - 38.2) / 3.0, 0, 1)) * 0.56;
    const westMask = WMP_smoothstep(WMP_clamp((115.6 - lon) / 4.2, 0, 1)) * 0.44;
    // Softly blend down near the flat North China Plain so Beijing/Canal breathe cleanly
    const plainDip = Math.exp(-(Math.pow((lon - 117.2) / 3.2, 2) + Math.pow((lat - 37.8) / 2.2, 2)));
    chain = Math.max(chain, wallRidge, neMask, westMask) * (1 - plainDip * 0.58);
  }

  return chain * (0.58 + ridge * 0.72) + ridge * (mode === 'world' ? 0.14 : 0.20) + fine * 0.08;
}

// === Layer 1 & 2: High-Craft Procedural Parchment Paper + Ridged-FBM Ink-Wash Topographic Shader ===
function WMP_buildBasePixelCanvas(proj, scaleDiv = 1) {
  const cw = Math.max(640, Math.round(proj.width / scaleDiv));
  const ch = Math.max(360, Math.round(proj.height / scaleDiv));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // Build exact land mask canvas at matching resolution
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = cw;
  maskCanvas.height = ch;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  mctx.save();
  mctx.scale(cw / proj.width, ch / proj.height);
  mctx.fillStyle = '#000';
  WMP_traceAllLand(mctx, proj, false);
  mctx.fill('evenodd');
  mctx.restore();
  const maskData = mctx.getImageData(0, 0, cw, ch).data;

  // Precompute soft distance-from-coast watercolor wet-edge buffer inside land
  const isChina = proj.mode === 'china';
  const isFrontier = proj.mode === 'frontier';
  const isWorld = proj.mode === 'world';

  // Build elevation grid first so Sobel/central-difference NW hillshade is silky & razor-detailed!
  const elevGrid = new Float32Array(cw * ch);
  const lonGrid = new Float32Array(cw * ch);
  const latGrid = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    const sy = (y + 0.5) * (proj.height / ch);
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      if (maskData[i * 4 + 3] <= 30) continue;
      const sx = (x + 0.5) * (proj.width / cw);
      const [lon, lat] = proj.unproject(sx, sy);
      lonGrid[i] = lon;
      latGrid[i] = lat;
      elevGrid[i] = WMP_sampleReliefField(lon, lat, proj.mode);
    }
  }

  const img = ctx.createImageData(cw, ch);
  const px = img.data;
  const invW = 1 / cw;
  const invH = 1 / ch;

  for (let y = 0; y < ch; y++) {
    const ny = y * invH;
    const laidLine = Math.sin(y * 1.65) * 0.5 + 0.5;
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      const nx = x * invW;
      const idx = i * 4;
      const landAlpha = maskData[idx + 3];

      // Rich antique Xuan / cotton parchment paper grain + organic tea wash + folio crease
      const broad = WMP_fbm(nx * 4.8, ny * 3.6, 3, 1627);
      const mid = WMP_fbm(nx * 19.0, ny * 13.0, 3, 3089);
      const fiber = WMP_valueNoise(nx * 110, ny * 14, 709) - 0.5;
      const tooth = WMP_hash2(x, y, 911);
      const chainLine = (x % 58 === 0) ? 0.02 : 0;

      const dxEdge = Math.abs(nx - 0.5) * 2;
      const dyEdge = Math.abs(ny - 0.5) * 2;
      const vig = WMP_clamp((dxEdge * dxEdge * 0.44 + dyEdge * dyEdge * 0.54) * 0.88, 0, 1);
      const foldDist = Math.abs(nx - 0.5);
      const foldShade = isWorld && foldDist < 0.015 ? Math.sin((foldDist / 0.015) * Math.PI * 0.5) : 1;
      const creaseMul = isWorld ? 0.92 + foldShade * 0.08 : 1;

      // UNIFIED Royal Atlas Parchment Ocean Base across ALL 3 maps (`world` / `china` / `frontier`)!
      let r = 221 + (broad - 0.5) * 24 + (mid - 0.5) * 14 + fiber * 7 + (tooth - 0.5) * 6 - vig * 34 + (laidLine - 0.5) * 2.4;
      let g = 204 + (broad - 0.5) * 22 + (mid - 0.5) * 13 + fiber * 6 + (tooth - 0.5) * 5 - vig * 36 + (laidLine - 0.5) * 2.0;
      let b = 164 + (broad - 0.5) * 19 + (mid - 0.5) * 11 + fiber * 5 + (tooth - 0.5) * 5 - vig * 36 + (laidLine - 0.5) * 1.8;

      if (isChina) {
        // Barely lighter warm ivory-parchment nuance so East Asia breathes with elegance
        r += 5;
        g += 7;
        b += 11;
      }

      if (landAlpha > 30) {
        const lon = lonGrid[i];
        const lat = latGrid[i];
        const elev = elevGrid[i];

        // Gentle, silky NW directional hillshade (soft watercolor relief — zero harsh black collars!)
        const xL = x > 0 ? x - 1 : x;
        const xR = x < cw - 1 ? x + 1 : x;
        const yU = y > 0 ? y - 1 : y;
        const yD = y < ch - 1 ? y + 1 : y;
        const eL = elevGrid[y * cw + xL] || elev;
        const eR = elevGrid[y * cw + xR] || elev;
        const eU = elevGrid[yU * cw + x] || elev;
        const eD = elevGrid[yD * cw + x] || elev;
        const dx = eR - eL;
        const dy = eD - eU;
        const slope = Math.min(1, Math.hypot(dx, dy) * (isWorld ? 5.6 : isChina ? 6.8 : 6.4));
        const nwLight = WMP_clamp((-dx - dy) * (isWorld ? 4.8 : isChina ? 5.5 : 5.4), -0.46, 0.42);

        const noiseVar = (mid - 0.5) * 0.24;
        const mtnElev = WMP_evalMountainElevation(lon, lat);
        const arid = WMP_clamp(WMP_evalAridWeight(lon, lat) + noiseVar * 0.55, 0, 1);
        // Smooth organic snow-line mask — soft warm alabaster drifting down ridges
        const peakSnow = WMP_smoothstep(WMP_clamp((mtnElev - 0.48) / 0.40, 0, 1)) * WMP_smoothstep(WMP_clamp((elev - 0.36) / 0.46, 0, 1));
        const plateauSnow = WMP_evalSnowWeight(lon, lat) * WMP_clamp(0.42 + elev * 0.72 + (mid - 0.5) * 0.48, 0, 1);
        const snow = WMP_clamp(Math.max(peakSnow, plateauSnow) + (broad - 0.5) * 0.14, 0, 1);
        const tundra = WMP_clamp((Math.abs(lat) - 56) / 14, 0, 1);

        // Soft coastal pigment pooling (`watercolor wet-edge`)
        const coastalHit =
          (x > 2 && maskData[(y * cw + (x - 2)) * 4 + 3] < 30) ||
          (x < cw - 3 && maskData[(y * cw + (x + 2)) * 4 + 3] < 30) ||
          (y > 2 && maskData[((y - 2) * cw + x) * 4 + 3] < 30) ||
          (y < ch - 3 && maskData[((y + 2) * cw + x) * 4 + 3] < 30);

        // UNIFIED Kunyu × Song-Ming Sage-Celadon + Warm Ochre + Soft Sepia-Ink Mountain Wash across ALL 3 maps!
        let lr = 148;
        let lg = 168;
        let lb = 138;

        if (isChina) {
          // Slightly richer Song-Ming mineral celadon south of the Huai/Yangtze
          const lush = WMP_clamp((36 - lat) / 22, 0, 1) * WMP_clamp((lon - 96) / 18, 0, 1);
          lr = WMP_lerp(lr, 108, lush * 0.48);
          lg = WMP_lerp(lg, 148, lush * 0.48);
          lb = WMP_lerp(lb, 134, lush * 0.48);
          const nwArid = WMP_clamp(Math.max(arid, WMP_smoothstep(WMP_clamp((lat - 31) / 12, 0, 1)) * WMP_smoothstep(WMP_clamp((116 - lon) / 22, 0, 1))), 0, 1);
          lr = WMP_lerp(lr, 208, nwArid * 0.86);
          lg = WMP_lerp(lg, 184, nwArid * 0.86);
          lb = WMP_lerp(lb, 140, nwArid * 0.86);
        } else if (isFrontier) {
          // Harmonized frontier lowlands: sage-green plains blended into warm northern loess ochre
          const loessMix = WMP_smoothstep(WMP_clamp((lat - 36.2) / 6.0, 0, 1)) * 0.65 + (1 - WMP_smoothstep(WMP_clamp((lon - 115) / 8.0, 0, 1))) * 0.25;
          lr = WMP_lerp(144, 205, WMP_clamp(loessMix, 0, 0.82));
          lg = WMP_lerp(164, 182, WMP_clamp(loessMix, 0, 0.82));
          lb = WMP_lerp(136, 138, WMP_clamp(loessMix, 0, 0.82));
        } else {
          // World: lush sage lowlands -> warm golden-ochre deserts -> pale gray-moss tundra
          lr = WMP_lerp(lr, 210, arid * 0.92);
          lg = WMP_lerp(lg, 182, arid * 0.92);
          lb = WMP_lerp(lb, 130, arid * 0.92);
          lr = WMP_lerp(lr, 186, tundra * 0.60);
          lg = WMP_lerp(lg, 182, tundra * 0.60);
          lb = WMP_lerp(lb, 160, tundra * 0.60);
        }

        // Unified soft warm sepia-slate mountain ink wash (eliminates harsh charcoal ring around Tibet!)
        const ridgeMix = WMP_clamp((elev - 0.26) * 1.0 + slope * 0.42, 0, 0.68);
        const mR = isChina ? 68 : 104;
        const mG = isChina ? 82 : 94;
        const mB = isChina ? 74 : 74;
        lr = WMP_lerp(lr, mR, ridgeMix * 0.68);
        lg = WMP_lerp(lg, mG, ridgeMix * 0.68);
        lb = WMP_lerp(lb, mB, ridgeMix * 0.68);

        // Warm parchment-ivory snow brushing (delicate & cohesive — zero harsh white blotch!)
        if (snow > 0.20) {
          const sm = WMP_smoothstep(WMP_clamp((snow - 0.20) / 0.72, 0, 1)) * 0.68;
          const ridgeBright = WMP_clamp(0.84 + nwLight * 0.28, 0.68, 1.0);
          lr = WMP_lerp(lr, 232 * ridgeBright, sm);
          lg = WMP_lerp(lg, 224 * ridgeBright, sm);
          lb = WMP_lerp(lb, 206 * ridgeBright, sm);
        }

        const mod = (broad - 0.5) * 16 + (mid - 0.5) * 12 + fiber * 6 + (tooth - 0.5) * 6 + nwLight * 46 - slope * 18 - vig * 24;
        lr += mod;
        lg += mod * 0.96;
        lb += mod * 0.88;

        if (coastalHit) {
          lr *= 0.86;
          lg *= 0.88;
          lb *= 0.85;
        }

        const blend = landAlpha / 255;
        r = WMP_lerp(r, lr, blend);
        g = WMP_lerp(g, lg, blend);
        b = WMP_lerp(b, lb, blend);
      } else if (isFrontier) {
        // Unified antique shoal wash on Bohai Sea (soft pale celadon-mineral tint into warm parchment — matches world & china!)
        const seaDepth = WMP_fbm(nx * 8, ny * 8, 3, 2131);
        r = WMP_lerp(r, 154, 0.26 + seaDepth * 0.16);
        g = WMP_lerp(g, 174, 0.28 + seaDepth * 0.16);
        b = WMP_lerp(b, 162, 0.28 + seaDepth * 0.16);
      }

      if (tooth > 0.9968 && vig > 0.22) {
        r -= 24;
        g -= 28;
        b -= 30;
      }

      px[idx] = WMP_clamp(Math.round((r - chainLine * 255) * creaseMul), 0, 255);
      px[idx + 1] = WMP_clamp(Math.round((g - chainLine * 255) * creaseMul), 0, 255);
      px[idx + 2] = WMP_clamp(Math.round((b - chainLine * 255) * creaseMul), 0, 255);
      px[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

// === Layer 3: Vintage Engraved Graticule Grid & Compass Roses ===
function WMP_drawGraticule(ctx, proj) {
  ctx.save();
  const isWorld = proj.mode === 'world';
  const step = isWorld ? 30 : proj.mode === 'china' ? 10 : 4;

  // Faint curved meridians
  ctx.strokeStyle = 'rgba(94, 72, 42, 0.22)';
  ctx.lineWidth = isWorld ? 0.75 : 0.65;
  for (let lon = isWorld ? -180 : Math.floor(proj.lonMin / step) * step; lon <= (isWorld ? 180 : proj.lonMax); lon += step) {
    ctx.beginPath();
    const latA = isWorld ? -76 : proj.latMin;
    const latB = isWorld ? 82 : proj.latMax;
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const lat = WMP_lerp(latA, latB, s / steps);
      const [x, y] = proj.project(lon, lat);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Parallels (Equator & Tropics subtly accented!)
  const lats = isWorld ? [-60, -45, -23.4, 0, 23.4, 45, 60, 75] : [];
  if (!isWorld) {
    for (let lat = Math.ceil(proj.latMin / step) * step; lat <= proj.latMax; lat += step) lats.push(lat);
  }
  for (let i = 0; i < lats.length; i++) {
    const lat = lats[i];
    const isSpecial = isWorld && (lat === 0 || Math.abs(lat - 23.4) < 0.2 || Math.abs(lat + 23.4) < 0.2);
    ctx.save();
    ctx.strokeStyle = isSpecial ? 'rgba(130, 86, 40, 0.30)' : 'rgba(94, 72, 42, 0.20)';
    ctx.lineWidth = lat === 0 ? 1.05 : isSpecial ? 0.8 : 0.65;
    if (isSpecial && lat !== 0) ctx.setLineDash([6, 4]);
    ctx.beginPath();
    const steps = 40;
    for (let s = 0; s <= steps; s++) {
      let lon;
      if (isWorld) {
        const u = -180 + (s / steps) * 360;
        lon = u + WMG_CENTER_LON;
        if (lon > 180) lon -= 360;
      } else {
        lon = WMP_lerp(proj.lonMin, proj.lonMax, s / steps);
      }
      const [x, y] = proj.project(lon, lat);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Vintage Compass Roses & Radiating Rhumb Rays (world & china subtle maritime touch)
  if (isWorld) {
    const roses = [
      { lon: 170, lat: -10, r: 28, rayLen: 660 },
      { lon: 78, lat: -24, r: 22, rayLen: 460 },
    ];
    for (const rose of roses) {
      const [cx, cy] = proj.project(rose.lon, rose.lat);
      ctx.save();
      for (let k = 0; k < 16; k++) {
        const ang = (k * Math.PI) / 8;
        ctx.strokeStyle = k % 4 === 0 ? 'rgba(92, 68, 36, 0.16)' : 'rgba(92, 68, 36, 0.08)';
        ctx.lineWidth = k % 4 === 0 ? 0.7 : 0.45;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * rose.rayLen, cy + Math.sin(ang) * rose.rayLen);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(98, 70, 36, 0.42)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(cx, cy, rose.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, rose.r * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4 - Math.PI / 2;
        const tipR = k % 2 === 0 ? rose.r * 1.24 : rose.r * 0.85;
        const sideR = rose.r * 0.22;
        ctx.fillStyle = k === 0 ? 'rgba(154, 38, 28, 0.55)' : k % 2 === 0 ? 'rgba(62, 48, 30, 0.42)' : 'rgba(168, 128, 66, 0.38)';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * tipR, cy + Math.sin(ang) * tipR);
        ctx.lineTo(cx + Math.cos(ang + 0.42) * sideR, cy + Math.sin(ang + 0.42) * sideR);
        ctx.lineTo(cx, cy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// === Layer 4: Concentric Engraved Shoreline Ripples & Open-Ocean Wave Linework ===
function WMP_drawOceanWaves(ctx, proj) {
  ctx.save();
  // Build clipped ocean region using inverse land mask so waves NEVER cross over continents!
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = proj.width;
  maskCanvas.height = proj.height;
  const mctx = maskCanvas.getContext('2d');
  mctx.fillStyle = '#000';
  WMP_traceAllLand(mctx, proj, false);
  mctx.fill('evenodd');

  const waveCanvas = document.createElement('canvas');
  waveCanvas.width = proj.width;
  waveCanvas.height = proj.height;
  const wctx = waveCanvas.getContext('2d');

  // 4A. Concentric hand-engraved coastal shoal ripples on ALL 3 maps (unified royal atlas craft!)
  {
    const ripples = [
      { width: 24, color: 'rgba(104, 124, 114, 0.14)' },
      { width: 15, color: 'rgba(84, 64, 38, 0.25)' },
      { width: 12, color: 'rgba(222, 204, 166, 0.86)' },
      { width: 7.2, color: 'rgba(80, 60, 36, 0.32)' },
      { width: 4.4, color: 'rgba(222, 202, 162, 0.90)' },
    ];
    for (const rp of ripples) {
      wctx.strokeStyle = rp.color;
      wctx.lineWidth = rp.width;
      wctx.lineJoin = 'round';
      WMP_traceAllLand(wctx, proj, true);
      wctx.stroke();
    }
  }

  // 4B. Woodblock rolling wave linework across open oceans (classic Kunyu `xiangshui` crests!)
  const wCount = proj.mode === 'world' ? 260 : proj.mode === 'china' ? 88 : 44;
  wctx.lineCap = 'round';
  for (let i = 0; i < wCount; i++) {
    const rx = WMP_hash2(i, 11, 2027);
    const ry = WMP_hash2(i, 29, 2027);
    const px = rx * proj.width;
    const py = (0.06 + ry * 0.88) * proj.height;
    const segs = 3 + (i % 3);
    const waveLen = (proj.mode === 'world' ? 24 : 30) + (i % 5) * 8;
    const amp = 3.6 + (i % 4) * 1.25;

    // Stacked copperplate engraved crest lines
    const rows = 3 + (i % 2);
    for (let row = 0; row < rows; row++) {
      const yOff = row * 4.8;
      wctx.strokeStyle = `rgba(82, 62, 36, ${0.30 - row * 0.06})`;
      wctx.lineWidth = row === 0 ? 1.18 : 0.78;
      wctx.beginPath();
      let cx = px;
      const cy = py + yOff;
      wctx.moveTo(cx, cy);
      for (let s = 0; s < segs; s++) {
        wctx.quadraticCurveTo(cx + waveLen * 0.5, cy - amp, cx + waveLen, cy);
        cx += waveLen;
      }
      wctx.stroke();
    }
  }

  // Punch out land so ALL ocean ripples & waves live cleanly ONLY on water!
  wctx.globalCompositeOperation = 'destination-out';
  wctx.drawImage(maskCanvas, 0, 0);
  wctx.globalCompositeOperation = 'source-over';

  ctx.drawImage(waveCanvas, 0, 0);
  ctx.restore();
}

// === Layer 5: Delicate Whispered Ink Ridge Crests (NO cartoon triangles, NO ruler stripes!) ===
// The 3D sculpted volume comes purely from our domain-warped ridged-FBM pixel shader above!
// This pass adds ONLY ultra-delicate antique copperplate ridge hairlines & soft snow sparkles along major crests.
function WMP_drawMountainRanges(ctx, proj) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < WMG_MOUNTAINS.length; i++) {
    const chain = WMG_MOUNTAINS[i];
    const pts = chain.pts;
    for (let j = 0; j < pts.length - 2; j += 2) {
      const lon1 = pts[j];
      const lat1 = pts[j + 1];
      const lon2 = pts[j + 2];
      const lat2 = pts[j + 3];
      if (!proj.isVisible(lon1, lat1) && !proj.isVisible(lon2, lat2)) continue;
      const dist = Math.hypot(lon2 - lon1, lat2 - lat1);
      const count = Math.max(2, Math.round(dist * (proj.mode === 'world' ? 0.65 : 0.9)));
      for (let k = 0; k < count; k++) {
        const t = k / count;
        const jx = (WMP_hash2(i * 31 + j, k, 613) - 0.5) * 1.1;
        const jy = (WMP_hash2(i * 19 + j, k + 7, 733) - 0.5) * 0.85;
        const lon = WMP_lerp(lon1, lon2, t) + jx;
        const lat = WMP_lerp(lat1, lat2, t) + jy;
        if (!proj.isVisible(lon, lat)) continue;
        const [x, y] = proj.project(lon, lat);
        const hSeed = WMP_hash2(i + 5, j * 13 + k, 887);
        const span = (proj.mode === 'world' ? 5.5 : 8.5) * (0.7 + hSeed * 0.6) * (0.65 + chain.height * 0.5);
        // Subtle hand-inked ridge hairline accent
        ctx.strokeStyle = chain.snow ? 'rgba(246, 240, 224, 0.52)' : 'rgba(54, 42, 28, 0.24)';
        ctx.lineWidth = chain.snow ? 1.15 : 0.72;
        ctx.beginPath();
        ctx.moveTo(x - span, y + span * 0.22);
        ctx.quadraticCurveTo(x - span * 0.15, y - span * 0.36, x + span, y + span * 0.16);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// === Layer 6: Smooth Quadratic-Spline Tapering Major Rivers & Lakes (Clipped to Land!) ===
function WMP_drawSmoothRiver(ctx, flat, proj, opts = {}) {
  if (!flat || flat.length < 4) return;
  const { color = '#335B60', edgeColor = null, maxWidth = 2.4 } = opts;
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) {
    pts.push(proj.project(flat[i], flat[i + 1]));
  }
  if (pts.length < 2) return;
  // Subdivide with subtle organic meander wobble for authentic hand-inked river bends
  const smooth = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (Math.abs(b[0] - a[0]) > proj.width * 0.5) continue;
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len > 14) {
      const wob = (WMP_hash2(i * 13, Math.round(mx), 317) - 0.5) * Math.min(12, len * 0.16);
      smooth.push([mx - (dy / len) * wob, my + (dx / len) * wob]);
    }
    smooth.push(b);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const traceSpline = () => {
    ctx.beginPath();
    ctx.moveTo(smooth[0][0], smooth[0][1]);
    for (let i = 1; i < smooth.length - 1; i++) {
      const cx = (smooth[i][0] + smooth[i + 1][0]) * 0.5;
      const cy = (smooth[i][1] + smooth[i + 1][1]) * 0.5;
      ctx.quadraticCurveTo(smooth[i][0], smooth[i][1], cx, cy);
    }
    const last = smooth[smooth.length - 1];
    ctx.lineTo(last[0], last[1]);
  };
  if (edgeColor) {
    traceSpline();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = maxWidth + 2.0;
    ctx.stroke();
  }
  traceSpline();
  ctx.strokeStyle = color;
  ctx.lineWidth = maxWidth;
  ctx.stroke();
  ctx.restore();
}

function WMP_drawHydrography(ctx, proj) {
  ctx.save();
  const isChina = proj.mode === 'china';
  const isFrontier = proj.mode === 'frontier';
  const widthMul = proj.mode === 'world' ? 0.92 : isChina ? 1.45 : 2.1;

  // Strictly clip all rivers inside continent land polygons so zero rivers spill into oceans!
  ctx.save();
  WMP_traceAllLand(ctx, proj, false);
  ctx.clip('evenodd');
  for (const [id, flat] of Object.entries(WMG_RIVERS)) {
    const isMajorEast = id === 'yellow' || id === 'yangtze' || id === 'pearl' || id === 'liao' || id === 'hai';
    if (isFrontier && !['yellow', 'liao', 'hai', 'wei', 'huai'].includes(id)) continue;
    const goldEdge = (isChina || isFrontier) && isMajorEast ? 'rgba(202, 168, 92, 0.52)' : null;
    WMP_drawSmoothRiver(ctx, flat, proj, {
      color: isFrontier ? '#3B5C66' : isMajorEast && isChina ? '#365F65' : '#3E5E5F',
      edgeColor: goldEdge,
      maxWidth: (isMajorEast ? 2.1 : 1.35) * widthMul,
    });
  }
  ctx.restore();

  // Interior China Lakes (Taihu, Poyang, Dongting, Qinghai)
  if (isChina || proj.mode === 'world') {
    for (const lake of WMG_CHINA_LAKES) {
      ctx.beginPath();
      for (let i = 0; i < lake.length; i += 2) {
        const [x, y] = proj.project(lake[i], lake[i + 1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#92ABA1';
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 38, 28, 0.65)';
      ctx.lineWidth = isChina ? 1.1 : 0.65;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// === Layer 7: Ming Great Wall, Grand Canal & Calligraphic Frontier Battle Arrows ===
function WMP_drawImperialInfrastructure(ctx, proj) {
  if (proj.mode === 'world') return;
  ctx.save();

  // Grand Canal (Golden braided grain vein!)
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < WMG_GRAND_CANAL.length; i += 2) {
    const [x, y] = proj.project(WMG_GRAND_CANAL[i], WMG_GRAND_CANAL[i + 1]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(84, 58, 22, 0.55)';
  ctx.lineWidth = proj.mode === 'frontier' ? 6.5 : 4.6;
  ctx.stroke();
  ctx.strokeStyle = '#D5A744';
  ctx.lineWidth = proj.mode === 'frontier' ? 3.2 : 2.3;
  ctx.setLineDash([8, 4]);
  ctx.stroke();
  ctx.restore();

  // Ming Great Wall (Double stone parapet + crenellations + square beacon watchtowers!)
  const wPts = [];
  for (let i = 0; i < WMG_GREAT_WALL.length; i += 2) {
    wPts.push(proj.project(WMG_GREAT_WALL[i], WMG_GREAT_WALL[i + 1]));
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  wPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.strokeStyle = '#33281C';
  ctx.lineWidth = proj.mode === 'frontier' ? 8.0 : 4.8;
  ctx.stroke();
  ctx.strokeStyle = '#D3C09B';
  ctx.lineWidth = proj.mode === 'frontier' ? 4.2 : 2.3;
  ctx.stroke();
  ctx.strokeStyle = '#4A3B2B';
  ctx.lineWidth = proj.mode === 'frontier' ? 1.8 : 1.1;
  ctx.setLineDash([5, 5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Square beacon watchtowers along the Wall
  const towerSize = proj.mode === 'frontier' ? 10.5 : 5.6;
  for (let i = 0; i < wPts.length; i++) {
    const [tx, ty] = wPts[i];
    ctx.fillStyle = '#4D3D2B';
    ctx.fillRect(tx - towerSize * 0.5, ty - towerSize * 0.65, towerSize, towerSize);
    ctx.strokeStyle = '#E5D3AD';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(tx - towerSize * 0.5, ty - towerSize * 0.65, towerSize, towerSize);
  }
  ctx.restore();

  // NOTE: War campaign arrows are rendered dynamically in FrontierWarScreen ONLY when real hostilities exist (never hardcoded!).

  ctx.restore();
}

// === Layer 8: Stylized Vintage Decorative Cloud Borders (Corners & Polar Edges!) ===
function WMP_drawXiangyunCloud(ctx, x, y, scale, flip = 1, alpha = 0.9) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);
  ctx.globalAlpha = alpha;

  // Main billowing parchment-ivory cloud body
  const drawBody = () => {
    ctx.beginPath();
    ctx.moveTo(-66, 12);
    ctx.bezierCurveTo(-76, -12, -46, -34, -20, -24);
    ctx.bezierCurveTo(-12, -46, 24, -48, 36, -24);
    ctx.bezierCurveTo(60, -26, 76, -4, 62, 16);
    ctx.bezierCurveTo(46, 28, -42, 30, -66, 12);
    ctx.closePath();
  };

  // Soft sepia drop shadow
  ctx.save();
  ctx.translate(2, 4);
  drawBody();
  ctx.fillStyle = 'rgba(92, 70, 42, 0.24)';
  ctx.fill();
  ctx.restore();

  const grad = ctx.createLinearGradient(0, -40, 0, 26);
  grad.addColorStop(0, '#F1E7D2');
  grad.addColorStop(0.55, '#E4D4B4');
  grad.addColorStop(1, '#CEB78E');
  drawBody();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(66, 52, 34, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner double curling spiral lines (classic Kunyu / Ming woodblock xiangyun!)
  ctx.strokeStyle = 'rgba(78, 60, 38, 0.52)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(-26, -2, 14, Math.PI * 0.15, Math.PI * 1.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8, -14, 17, Math.PI * 0.9, Math.PI * 2.15);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(36, -1, 13, Math.PI * 1.1, Math.PI * 2.45);
  ctx.stroke();

  ctx.restore();
}

function WMP_drawCloudBorders(ctx, proj) {
  const w = proj.width;
  const h = proj.height;
  if (proj.mode === 'frontier') {
    const fClouds = [
      { x: w * 0.045, y: h * 0.04, s: 1.0, f: 1, a: 0.72 },
      { x: w * 0.955, y: h * 0.04, s: 1.0, f: -1, a: 0.72 },
      { x: w * 0.05, y: h * 0.95, s: 1.05, f: 1, a: 0.7 },
      { x: w * 0.95, y: h * 0.95, s: 1.05, f: -1, a: 0.7 },
    ];
    for (const c of fClouds) {
      WMP_drawXiangyunCloud(ctx, c.x, c.y, c.s * (w / 1600), c.f, c.a);
    }
    return;
  }

  // Four lush Baroque / Ming corner cloud clusters + subtle Arctic/Antarctic edge wisps
  const clusters = [
    // Top-left polar cloud bank
    { x: w * 0.04, y: h * 0.035, s: 1.35, f: 1, a: 0.92 },
    { x: w * 0.11, y: h * 0.025, s: 0.95, f: -1, a: 0.85 },
    { x: w * 0.02, y: h * 0.105, s: 0.9, f: 1, a: 0.82 },
    // Top-right polar cloud bank
    { x: w * 0.96, y: h * 0.035, s: 1.35, f: -1, a: 0.92 },
    { x: w * 0.89, y: h * 0.025, s: 0.95, f: 1, a: 0.85 },
    { x: w * 0.98, y: h * 0.11, s: 0.88, f: -1, a: 0.8 },
    // Mid-top Arctic edge wisps
    { x: w * 0.44, y: h * 0.018, s: 0.82, f: 1, a: 0.65 },
    { x: w * 0.61, y: h * 0.02, s: 0.78, f: -1, a: 0.62 },
    // Bottom-left corner cloud bank
    { x: w * 0.05, y: h * 0.94, s: 1.4, f: 1, a: 0.92 },
    { x: w * 0.14, y: h * 0.955, s: 1.05, f: -1, a: 0.86 },
    { x: w * 0.025, y: h * 0.84, s: 0.95, f: 1, a: 0.82 },
    // Bottom-right corner cloud bank
    { x: w * 0.95, y: h * 0.94, s: 1.35, f: -1, a: 0.9 },
    { x: w * 0.86, y: h * 0.955, s: 0.98, f: 1, a: 0.84 },
    // Open mid-Atlantic / mid-Pacific soft cloud flourish
    ...(proj.mode === 'world'
      ? [
          { x: w * 0.955, y: h * 0.48, s: 0.72, f: -1, a: 0.62 },
          { x: w * 0.035, y: h * 0.56, s: 0.68, f: 1, a: 0.56 },
        ]
      : []),
  ];

  for (const c of clusters) {
    WMP_drawXiangyunCloud(ctx, c.x, c.y, c.s * (w / 1600), c.f, c.a);
  }
}

// === Layer 9: Crisp Ink Coastline Double-Stroke & Subtle Country Borders ===
function WMP_drawCoastlinesAndBorders(ctx, proj) {
  ctx.save();
  // Subtle country borders inside land only (world mode keeps subtle historical hint)
  if (proj.mode === 'world') {
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 54, 34, 0.24)';
    ctx.lineWidth = 0.65;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let i = 0; i < WMG_BORDER_ARCS.length; i++) {
      WMP_traceRing(ctx, WMG_BORDER_ARCS[i], proj, false, true);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Primary outer dark sepia-sumi ink coastline (skip artificial ±180° Chukotka seam!)
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = proj.mode === 'frontier' ? 'rgba(38, 30, 20, 0.88)' : 'rgba(46, 36, 24, 0.86)';
  ctx.lineWidth = proj.mode === 'world' ? 1.25 : proj.mode === 'china' ? 1.75 : 2.1;
  WMP_traceAllLand(ctx, proj, true);
  ctx.stroke();

  // Subtle antique cartouche title stamp tucked into open ocean margin (pure vector typography!)
  ctx.save();
  if (proj.mode === 'world') {
    const cx = proj.width * 0.635;
    const cy = proj.height * 0.77;
    ctx.strokeStyle = 'rgba(92, 68, 38, 0.34)';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 86, cy - 26, 172, 52);
    ctx.strokeStyle = 'rgba(92, 68, 38, 0.22)';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(cx - 82, cy - 22, 164, 44);
    ctx.fillStyle = 'rgba(66, 48, 28, 0.52)';
    ctx.font = '700 18px "Noto Serif SC", "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('坤 舆 万 国 全 图', cx, cy - 3);
    ctx.font = '500 10.5px "Noto Serif SC", "Songti SC", serif';
    ctx.fillStyle = 'rgba(92, 68, 38, 0.48)';
    ctx.fillText('崇祯御览 · 四海同风', cx, cy + 14);
  } else if (proj.mode === 'china') {
    const cx = proj.width * 0.875;
    const cy = proj.height * 0.755;
    ctx.strokeStyle = 'rgba(92, 68, 38, 0.32)';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 72, cy - 22, 144, 44);
    ctx.strokeRect(cx - 68, cy - 18, 136, 36);
    ctx.fillStyle = 'rgba(66, 48, 28, 0.52)';
    ctx.font = '700 15px "Noto Serif SC", "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('大 明 山 河 舆 图', cx, cy - 1);
  } else if (proj.mode === 'frontier') {
    const cx = proj.width * 0.82;
    const cy = proj.height * 0.85;
    ctx.strokeStyle = 'rgba(92, 68, 38, 0.32)';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 68, cy - 21, 136, 42);
    ctx.strokeRect(cx - 64, cy - 17, 128, 34);
    ctx.fillStyle = 'rgba(66, 48, 28, 0.50)';
    ctx.font = '700 14.5px "Noto Serif SC", "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('九 边 关 防 舆 图', cx, cy);
  }
  ctx.restore();

  // Delicate outer parchment hairline halo frame + vintage copperplate latitude/longitude degree ticks!
  ctx.strokeStyle = 'rgba(72, 54, 32, 0.58)';
  ctx.lineWidth = 2.0;
  ctx.strokeRect(4, 4, proj.width - 8, proj.height - 8);
  ctx.strokeStyle = 'rgba(104, 80, 48, 0.36)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(10, 10, proj.width - 20, proj.height - 20);
  // Subtle engraved alternating tick bars along top/bottom/left/right margins
  ctx.fillStyle = 'rgba(84, 62, 36, 0.28)';
  const tickCountX = 24;
  const tickStepX = (proj.width - 20) / tickCountX;
  for (let i = 0; i < tickCountX; i += 2) {
    ctx.fillRect(10 + i * tickStepX, 4.5, tickStepX, 5);
    ctx.fillRect(10 + i * tickStepX, proj.height - 9.5, tickStepX, 5);
  }
  const tickCountY = 14;
  const tickStepY = (proj.height - 20) / tickCountY;
  for (let i = 0; i < tickCountY; i += 2) {
    ctx.fillRect(4.5, 10 + i * tickStepY, 5, tickStepY);
    ctx.fillRect(proj.width - 9.5, 10 + i * tickStepY, 5, tickStepY);
  }
  ctx.restore();
}

// Cache synthesized map canvases in-memory per (mode, width, height) for instantaneous 60fps switching!
const WMP_CACHE = new Map();

export function WMP_getProceduralMapCanvas(mode = 'world', width = 1920, height = 1080) {
  const safeMode = mode === 'china' || mode === 'frontier' ? mode : 'world';
  const key = `${safeMode}:${width}x${height}`;
  if (WMP_CACHE.has(key)) return WMP_CACHE.get(key);

  const proj = WMP_createProjection(safeMode, width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Procedural parchment + ridged-FBM ink-wash terrain + NW hillshade pixel shader (high resolution!)
  const pixelCanvas = WMP_buildBasePixelCanvas(proj, safeMode === 'world' ? 1.5 : 1.25);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(pixelCanvas, 0, 0, width, height);

  // 2. Vintage graticule grid + compass roses & rhumb rays
  WMP_drawGraticule(ctx, proj);

  // 3. Concentric engraved shoreline ripples & open-ocean woodblock wave linework
  WMP_drawOceanWaves(ctx, proj);

  // 4. Seamless Antarctic polar ice shelf (world mode)
  WMP_fillAntarcticaBand(ctx, proj);

  // 5. Hand-drawn shaded relief mountain ridges & snow-capped peaks
  WMP_drawMountainRanges(ctx, proj);

  // 6. Tapering river networks & interior Chinese lakes
  WMP_drawHydrography(ctx, proj);

  // 7. Ming Great Wall, Grand Canal gold vein & frontier calligraphic battle arrows
  WMP_drawImperialInfrastructure(ctx, proj);

  // 8. Crisp hand-drawn ink coastlines & faint borders
  WMP_drawCoastlinesAndBorders(ctx, proj);

  // 9. Stylized vintage curling cloud borders around corners & polar edges
  WMP_drawCloudBorders(ctx, proj);

  const entry = { canvas, proj, width, height, mode: safeMode };
  WMP_CACHE.set(key, entry);
  return entry;
}

/**
 * Renders a crisp real-time zoomed/panned frame from the cached procedural atlas canvas
 * PLUS sharp vector coastline/river micro-lines scaled cleanly at high zoom (>= 1.5x)
 * so close-up inspection runs locked at 60fps with ZERO blurry pixelation!
 */
export function WMP_drawSharpFrame(targetCanvas, mode, viewZoom = 1, panX = 0, panY = 0) {
  if (!targetCanvas) return null;
  const rect = targetCanvas.getBoundingClientRect?.() || { width: 1280, height: 720 };
  const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
  const w = Math.max(320, Math.round(rect.width * dpr));
  const h = Math.max(180, Math.round(rect.height * dpr));
  if (targetCanvas.width !== w || targetCanvas.height !== h) {
    targetCanvas.width = w;
    targetCanvas.height = h;
  }

  const baseW = mode === 'world' ? 1920 : 1600;
  const baseH = mode === 'world' ? 1080 : 900;
  const atlas = WMP_getProceduralMapCanvas(mode, baseW, baseH);

  const ctx = targetCanvas.getContext('2d');
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#C9B182';
  ctx.fillRect(0, 0, w, h);

  // Transform matching `translate(panX, panY) scale(zoom)` around center of viewport
  const scaleFit = Math.max(w / baseW, h / baseH);
  const effScale = scaleFit * viewZoom;
  const drawW = baseW * effScale;
  const drawH = baseH * effScale;
  const ox = (w - drawW) * 0.5 + panX * dpr;
  const oy = (h - drawH) * 0.5 + panY * dpr;

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(atlas.canvas, ox, oy, drawW, drawH);

  // High-zoom crisp vector coastline over-ink pass (ensures razor-sharp edges up to 4.5x!)
  if (viewZoom > 1.35) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(effScale, effScale);
    ctx.strokeStyle = 'rgba(42, 32, 20, 0.58)';
    ctx.lineWidth = Math.max(0.32, 0.9 / Math.pow(viewZoom, 0.72));
    ctx.lineJoin = 'round';
    WMP_traceAllLand(ctx, atlas.proj, true);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return atlas.proj;
}
