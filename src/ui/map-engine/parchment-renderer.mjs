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

import { WMP_frontierRelief, WMP_zhoushanIslands } from './frontier-relief.mjs';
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

export function WMP_isCompactDevice() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.innerWidth > 0 && window.innerWidth <= 960) return true;
    if (window.matchMedia?.('(hover: none) and (pointer: coarse)')?.matches) return true;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && Number(nav.deviceMemory) > 0 && Number(nav.deviceMemory) <= 4) return true;
  } catch {
    // Safe fallback
  }
  return false;
}

export function WMP_getRecommendedAtlasSize(mode = 'world') {
  const compact = WMP_isCompactDevice();
  if (mode === 'world') {
    return compact ? { width: 1280, height: 720 } : { width: 1920, height: 1080 };
  }
  return compact ? { width: 1152, height: 648 } : { width: 1600, height: 900 };
}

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
// [west, east, south, north]. Leave room for the command desk and the order bar.
const FRONTIER_EXTENTS = {
  frontier: [88, 125, 33, 44],
  song_1140: [107, 122.6, 29.3, 35.9],
  ming_1582: [106.5, 127.2, 36.2, 44.1],
  ming_1542_jiajing: [105, 128, 16, 48],
};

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

  if (Object.hasOwn(FRONTIER_EXTENTS, mode)) {
    const [lonMin, lonMax, latMin, latMax] = FRONTIER_EXTENTS[mode];
    return {
      mode: 'frontier', reign: mode,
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

const WMP_SMOOTH_LAND_CACHE = new Map();
const WMP_VISIBLE_LAND_CACHE = new Map();

function WMP_getPreparedLandEntries(proj) {
  const smoothPasses = proj.mode === 'frontier' ? 2 : proj.mode === 'china' ? 1 : 0;
  let smoothedAll = WMP_SMOOTH_LAND_CACHE.get(smoothPasses);
  if (!smoothedAll) {
    smoothedAll = WMG_LAND_POLYGONS.map(entry => {
      const outerRaw = Array.isArray(entry) ? entry : entry.o;
      const holes = Array.isArray(entry) ? null : entry.h;
      let minLon = Infinity;
      let maxLon = -Infinity;
      let minLat = Infinity;
      let maxLat = -Infinity;
      for (let j = 0; j < outerRaw.length; j += 2) {
        const lon = outerRaw[j] / WMG_QUANT;
        const lat = outerRaw[j + 1] / WMG_QUANT;
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      const outer = smoothPasses > 0 ? WMP_chaikinSmooth(outerRaw, smoothPasses) : outerRaw;
      return { outerRaw, outer, holes, minLon, maxLon, minLat, maxLat };
    });
    WMP_SMOOTH_LAND_CACHE.set(smoothPasses, smoothedAll);
  }
  if (proj.mode === 'world') return smoothedAll;

  const visKey = `${proj.mode}:${proj.reign || ''}:${smoothPasses}`;
  let visible = WMP_VISIBLE_LAND_CACHE.get(visKey);
  if (!visible) {
    const padLon = proj.mode === 'china' ? 18 : 8;
    const padLat = proj.mode === 'china' ? 12 : 6;
    visible = smoothedAll.filter(
      item =>
        item.maxLon >= proj.lonMin - padLon &&
        item.minLon <= proj.lonMax + padLon &&
        item.maxLat >= proj.latMin - padLat &&
        item.minLat <= proj.latMax + padLat
    );
    WMP_VISIBLE_LAND_CACHE.set(visKey, visible);
  }
  return visible;
}

function WMP_traceAllLand(ctx, proj, skipSeam = false) {
  ctx.beginPath();
  const entries = WMP_getPreparedLandEntries(proj);
  for (let i = 0; i < entries.length; i++) {
    const { outer, holes } = entries[i];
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

// === Elevation & Biome Math (Pure Procedural Shader with Fast Bounding-Box Culling!) ===
let WMP_ARID_BOXES = null;
let WMP_SNOW_BOXES = null;
let WMP_MOUNTAIN_BOXES = null;

function WMP_ensureGeoBoxes() {
  if (!WMP_ARID_BOXES) {
    // d2 < 2.2 => |dl| < 1.484, |dt| < 1.484
    WMP_ARID_BOXES = WMG_BIOME_ARID.map(b => ({
      ...b,
      invRx: 1 / b.rx,
      invRy: 1 / b.ry,
      maxDx: b.rx * 1.49,
      maxDy: b.ry * 1.49,
    }));
  }
  if (!WMP_SNOW_BOXES) {
    // d2 < 2.0 => |dl| < 1.415, |dt| < 1.415
    WMP_SNOW_BOXES = WMG_BIOME_SNOW.map(b => ({
      ...b,
      invRx: 1 / b.rx,
      invRy: 1 / b.ry,
      maxDx: b.rx * 1.42,
      maxDy: b.ry * 1.42,
    }));
  }
  if (!WMP_MOUNTAIN_BOXES) {
    // dist2 < 18 => max radius sqrt(18) ≈ 4.243 deg
    const pad = 4.26;
    WMP_MOUNTAIN_BOXES = WMG_MOUNTAINS.map(m => {
      const pts = m.pts;
      let minLon = Infinity;
      let maxLon = -Infinity;
      let minLat = Infinity;
      let maxLat = -Infinity;
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i];
        const y = pts[i + 1];
        if (x < minLon) minLon = x;
        if (x > maxLon) maxLon = x;
        if (y < minLat) minLat = y;
        if (y > maxLat) maxLat = y;
      }
      return {
        pts,
        height: m.height,
        snow: m.snow,
        invFalloff: 1 / (3.2 + m.height * 3.8),
        minLon: minLon - pad,
        maxLon: maxLon + pad,
        minLat: minLat - pad,
        maxLat: maxLat + pad,
      };
    });
  }
}

function WMP_evalAridWeight(lon, lat) {
  let w = 0;
  const boxes = WMP_ARID_BOXES;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const adx = lon - b.lon;
    if (adx >= b.maxDx || adx <= -b.maxDx) continue;
    const ady = lat - b.lat;
    if (ady >= b.maxDy || ady <= -b.maxDy) continue;
    const dl = adx * b.invRx;
    const dt = ady * b.invRy;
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
  const boxes = WMP_SNOW_BOXES;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const adx = lon - b.lon;
    if (adx >= b.maxDx || adx <= -b.maxDx) continue;
    const ady = lat - b.lat;
    if (ady >= b.maxDy || ady <= -b.maxDy) continue;
    const dl = adx * b.invRx;
    const dt = ady * b.invRy;
    const d2 = dl * dl + dt * dt;
    if (d2 < 2.0) {
      const k = Math.exp(-d2 * 1.35) * b.strength;
      if (k > w) w = k;
    }
  }
  return WMP_clamp(w, 0, 1);
}

function WMP_evalMountainElevation(lon, lat, chains) {
  let e = 0;
  for (let c = 0; c < chains.length; c++) {
    const m = chains[c];
    if (lon < m.minLon || lon > m.maxLon || lat < m.minLat || lat > m.maxLat) continue;
    if (m.height <= e) continue;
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
      const dLon = lon - px;
      if (dLon >= 4.25 || dLon <= -4.25) continue;
      const dLat = lat - py;
      if (dLat >= 4.25 || dLat <= -4.25) continue;
      const dist2 = dLon * dLon + dLat * dLat;
      if (dist2 < 18) {
        const contrib = Math.exp(-dist2 * m.invFalloff) * m.height;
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
function WMP_sampleReliefField(lon, lat, mode, mountain) {
  const freq = mode === 'frontier' ? 0.56 : mode === 'china' ? 0.27 : 0.135;
  // Domain warp for organic geological folds & flowing Song-Ming ink-wash curves!
  const wx = WMP_fbm(lon * freq * 0.58 + 3.1, lat * freq * 0.58 + 7.4, 2, 1301) - 0.5;
  const wy = WMP_fbm(lon * freq * 0.58 + 9.2, lat * freq * 0.58 + 2.7, 2, 1907) - 0.5;
  const ridge = WMP_ridgedFbm(lon * freq + wx * 1.65, lat * freq + wy * 1.65, 4, 4219);
  const fine = WMP_ridgedFbm(lon * freq * 2.6 + wy * 0.65, lat * freq * 2.6 + wx * 0.65, 2, 7109);

  let chain = mountain;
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
  // Release temporary mask backing store immediately after reading pixels
  maskCanvas.width = 0;
  maskCanvas.height = 0;

  // Precompute soft distance-from-coast watercolor wet-edge buffer inside land
  const isChina = proj.mode === 'china';
  const isFrontier = proj.mode === 'frontier';
  const isWorld = proj.mode === 'world';

  WMP_ensureGeoBoxes();

  // Build elevation + raw ridged-crest grids first so NW hillshade, cunfa brush grain & crystalline snow veins are razor-sharp!
  // Cull distant ranges once via precomputed bounding boxes, and share each sample between relief and snow tint.
  const chains = isWorld
    ? WMP_MOUNTAIN_BOXES
    : WMP_MOUNTAIN_BOXES.filter(
        m =>
          m.maxLon >= proj.lonMin - 1 &&
          m.minLon <= proj.lonMax + 1 &&
          m.maxLat >= proj.latMin - 1 &&
          m.minLat <= proj.latMax + 1
      );
  const mountainGrid = new Float32Array(cw * ch);
  const elevGrid = new Float32Array(cw * ch);
  const ridgeGrid = new Float32Array(cw * ch);
  const lonGrid = new Float32Array(cw * ch);
  const latGrid = new Float32Array(cw * ch);
  const freq = isFrontier ? 0.56 : isChina ? 0.27 : 0.135;
  for (let y = 0; y < ch; y++) {
    const sy = (y + 0.5) * (proj.height / ch);
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      if (maskData[i * 4 + 3] <= 30) continue;
      const sx = (x + 0.5) * (proj.width / cw);
      const [lon, lat] = proj.unproject(sx, sy);
      lonGrid[i] = lon;
      latGrid[i] = lat;
      mountainGrid[i] = WMP_evalMountainElevation(lon, lat, chains);
      elevGrid[i] = WMP_sampleReliefField(lon, lat, proj.mode, mountainGrid[i]);
      // High-frequency crisp fractal crest spine used for crystalline snow-veins & ink ridge accents
      ridgeGrid[i] = WMP_ridgedFbm(lon * freq * 1.45 + 1.9, lat * freq * 1.45 - 2.3, 3, 6199);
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

      // Rich antique Xuan / cotton parchment paper grain + warm tea-stain glow + laid-paper lines + folio crease
      const broad = WMP_fbm(nx * 4.4, ny * 3.4, 3, 1627);
      const teaWash = WMP_fbm(nx * 2.1 + 4.3, ny * 1.9 + 2.1, 2, 2381);
      const mid = WMP_fbm(nx * 19.0, ny * 13.0, 3, 3089);
      const fiber = WMP_valueNoise(nx * 115, ny * 14, 709) - 0.5;
      const tooth = WMP_hash2(x, y, 911);
      const chainLine = (x % 58 === 0) ? 0.018 : 0;

      const dxEdge = Math.abs(nx - 0.5) * 2;
      const dyEdge = Math.abs(ny - 0.5) * 2;
      const vig = WMP_clamp((dxEdge * dxEdge * 0.44 + dyEdge * dyEdge * 0.54) * 0.88, 0, 1);
      const foldDist = Math.abs(nx - 0.5);
      const foldShade = isWorld && foldDist < 0.015 ? Math.sin((foldDist / 0.015) * Math.PI * 0.5) : 1;
      const creaseMul = isWorld ? 0.93 + foldShade * 0.07 : 1;

      // UNIFIED Luminous Royal Atlas Aged Honey-Parchment Ocean Base across ALL 3 maps!
      let r = 225 + (broad - 0.5) * 22 + (teaWash - 0.5) * 14 + (mid - 0.5) * 13 + fiber * 7 + (tooth - 0.5) * 5.5 - vig * 34 + (laidLine - 0.5) * 2.3;
      let g = 208 + (broad - 0.5) * 20 + (teaWash - 0.5) * 12 + (mid - 0.5) * 12 + fiber * 6 + (tooth - 0.5) * 4.8 - vig * 36 + (laidLine - 0.5) * 2.0;
      let b = 169 + (broad - 0.5) * 18 + (teaWash - 0.5) * 9 + (mid - 0.5) * 10 + fiber * 5 + (tooth - 0.5) * 4.5 - vig * 36 + (laidLine - 0.5) * 1.7;

      if (isChina) {
        // Subtle sunlit Song-Ming silk-ivory warmth
        r += 4;
        g += 6;
        b += 10;
      }

      if (landAlpha > 30) {
        const lon = lonGrid[i];
        const lat = latGrid[i];
        const elev = elevGrid[i];
        const ridgeSpine = ridgeGrid[i];

        // Painterly NW directional illumination + slope extraction (sunlit warm ochre NW, luminous mineral-sepia SE!)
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
        const slope = Math.min(1, Math.hypot(dx, dy) * (isWorld ? 5.8 : isChina ? 7.0 : 6.6));
        const nwLight = WMP_clamp((-dx - dy) * (isWorld ? 5.2 : isChina ? 5.8 : 5.6), -0.44, 0.48);

        const noiseVar = (mid - 0.5) * 0.24;
        const mtnElev = mountainGrid[i];
        const arid = WMP_clamp(WMP_evalAridWeight(lon, lat) + noiseVar * 0.55, 0, 1);

        // Crystalline ridge-vein snow mask: snow clings sharply to fractal crests & NW faces (ZERO muddy grey blob!)
        const peakSnow = WMP_smoothstep(WMP_clamp((mtnElev - 0.44) / 0.38, 0, 1)) * WMP_smoothstep(WMP_clamp((elev - 0.32) / 0.42, 0, 1));
        const plateauSnow = WMP_evalSnowWeight(lon, lat) * WMP_clamp(0.28 + elev * 0.62 + (mid - 0.5) * 0.35, 0, 1);
        const snowField = WMP_clamp(Math.max(peakSnow, plateauSnow), 0, 1);
        const snowVein = Math.pow(WMP_clamp(ridgeSpine * 1.18 + Math.max(0, nwLight) * 0.42, 0, 1), 1.55);
        const snow = WMP_clamp(snowField * (0.28 + snowVein * 0.92), 0, 1);
        const tundra = WMP_clamp((Math.abs(lat) - 56) / 14, 0, 1);

        // Two-ring coastal watercolor wet-edge pigment pooling
        const coastInner =
          (x > 1 && maskData[(y * cw + (x - 1)) * 4 + 3] < 30) ||
          (x < cw - 2 && maskData[(y * cw + (x + 1)) * 4 + 3] < 30) ||
          (y > 1 && maskData[((y - 1) * cw + x) * 4 + 3] < 30) ||
          (y < ch - 2 && maskData[((y + 1) * cw + x) * 4 + 3] < 30);
        const coastMid = !coastInner && (
          (x > 3 && maskData[(y * cw + (x - 3)) * 4 + 3] < 30) ||
          (x < cw - 4 && maskData[(y * cw + (x + 3)) * 4 + 3] < 30) ||
          (y > 3 && maskData[((y - 3) * cw + x) * 4 + 3] < 30) ||
          (y < ch - 4 && maskData[((y + 3) * cw + x) * 4 + 3] < 30)
        );

        // UNIFIED Kunyu × Song-Ming 青绿山水 (Luminous Malachite-Celadon + Warm Raw-Umber Ochre!)
        let lr = 146;
        let lg = 171;
        let lb = 136;

        if (isChina) {
          // Lush Song-Ming mineral celadon south of the Huai/Yangtze, warm loess ochre in the northwest
          const lush = WMP_clamp((36 - lat) / 22, 0, 1) * WMP_clamp((lon - 96) / 18, 0, 1);
          lr = WMP_lerp(lr, 102, lush * 0.54);
          lg = WMP_lerp(lg, 152, lush * 0.54);
          lb = WMP_lerp(lb, 134, lush * 0.54);
          const nwArid = WMP_clamp(Math.max(arid, WMP_smoothstep(WMP_clamp((lat - 31) / 12, 0, 1)) * WMP_smoothstep(WMP_clamp((116 - lon) / 22, 0, 1))), 0, 1);
          lr = WMP_lerp(lr, 212, nwArid * 0.86);
          lg = WMP_lerp(lg, 186, nwArid * 0.86);
          lb = WMP_lerp(lb, 138, nwArid * 0.86);
        } else if (isFrontier) {
          // Harmonized frontier lowlands: verdant Hebei-Liaodong celadon warming into northern loess ochre
          const loessMix = WMP_smoothstep(WMP_clamp((lat - 36.2) / 6.0, 0, 1)) * 0.64 + (1 - WMP_smoothstep(WMP_clamp((lon - 115) / 8.0, 0, 1))) * 0.24;
          lr = WMP_lerp(138, 208, WMP_clamp(loessMix, 0, 0.82));
          lg = WMP_lerp(166, 184, WMP_clamp(loessMix, 0, 0.82));
          lb = WMP_lerp(134, 136, WMP_clamp(loessMix, 0, 0.82));
        } else {
          // World: luminous sage-celadon lowlands -> warm sunlit Sahara/Gobi ochre -> pale mossy tundra
          lr = WMP_lerp(lr, 214, arid * 0.90);
          lg = WMP_lerp(lg, 184, arid * 0.90);
          lb = WMP_lerp(lb, 128, arid * 0.90);
          lr = WMP_lerp(lr, 188, tundra * 0.58);
          lg = WMP_lerp(lg, 184, tundra * 0.58);
          lb = WMP_lerp(lb, 160, tundra * 0.58);
        }

        // Song-Ming `石青 / 赭石` Painterly Mountain Wash (warm sepia-pine shadows + sunlit golden-ochre flanks!)
        const ridgeMix = WMP_clamp((elev - 0.24) * 0.95 + slope * 0.44, 0, 0.72);
        const sunFace = WMP_clamp(nwLight * 1.4, 0, 1);
        const mR = isChina ? WMP_lerp(66, 152, sunFace * 0.52) : WMP_lerp(106, 178, sunFace * 0.55);
        const mG = isChina ? WMP_lerp(94, 146, sunFace * 0.46) : WMP_lerp(96, 152, sunFace * 0.50);
        const mB = isChina ? WMP_lerp(86, 108, sunFace * 0.36) : WMP_lerp(72, 106, sunFace * 0.42);
        lr = WMP_lerp(lr, mR, ridgeMix * 0.64);
        lg = WMP_lerp(lg, mG, ridgeMix * 0.64);
        lb = WMP_lerp(lb, mB, ridgeMix * 0.64);

        // Anisotropic Song-Ming `皴法` (cunfa dry-brush slope grain) on mountain ridges — authentic hand-inked texture!
        if (slope > 0.14) {
          const cunfaA = WMP_valueNoise(x * 0.34 + y * 0.16, y * 0.28 - x * 0.14, 5519);
          const cunfaB = WMP_valueNoise(x * 0.68 - y * 0.24, y * 0.56 + x * 0.22, 8191);
          const brushStroke = ((cunfaA * 0.62 + cunfaB * 0.38) - 0.5) * slope * 28;
          lr += brushStroke * 0.85;
          lg += brushStroke * 0.82;
          lb += brushStroke * 0.72;
        }

        // Delicate `点苔` (dian-tai mineral pine/moss stipple) on verdant foothills!
        if (elev > 0.18 && elev < 0.56 && arid < 0.36 && snow < 0.24) {
          const mossDot = WMP_valueNoise(x * 0.72, y * 0.72, 3917);
          if (mossDot > 0.73) {
            const dm = WMP_clamp((mossDot - 0.73) * 3.4, 0, 0.38) * (1 - arid * 2.2);
            lr = WMP_lerp(lr, 62, dm);
            lg = WMP_lerp(lg, 104, dm);
            lb = WMP_lerp(lb, 78, dm);
          }
        }

        // Crisp Warm Parchment-Ivory Snow-Capped Ridge Veins (Himalayas, Tibetan ridges, Rockies, Andes!)
        if (snow > 0.16) {
          const sm = WMP_smoothstep(WMP_clamp((snow - 0.16) / 0.68, 0, 1)) * 0.84;
          const ridgeBright = WMP_clamp(0.90 + nwLight * 0.24, 0.76, 1.04);
          lr = WMP_lerp(lr, 244 * ridgeBright, sm);
          lg = WMP_lerp(lg, 237 * ridgeBright, sm);
          lb = WMP_lerp(lb, 220 * ridgeBright, sm);
        }

        // Warm directional sunlight (golden-amber NW highlights, cool mineral-sepia SE troughs)
        const paperMod = (broad - 0.5) * 15 + (mid - 0.5) * 11 + fiber * 5.5 + (tooth - 0.5) * 5.5 - vig * 22;
        lr += paperMod + nwLight * 52 - slope * 14;
        lg += paperMod * 0.96 + nwLight * 44 - slope * 13;
        lb += paperMod * 0.88 + nwLight * 30 - slope * 11;

        if (coastInner) {
          // Deep watercolor wet-edge pigment ring right inside shoreline
          lr *= 0.84;
          lg *= 0.87;
          lb *= 0.84;
        } else if (coastMid) {
          // Subtle warm mineral transition just inland
          lr *= 0.95;
          lg *= 0.97;
          lb *= 0.95;
        }

        const blend = landAlpha / 255;
        r = WMP_lerp(r, lr, blend);
        g = WMP_lerp(g, lg, blend);
        b = WMP_lerp(b, lb, blend);
      } else if (isFrontier) {
        // Unified antique shoal celadon wash on Bohai Sea (blends seamlessly with world & china!)
        const seaDepth = WMP_fbm(nx * 7.5, ny * 7.5, 3, 2131);
        r = WMP_lerp(r, 70, 0.60 + seaDepth * 0.19);
        g = WMP_lerp(g, 134, 0.52 + seaDepth * 0.18);
        b = WMP_lerp(b, 147, 0.54 + seaDepth * 0.20);
      }

      if (tooth > 0.9968 && vig > 0.22) {
        r -= 22;
        g -= 26;
        b -= 28;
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

  // Ultra-faint antique graticule meridians (never compete with coastlines or routes!)
  ctx.strokeStyle = 'rgba(94, 72, 42, 0.10)';
  ctx.lineWidth = isWorld ? 0.65 : 0.55;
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
    ctx.strokeStyle = isSpecial ? 'rgba(130, 86, 40, 0.14)' : 'rgba(94, 72, 42, 0.09)';
    ctx.lineWidth = lat === 0 ? 0.85 : isSpecial ? 0.68 : 0.55;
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

  // Vintage Ornate 16-Point Compass Roses & Radiating Rhumb Rays (world + delicate marine touch on china & frontier!)
  const roses = isWorld
    ? [
        { lon: 170, lat: -10, r: 32, rayLen: 720, showNorth: true },
        { lon: 78, lat: -24, r: 24, rayLen: 500, showNorth: false },
      ]
    : proj.mode === 'china'
      ? [{ lon: 132.5, lat: 24.5, r: 24, rayLen: 380, showNorth: true }]
      : [];

  for (const rose of roses) {
    const [cx, cy] = proj.project(rose.lon, rose.lat);
    ctx.save();
    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI) / 8;
      ctx.strokeStyle = k % 4 === 0 ? 'rgba(92, 68, 36, 0.09)' : 'rgba(92, 68, 36, 0.04)';
      ctx.lineWidth = k % 4 === 0 ? 0.60 : 0.35;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * rose.rayLen, cy + Math.sin(ang) * rose.rayLen);
      ctx.stroke();
    }
    // Graduated double azimuth bezel rings
    ctx.strokeStyle = 'rgba(98, 70, 36, 0.46)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(cx, cy, rose.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(138, 102, 48, 0.36)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, rose.r * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, rose.r * 0.52, 0, Math.PI * 2);
    ctx.stroke();
    // 32 delicate azimuth ticks between outer rings
    ctx.strokeStyle = 'rgba(96, 70, 36, 0.34)';
    ctx.lineWidth = 0.6;
    for (let t = 0; t < 32; t++) {
      const ang = (t * Math.PI) / 16;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rose.r * 0.84, cy + Math.sin(ang) * rose.r * 0.84);
      ctx.lineTo(cx + Math.cos(ang) * rose.r, cy + Math.sin(ang) * rose.r);
      ctx.stroke();
    }
    // 16-point faceted antique star petals (half dark sepia, half warm antique gold!)
    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI) / 8 - Math.PI / 2;
      const isCard = k % 4 === 0;
      const isInter = k % 2 === 0 && !isCard;
      const tipR = isCard ? rose.r * 1.32 : isInter ? rose.r * 0.96 : rose.r * 0.68;
      const sideR = isCard ? rose.r * 0.24 : rose.r * 0.16;
      // Right sunlit half-facet
      ctx.fillStyle = k === 0 ? 'rgba(164, 38, 28, 0.72)' : isCard ? 'rgba(66, 48, 28, 0.56)' : 'rgba(168, 128, 62, 0.46)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * tipR, cy + Math.sin(ang) * tipR);
      ctx.lineTo(cx + Math.cos(ang + 0.34) * sideR, cy + Math.sin(ang + 0.34) * sideR);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
      // Left shaded half-facet
      ctx.fillStyle = k === 0 ? 'rgba(122, 24, 18, 0.54)' : isCard ? 'rgba(184, 146, 82, 0.42)' : 'rgba(74, 56, 34, 0.28)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * tipR, cy + Math.sin(ang) * tipR);
      ctx.lineTo(cx + Math.cos(ang - 0.34) * sideR, cy + Math.sin(ang - 0.34) * sideR);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
    }
    // Center gilded jewel rivet
    ctx.fillStyle = '#EFE2C0';
    ctx.beginPath();
    ctx.arc(cx, cy, rose.r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 70, 36, 0.68)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    if (rose.showNorth) {
      ctx.fillStyle = 'rgba(148, 34, 24, 0.68)';
      ctx.font = '700 13px "Microsoft YaHei", "Noto Sans SC", "KaiTi", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('北', cx, cy - rose.r * 1.42);
    }
    ctx.restore();
  }
  ctx.restore();
}

// === Layer 4: Luminous Turquoise-Shoal Coastal Ripples & Ming Braided `祥水纹` Ocean Waves ===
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

  // 4A. Luminous multi-step coastal celadon shoal tint + 3 crisp copperplate concentric shore ripples!
  {
    const ripples = [
      { width: 42, color: 'rgba(110, 144, 134, 0.13)' },
      { width: 26, color: 'rgba(104, 138, 128, 0.15)' },
      { width: 17, color: 'rgba(84, 64, 38, 0.24)' },
      { width: 14, color: 'rgba(226, 209, 174, 0.86)' },
      { width: 9.2, color: 'rgba(82, 62, 36, 0.30)' },
      { width: 6.8, color: 'rgba(226, 209, 172, 0.88)' },
      { width: 3.8, color: 'rgba(74, 54, 32, 0.36)' },
      { width: 1.9, color: 'rgba(232, 218, 184, 0.90)' },
    ];
    for (const rp of ripples) {
      wctx.strokeStyle = rp.color;
      wctx.lineWidth = rp.width;
      wctx.lineJoin = 'round';
      WMP_traceAllLand(wctx, proj, true);
      wctx.stroke();
    }
  }

  // 4B. Classical Ming Woodblock `祥水纹` (flowing scalloped wave swells with delicate ivory foam glint!)
  const wCount = proj.mode === 'world' ? 300 : proj.mode === 'china' ? 115 : 88;
  wctx.lineCap = 'round';
  for (let i = 0; i < wCount; i++) {
    const rx = WMP_hash2(i, 11, 2027);
    const ry = WMP_hash2(i, 29, 2027);
    const px = rx * proj.width;
    const py = (0.05 + ry * 0.90) * proj.height;
    const segs = 3 + (i % 3);
    const waveLen = (proj.mode === 'world' ? 22 : proj.mode === 'china' ? 28 : 26) + (i % 5) * 7;
    const amp = (proj.mode === 'world' ? 3.2 : 3.9) + (i % 4) * 1.1;
    const rows = 3 + (i % 2);

    for (let row = 0; row < rows; row++) {
      const stagger = (row % 2) * (waveLen * 0.42);
      const yOff = row * 4.4;
      const rowSegs = Math.max(2, segs - (row === rows - 1 ? 1 : 0));
      const cy = py + yOff;
      // Subtle ivory sunlit crest highlight right above primary sepia ripple
      if (row === 0) {
        wctx.strokeStyle = 'rgba(248, 240, 218, 0.38)';
        wctx.lineWidth = 1.05;
        wctx.beginPath();
        let hx = px + stagger;
        wctx.moveTo(hx, cy - 1.1);
        for (let s = 0; s < rowSegs; s++) {
          wctx.bezierCurveTo(hx + waveLen * 0.28, cy - amp - 1.1, hx + waveLen * 0.72, cy - amp - 1.1, hx + waveLen, cy - 1.1);
          hx += waveLen;
        }
        wctx.stroke();
      }
      // Fine sepia-copperplate engraved crest curve
      wctx.strokeStyle = `rgba(80, 60, 34, ${0.30 - row * 0.058})`;
      wctx.lineWidth = row === 0 ? 1.12 : 0.72;
      wctx.beginPath();
      let cx = px + stagger;
      wctx.moveTo(cx, cy);
      for (let s = 0; s < rowSegs; s++) {
        wctx.bezierCurveTo(cx + waveLen * 0.28, cy - amp, cx + waveLen * 0.72, cy - amp, cx + waveLen, cy);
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
  // Release temporary full-resolution offscreen canvas backing stores immediately (frees ~15MB on mobile!)
  maskCanvas.width = 0;
  maskCanvas.height = 0;
  waveCanvas.width = 0;
  waveCanvas.height = 0;
  ctx.restore();
}

// === Layer 5: Ultra-Delicate Copperplate Shadow-Side Ridge Hachures (ZERO floating white eyebrow arcs!) ===
// All 3D sculpted mass, Song-Ming `cunfa` brush texture, and crystalline snow-veins are synthesized directly
// inside the pixel shader above. Here we add ONLY whisper-fine dry-brush valley strokes on non-snow ridges.
function WMP_drawMountainRanges(ctx, proj) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < WMG_MOUNTAINS.length; i++) {
    const chain = WMG_MOUNTAINS[i];
    if (chain.snow) continue; // Snow peaks are already razor-sculpted in the pixel shader!
    const pts = chain.pts;
    for (let j = 0; j < pts.length - 2; j += 2) {
      const lon1 = pts[j];
      const lat1 = pts[j + 1];
      const lon2 = pts[j + 2];
      const lat2 = pts[j + 3];
      if (!proj.isVisible(lon1, lat1) && !proj.isVisible(lon2, lat2)) continue;
      const dist = Math.hypot(lon2 - lon1, lat2 - lat1);
      const count = Math.max(2, Math.round(dist * (proj.mode === 'world' ? 0.45 : 0.7)));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        const jx = (WMP_hash2(i * 31 + j, k, 613) - 0.5) * 0.9;
        const jy = (WMP_hash2(i * 19 + j, k + 7, 733) - 0.5) * 0.75;
        const lon = WMP_lerp(lon1, lon2, t) + jx;
        const lat = WMP_lerp(lat1, lat2, t) + jy;
        if (!proj.isVisible(lon, lat)) continue;
        const [x, y] = proj.project(lon, lat);
        const hSeed = WMP_hash2(i + 5, j * 13 + k, 887);
        const span = (proj.mode === 'world' ? 4.5 : 7.0) * (0.65 + hSeed * 0.55);
        ctx.strokeStyle = 'rgba(62, 48, 30, 0.16)';
        ctx.lineWidth = 0.62;
        ctx.beginPath();
        ctx.moveTo(x - span * 0.7, y + span * 0.25);
        ctx.quadraticCurveTo(x, y - span * 0.22, x + span * 0.85, y + span * 0.18);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// === Layer 6: Progressive Source-to-Estuary Tapering Rivers + Organic Tributaries + Gilt Banks! ===
function WMP_buildRiverSplinePoints(flat, proj, seedSalt = 0) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) {
    pts.push(proj.project(flat[i], flat[i + 1]));
  }
  if (pts.length < 2) return pts;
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
      const wob = (WMP_hash2(i * 13 + seedSalt, Math.round(mx), 317) - 0.5) * Math.min(11, len * 0.16);
      smooth.push([mx - (dy / len) * wob, my + (dx / len) * wob]);
    }
    smooth.push(b);
  }
  return smooth;
}

function WMP_drawSmoothRiver(ctx, flat, proj, opts = {}) {
  if (!flat || flat.length < 4) return;
  const {
    color = '#325E64',
    edgeColor = null,
    gleamColor = null,
    maxWidth = 2.4,
    taper = true,
    withTributaries = false,
    seedSalt = 0,
  } = opts;
  const smooth = WMP_buildRiverSplinePoints(flat, proj, seedSalt);
  if (smooth.length < 2) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Build list of quadratic curve segments `[p0, cp, p1]`
  const segs = [];
  for (let i = 0; i < smooth.length - 1; i++) {
    const p0 = i === 0 ? smooth[0] : [(smooth[i - 1][0] + smooth[i][0]) * 0.5, (smooth[i - 1][1] + smooth[i][1]) * 0.5];
    const cp = smooth[i];
    const p1 = i === smooth.length - 2 ? smooth[i + 1] : [(smooth[i][0] + smooth[i + 1][0]) * 0.5, (smooth[i][1] + smooth[i + 1][1]) * 0.5];
    if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > proj.width * 0.4) continue;
    segs.push([p0, cp, p1]);
  }

  // Organic delicate branching mountain tributaries feeding into major rivers!
  if (withTributaries && segs.length >= 3) {
    for (let s = 1; s < segs.length - 1; s++) {
      const hVal = WMP_hash2(s * 17 + seedSalt, Math.round(segs[s][1][0]), 491);
      if (hVal < 0.42) continue;
      const [p0, , p1] = segs[s];
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy) || 1;
      const side = hVal > 0.71 ? 1 : -1;
      const nx = (-dy / len) * side;
      const ny = (dx / len) * side;
      const tLen = Math.min(proj.mode === 'world' ? 18 : 38, Math.max(10, len * 0.72)) * (0.65 + (hVal % 0.35));
      // Angle slightly upstream (`-dx, -dy`) like real watershed hydrology!
      const tipX = p1[0] + nx * tLen - (dx / len) * tLen * 0.45;
      const tipY = p1[1] + ny * tLen - (dy / len) * tLen * 0.45;
      const cpx = (p1[0] + tipX) * 0.5 + ny * tLen * 0.16;
      const cpy = (p1[1] + tipY) * 0.5 - nx * tLen * 0.16;
      const tProg = s / segs.length;
      const tw = Math.max(0.45, maxWidth * (0.28 + tProg * 0.24));
      if (edgeColor) {
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = tw + 1.1;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(cpx, cpy, tipX, tipY);
        ctx.stroke();
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = tw;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.quadraticCurveTo(cpx, cpy, tipX, tipY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  const drawPass = (strokeStyle, widthBoost, widthScale, minW = 0.45) => {
    ctx.strokeStyle = strokeStyle;
    for (let s = 0; s < segs.length; s++) {
      const [p0, cp, p1] = segs[s];
      const prog = segs.length > 1 ? s / (segs.length - 1) : 1;
      const wFactor = taper ? 0.34 + 0.88 * Math.pow(prog, 0.78) : 1;
      const lw = Math.max(minW, maxWidth * wFactor * widthScale + widthBoost);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(cp[0], cp[1], p1[0], p1[1]);
      ctx.stroke();
    }
  };

  if (edgeColor) drawPass(edgeColor, 2.2, 1.0, 1.2);
  drawPass(color, 0, 1.0, 0.55);
  if (gleamColor) drawPass(gleamColor, -0.5, 0.44, 0.35);
  ctx.restore();
}

function WMP_drawHydrography(ctx, proj) {
  ctx.save();
  const isChina = proj.mode === 'china';
  const isFrontier = proj.mode === 'frontier';
  const widthMul = proj.mode === 'world' ? 0.96 : isChina ? 1.52 : 2.15;

  // Strictly clip all rivers inside continent land polygons so zero rivers spill into oceans!
  ctx.save();
  WMP_traceAllLand(ctx, proj, false);
  ctx.clip('evenodd');
  let rIdx = 0;
  const easternRivers = {
    ...WMG_RIVERS,
    // 黄河夺淮时期，下游在汴、徐一带东南行，不能用今天入渤海的河道。
    yellow: [...WMG_RIVERS.yellow.slice(0, 30), 114.45, 34.62, 115.7, 34.5, 117.18, 34.27, 118.9, 33.62, 120.3, 33.68],
    han: [106.8, 33.1, 109.0, 32.8, 110.6, 32.7, 112.14, 32.04, 112.55, 31.2, 112.7, 30.52, 114.3, 30.6],
    ying: [112.7, 34.4, 113.5, 33.9, 114.6, 33.54, 115.82, 32.9, 116.25, 32.56],
    min: [117.2, 26.8, 118.17, 26.64, 118.75, 26.12, 119.3, 26.07, 119.8, 26],
    qiantang: [117.9, 29.7, 119.3, 29.48, 120.2, 30.16, 121.35, 30.35],
    fen: [112.1, 38.8, 112.55, 37.87, 111.6, 36.2, 110.5, 35.3],
  };
  for (const [id, flat] of Object.entries(isFrontier ? easternRivers : WMG_RIVERS)) {
    rIdx += 1;
    const isMajorEast = id === 'yellow' || id === 'yangtze' || id === 'pearl' || id === 'liao' || id === 'hai';
    const isMajorWorld = isMajorEast || ['nile', 'amazon', 'mississippi', 'ganges', 'mekong', 'danube', 'volga', 'indus'].includes(id);
    if (isFrontier && !['yellow', 'liao', 'hai', 'wei', 'huai', 'yangtze', 'han', 'ying', 'min', 'qiantang', 'fen'].includes(id)) continue;
    if (isFrontier && id === 'yellow' && proj.reign === 'song_1140') continue;
    const isYellow = id === 'yellow' || id === 'wei';
    // Warm Song-Ming antique-gold riverbank shimmer on major China & Frontier rivers!
    const goldEdge = (isChina || isFrontier) && isMajorEast
      ? (isYellow ? 'rgba(222, 182, 92, 0.66)' : 'rgba(208, 178, 108, 0.54)')
      : isMajorWorld && proj.mode === 'world'
        ? 'rgba(210, 186, 126, 0.28)'
        : null;
    const riverColor = isYellow && (isChina || isFrontier)
      ? '#4A685E'
      : isFrontier
        ? '#355D66'
        : isMajorEast && isChina
          ? '#2F6066'
          : '#3B5E60';
    const gleamColor = isMajorEast && (isChina || isFrontier)
      ? (isYellow ? 'rgba(232, 206, 138, 0.44)' : 'rgba(164, 212, 204, 0.36)')
      : null;

    WMP_drawSmoothRiver(ctx, flat, proj, {
      color: riverColor,
      edgeColor: goldEdge,
      gleamColor,
      maxWidth: (isMajorEast ? 2.25 : 1.42) * widthMul,
      taper: true,
      withTributaries: isChina || isFrontier || isMajorWorld,
      seedSalt: rIdx * 37,
    });
  }
  ctx.restore();

  // Interior China Lakes (Taihu, Poyang, Dongting, Qinghai) with delicate gilt shore & celadon inner gleam
  if (!isFrontier || proj.reign === 'song_1140' || proj.reign === 'ming_1542_jiajing') {
    for (const lake of WMG_CHINA_LAKES) {
      ctx.beginPath();
      for (let i = 0; i < lake.length; i += 2) {
        const [x, y] = proj.project(lake[i], lake[i + 1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = '#89AEA5';
      ctx.fill();
      ctx.strokeStyle = 'rgba(216, 186, 114, 0.55)';
      ctx.lineWidth = isChina ? 2.4 : 1.1;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(48, 42, 30, 0.64)';
      ctx.lineWidth = isChina ? 1.0 : 0.6;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// === Layer 7: Smooth Organic Ming Great Wall & Braided Gilded Grand Canal ===
function WMP_traceSmoothPolyline(ctx, pts) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
    const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
}

function WMP_drawImperialInfrastructure(ctx, proj) {
  if (proj.mode === 'world') return;
  ctx.save();
  const isFr = proj.mode === 'frontier';

  // Grand Canal (Smooth sinuous braided golden-jade imperial grain artery!)
  const cPts = [];
  for (let i = 0; i < WMG_GRAND_CANAL.length; i += 2) {
    cPts.push(proj.project(WMG_GRAND_CANAL[i], WMG_GRAND_CANAL[i + 1]));
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  WMP_traceSmoothPolyline(ctx, cPts);
  ctx.strokeStyle = 'rgba(84, 58, 22, 0.42)';
  ctx.lineWidth = isFr ? 7.2 : 5.0;
  ctx.stroke();
  WMP_traceSmoothPolyline(ctx, cPts);
  ctx.strokeStyle = '#6D8C82';
  ctx.lineWidth = isFr ? 3.8 : 2.6;
  ctx.stroke();
  WMP_traceSmoothPolyline(ctx, cPts);
  ctx.strokeStyle = '#E4B852';
  ctx.lineWidth = isFr ? 2.6 : 1.9;
  ctx.setLineDash([7, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Ming Great Wall (Organic snaking quadratic spline + soft hill shadow + warm limestone + sculpted beacon towers!)
  const rawWall = [];
  for (let i = 0; i < WMG_GREAT_WALL.length; i += 2) {
    rawWall.push(proj.project(WMG_GREAT_WALL[i], WMG_GREAT_WALL[i + 1]));
  }
  // Subdivide with subtle ridge-hugging curvature so ZERO polygonal straight kinks remain!
  const wPts = [rawWall[0]];
  for (let i = 0; i < rawWall.length - 1; i++) {
    const a = rawWall[i];
    const b = rawWall[i + 1];
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    const bend = (WMP_hash2(i * 19, 73, 1627) - 0.5) * (isFr ? 16 : 9);
    wPts.push([mx, my + bend], b);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Soft sepia ground shadow beneath Wall
  ctx.save();
  ctx.translate(1.2, isFr ? 3.2 : 2.0);
  WMP_traceSmoothPolyline(ctx, wPts);
  ctx.strokeStyle = 'rgba(42, 30, 18, 0.30)';
  ctx.lineWidth = isFr ? 8.8 : 5.2;
  ctx.stroke();
  ctx.restore();
  // Dark inked outer parapet border
  WMP_traceSmoothPolyline(ctx, wPts);
  ctx.strokeStyle = '#3A2C1D';
  ctx.lineWidth = isFr ? 7.4 : 4.4;
  ctx.stroke();
  // Warm aged Ming limestone rampart core
  WMP_traceSmoothPolyline(ctx, wPts);
  ctx.strokeStyle = '#E4D3AE';
  ctx.lineWidth = isFr ? 4.0 : 2.2;
  ctx.stroke();
  // Fine rhythmic stone battlement notches
  WMP_traceSmoothPolyline(ctx, wPts);
  ctx.strokeStyle = 'rgba(72, 54, 34, 0.72)';
  ctx.lineWidth = isFr ? 1.8 : 1.05;
  ctx.setLineDash([4.5, 4.5]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Hand-drawn Ming brick beacon watchtowers along major passes (pitched eave + sunlit stone!)
  const ts = isFr ? 11.5 : 6.0;
  for (let i = 0; i < rawWall.length; i++) {
    const [tx, ty] = rawWall[i];
    // Tower base shadow
    ctx.fillStyle = 'rgba(34, 24, 14, 0.36)';
    ctx.fillRect(tx - ts * 0.52 + 1.5, ty - ts * 0.62 + 2.0, ts * 1.04, ts * 0.96);
    // Tapered brick tower body
    ctx.fillStyle = '#5B4834';
    ctx.beginPath();
    ctx.moveTo(tx - ts * 0.55, ty + ts * 0.35);
    ctx.lineTo(tx - ts * 0.42, ty - ts * 0.55);
    ctx.lineTo(tx + ts * 0.42, ty - ts * 0.55);
    ctx.lineTo(tx + ts * 0.55, ty + ts * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#E8D7B2';
    ctx.lineWidth = isFr ? 1.15 : 0.85;
    ctx.stroke();
    // Tiny antique-gold watchtower lintel / eave cap
    ctx.fillStyle = '#CFA34E';
    ctx.fillRect(tx - ts * 0.52, ty - ts * 0.68, ts * 1.04, isFr ? 2.2 : 1.3);
  }
  ctx.restore();

  // NOTE: War campaign arrows are rendered dynamically in FrontierWarScreen ONLY when real hostilities exist (never hardcoded!).
  ctx.restore();
}

// === Layer 8: Silky Ming Gilded-Parchment `祥云` Cloud Borders (Corners & Polar Edges!) ===
function WMP_drawXiangyunCloud(ctx, x, y, scale, flip = 1, alpha = 0.88) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);
  ctx.globalAlpha = alpha;

  // Soft sunlit parchment mist aura dissolving cloud into background
  const mist = ctx.createRadialGradient(0, -4, 14, 0, -2, 92);
  mist.addColorStop(0, 'rgba(246, 238, 218, 0.48)');
  mist.addColorStop(0.65, 'rgba(232, 216, 184, 0.18)');
  mist.addColorStop(1, 'rgba(232, 216, 184, 0)');
  ctx.fillStyle = mist;
  ctx.beginPath();
  ctx.ellipse(0, -4, 94, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main billowing ruyi-head cloud body + graceful trailing cloud wisp
  const drawBody = () => {
    ctx.beginPath();
    ctx.moveTo(-82, 16);
    ctx.bezierCurveTo(-76, -2, -52, -26, -24, -22);
    ctx.bezierCurveTo(-14, -44, 22, -48, 36, -24);
    ctx.bezierCurveTo(58, -28, 76, -8, 66, 12);
    ctx.bezierCurveTo(78, 14, 88, 10, 94, 4);
    ctx.bezierCurveTo(84, 22, 54, 28, 20, 24);
    ctx.bezierCurveTo(-20, 26, -60, 26, -82, 16);
    ctx.closePath();
  };

  // Warm diffused sepia shadow
  ctx.save();
  ctx.translate(1.5, 4.5);
  drawBody();
  ctx.fillStyle = 'rgba(104, 78, 44, 0.18)';
  ctx.fill();
  ctx.restore();

  const grad = ctx.createLinearGradient(0, -42, 0, 26);
  grad.addColorStop(0, '#F5EDDA');
  grad.addColorStop(0.52, '#E8D9BA');
  grad.addColorStop(1, '#D3BE96');
  drawBody();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 68, 40, 0.48)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Delicate inner gilded-sepia woodblock spiral scrollwork (`祥云卷`)
  ctx.strokeStyle = 'rgba(102, 74, 42, 0.42)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.arc(-28, -2, 14, Math.PI * 0.12, Math.PI * 1.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-28, -2, 7.5, Math.PI * 0.5, Math.PI * 1.75);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8, -14, 17, Math.PI * 0.88, Math.PI * 2.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8, -14, 9.5, Math.PI * 1.15, Math.PI * 2.35);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(38, -2, 12.5, Math.PI * 1.08, Math.PI * 2.42);
  ctx.stroke();

  ctx.restore();
}

function WMP_drawCloudBorders(ctx, proj) {
  const w = proj.width;
  const h = proj.height;
  if (proj.mode === 'frontier') {
    const fClouds = [
      { x: w * 0.048, y: h * 0.042, s: 0.96, f: 1, a: 0.64 },
      { x: w * 0.952, y: h * 0.042, s: 0.96, f: -1, a: 0.64 },
      { x: w * 0.052, y: h * 0.95, s: 1.02, f: 1, a: 0.66 },
      { x: w * 0.948, y: h * 0.95, s: 1.02, f: -1, a: 0.66 },
    ];
    for (const c of fClouds) {
      WMP_drawXiangyunCloud(ctx, c.x, c.y, c.s * (w / 1600), c.f, c.a);
    }
    return;
  }

  // Four lush Baroque / Ming corner cloud clusters + subtle Arctic/Antarctic edge wisps
  const clusters = [
    // Top-left polar cloud bank
    { x: w * 0.04, y: h * 0.035, s: 1.32, f: 1, a: 0.86 },
    { x: w * 0.11, y: h * 0.025, s: 0.92, f: -1, a: 0.78 },
    { x: w * 0.02, y: h * 0.105, s: 0.86, f: 1, a: 0.74 },
    // Top-right polar cloud bank
    { x: w * 0.96, y: h * 0.035, s: 1.32, f: -1, a: 0.86 },
    { x: w * 0.89, y: h * 0.025, s: 0.92, f: 1, a: 0.78 },
    { x: w * 0.98, y: h * 0.11, s: 0.84, f: -1, a: 0.72 },
    // Mid-top Arctic edge wisps
    { x: w * 0.44, y: h * 0.018, s: 0.78, f: 1, a: 0.58 },
    { x: w * 0.61, y: h * 0.02, s: 0.74, f: -1, a: 0.56 },
    // Bottom-left corner cloud bank
    { x: w * 0.05, y: h * 0.94, s: 1.35, f: 1, a: 0.86 },
    { x: w * 0.14, y: h * 0.955, s: 1.0, f: -1, a: 0.78 },
    { x: w * 0.025, y: h * 0.84, s: 0.9, f: 1, a: 0.74 },
    // Bottom-right corner cloud bank
    { x: w * 0.95, y: h * 0.94, s: 1.32, f: -1, a: 0.84 },
    { x: w * 0.86, y: h * 0.955, s: 0.95, f: 1, a: 0.76 },
    // Open mid-Atlantic / mid-Pacific soft cloud flourish
    ...(proj.mode === 'world'
      ? [
          { x: w * 0.955, y: h * 0.48, s: 0.68, f: -1, a: 0.54 },
          { x: w * 0.035, y: h * 0.56, s: 0.64, f: 1, a: 0.50 },
        ]
      : []),
  ];

  for (const c of clusters) {
    WMP_drawXiangyunCloud(ctx, c.x, c.y, c.s * (w / 1600), c.f, c.a);
  }
}

// === Classical 1602 `坤舆万国全图` Ocean & Region Calligraphic Watermarks ===
function WMP_drawClassicalLabels(ctx, proj) {
  const labels = proj.mode === 'world'
    ? [
        { text: '大  东  洋', lon: -162, lat: 25, size: 22, alpha: 0.30, italic: false },
        { text: '宁  海', lon: -136, lat: -22, size: 19, alpha: 0.28, italic: false },
        { text: '小  西  洋', lon: 80, lat: -10, size: 20, alpha: 0.28, italic: false },
        { text: '大  西  洋', lon: -16, lat: -28, size: 17, alpha: 0.25, italic: false },
        { text: '亚  细  亚', lon: 94, lat: 57, size: 19, alpha: 0.28, italic: false },
        { text: '利  未  亚', lon: 22, lat: 8, size: 18, alpha: 0.28, italic: false },
        { text: '北 墨 利 加', lon: -102, lat: 46, size: 18, alpha: 0.28, italic: false },
        { text: '南 墨 利 加', lon: -59, lat: -14, size: 16, alpha: 0.28, italic: false },
        { text: '墨 瓦 蜡 尼 加', lon: 152, lat: -74, size: 15, alpha: 0.26, italic: false },
      ]
    : proj.mode === 'china'
      ? [
          { text: '东   海', lon: 127.8, lat: 28.5, size: 22, alpha: 0.30 },
          { text: '南   海', lon: 115.6, lat: 17.5, size: 22, alpha: 0.30 },
          { text: '黄   海', lon: 123.5, lat: 35.4, size: 16, alpha: 0.28 },
          { text: '大   漠', lon: 103.5, lat: 45.2, size: 20, alpha: 0.26 },
          { text: '西   域', lon: 83.2, lat: 40.4, size: 20, alpha: 0.26 },
        ]
      : proj.reign === 'song_1140' ? [
          { text: '淮   水', lon: 117.1, lat: 32.55, size: 21, alpha: 0.60 },
          { text: '汉   水', lon: 111.05, lat: 32.97, size: 19, alpha: 0.56 },
          { text: '长   江', lon: 118.6, lat: 31.4, size: 24, alpha: 0.60 },
          { text: '大 别 山', lon: 115.8, lat: 31.6, size: 23, alpha: 0.50 },
        ] : proj.reign === 'ming_1542_jiajing' ? [
          { text: '东   海', lon: 125, lat: 29, size: 32, alpha: 0.55 },
          { text: '武 夷 山', lon: 116.2, lat: 27.5, size: 19, alpha: 0.55 },
          { text: '燕   山', lon: 116.77, lat: 42.7, size: 22, alpha: 0.54 },
        ] : [
          { text: '渤   海', lon: 119.9, lat: 38.7, size: 20, alpha: 0.30 },
          { text: '黄   海', lon: 124.2, lat: 36.2, size: 20, alpha: 0.28 },
          { text: '漠   南', lon: 111.8, lat: 42.6, size: 20, alpha: 0.26 },
        ];

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const lb of labels) {
    const [x, y] = proj.project(lb.lon, lb.lat);
    if (proj.mode === 'frontier' && (Math.min(x, proj.width - x) < lb.size * 2 || Math.min(y, proj.height - y) < lb.size)) continue;
    ctx.font = `700 ${lb.size}px "KaiTi", "STKaiti", "Microsoft YaHei", "Noto Sans SC", sans-serif`;
    // Soft parchment breathing halo
    ctx.strokeStyle = 'rgba(242, 232, 206, 0.45)';
    ctx.lineWidth = 3.2;
    ctx.strokeText(lb.text, x, y);
    ctx.fillStyle = `rgba(74, 54, 30, ${lb.alpha})`;
    ctx.fillText(lb.text, x, y);
  }
  ctx.restore();
}

// === Ornate Notched-Corner Ming Imperial Cartouche Plaque (`倭角回纹匾`) + Carved Vermilion Seal ===
function WMP_drawNotchedCartouche(ctx, cx, cy, halfW, halfH, title, subtitle) {
  const cut = 10;
  const traceNotched = (hw, hh, c) => {
    ctx.beginPath();
    ctx.moveTo(cx - hw + c, cy - hh);
    ctx.lineTo(cx + hw - c, cy - hh);
    ctx.lineTo(cx + hw - c, cy - hh + c);
    ctx.lineTo(cx + hw, cy - hh + c);
    ctx.lineTo(cx + hw, cy + hh - c);
    ctx.lineTo(cx + hw - c, cy + hh - c);
    ctx.lineTo(cx + hw - c, cy + hh);
    ctx.lineTo(cx - hw + c, cy + hh);
    ctx.lineTo(cx - hw + c, cy + hh - c);
    ctx.lineTo(cx - hw, cy + hh - c);
    ctx.lineTo(cx - hw, cy - hh + c);
    ctx.lineTo(cx - hw + c, cy - hh + c);
    ctx.closePath();
  };

  ctx.save();
  // Warm subtle parchment plaque backing
  traceNotched(halfW, halfH, cut);
  ctx.fillStyle = 'rgba(244, 234, 210, 0.56)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(92, 66, 36, 0.54)';
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Inner gilt-sepia hairline frame
  traceNotched(halfW - 4.5, halfH - 4.5, Math.max(5, cut - 3));
  ctx.strokeStyle = 'rgba(148, 110, 52, 0.46)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Title & classical subtitle
  ctx.fillStyle = 'rgba(54, 38, 22, 0.78)';
  ctx.font = `700 ${subtitle ? 19 : 16.5}px "KaiTi", "STKaiti", "Microsoft YaHei", "Noto Sans SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, cx - 8, subtitle ? cy - 6 : cy);
  if (subtitle) {
    ctx.font = '600 12px "Microsoft YaHei", "Noto Sans SC", "KaiTi", sans-serif';
    ctx.fillStyle = 'rgba(94, 68, 34, 0.72)';
    ctx.fillText(subtitle, cx - 8, cy + 13);
  }

  // Carved miniature cinnabar imperial chop (`御览`) tucked at right side of cartouche!
  const sx = cx + halfW - 22;
  const sy = cy - 9;
  ctx.fillStyle = 'rgba(156, 36, 26, 0.68)';
  ctx.fillRect(sx, sy, 14, 18);
  ctx.strokeStyle = 'rgba(246, 236, 214, 0.85)';
  ctx.lineWidth = 0.7;
  ctx.strokeRect(sx + 1.5, sy + 1.5, 11, 15);
  ctx.fillStyle = 'rgba(248, 238, 218, 0.92)';
  ctx.font = '700 8.5px "Microsoft YaHei", "Noto Sans SC", "KaiTi", sans-serif';
  ctx.fillText('御', sx + 7, sy + 5.8);
  ctx.fillText('览', sx + 7, sy + 13.2);
  ctx.restore();
}

// === Layer 9: Crisp Ink Coastline Double-Stroke, Classical Watermarks, Ornate Cartouche & Degree Frame ===
function WMP_drawCoastlinesAndBorders(ctx, proj) {
  ctx.save();
  // Subtle country borders inside land only (world mode keeps subtle historical hint)
  if (proj.mode === 'world') {
    ctx.save();
    ctx.strokeStyle = 'rgba(72, 54, 34, 0.22)';
    ctx.lineWidth = 0.62;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let i = 0; i < WMG_BORDER_ARCS.length; i++) {
      WMP_traceRing(ctx, WMG_BORDER_ARCS[i], proj, false, true);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Soft warm parchment outer glow along coastlines so land edges pop cleanly off sea ripples
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(242, 232, 206, 0.34)';
  ctx.lineWidth = proj.mode === 'world' ? 2.5 : proj.mode === 'china' ? 3.2 : 3.6;
  WMP_traceAllLand(ctx, proj, true);
  ctx.stroke();

  // Primary crisp sepia-sumi ink coastline (skip artificial ±180° Chukotka seam!)
  ctx.strokeStyle = proj.mode === 'frontier' ? 'rgba(38, 29, 19, 0.90)' : 'rgba(46, 35, 22, 0.88)';
  ctx.lineWidth = proj.mode === 'world' ? 1.25 : proj.mode === 'china' ? 1.72 : 2.05;
  WMP_traceAllLand(ctx, proj, true);
  ctx.stroke();

  // Classical 1602 Kunyu Ocean & Continent Watermarks
  WMP_drawClassicalLabels(ctx, proj);

  // Authentic Engraved Cartographic Sub-Landmarks (Frontier Passes/Forts & Outer Ming Borderlands!)
  if (proj.mode === 'frontier') {
    const passes = proj.reign === 'song_1140' ? [
      { name: '临安行在', lon: 120.16, lat: 30.25, kind: 'capital', dx: 0, dy: 20 },
      { name: '汴京', lon: 114.31, lat: 34.8, kind: 'rival', dx: 0, dy: -18 },
      { name: '鄂州', lon: 114.31, lat: 30.55, kind: 'port', dx: -20, dy: 15 },
    ] : proj.reign === 'ming_1542_jiajing' ? [
      { name: '南京', lon: 118.79, lat: 32.05, kind: 'capital', dx: -26, dy: -6 },
      { name: '杭州', lon: 120.16, lat: 30.25, kind: 'port', dx: -18, dy: 12 },
    ] : [
      { name: '京师', lon: 116.4, lat: 39.9, kind: 'capital', dx: 0, dy: 18 },
      { name: '登州', lon: 120.75, lat: 37.8, kind: 'port', dx: 4, dy: 16 },
    ];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of passes) {
      const [px, py] = proj.project(p.lon, p.lat);
      if (p.kind === 'capital') {
        ctx.fillStyle = '#F7EAD0';
        ctx.strokeStyle = '#922218';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(px, py, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#922218';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'rival') {
        ctx.fillStyle = 'rgba(136, 34, 26, 0.72)';
        ctx.beginPath();
        ctx.moveTo(px, py - 5);
        ctx.lineTo(px + 5, py);
        ctx.lineTo(px, py + 5);
        ctx.lineTo(px - 5, py);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'pass') {
        ctx.fillStyle = '#F2E5C7';
        ctx.strokeStyle = '#4B3A26';
        ctx.lineWidth = 1.4;
        ctx.fillRect(px - 3.8, py - 3.8, 7.6, 7.6);
        ctx.strokeRect(px - 3.8, py - 3.8, 7.6, 7.6);
        ctx.fillStyle = '#4B3A26';
        ctx.fillRect(px - 1.4, py - 1.4, 2.8, 2.8);
      } else {
        ctx.fillStyle = '#E8EFEA';
        ctx.strokeStyle = '#2B5B58';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.font = p.kind === 'capital'
        ? '700 15px "Microsoft YaHei", "Noto Sans SC", "KaiTi", sans-serif'
        : '700 13px "Microsoft YaHei", "Noto Sans SC", "KaiTi", sans-serif';
      ctx.strokeStyle = 'rgba(244, 234, 212, 0.92)';
      ctx.lineWidth = 3.6;
      ctx.strokeText(p.name, px + p.dx, py + p.dy);
      ctx.fillStyle = p.kind === 'capital' ? '#7E1A12' : p.kind === 'rival' ? '#78221A' : '#2E2216';
      ctx.fillText(p.name, px + p.dx, py + p.dy);
    }
    ctx.restore();
  } else if (proj.mode === 'china') {
    // Subtle outer borderland & island historical atlas marks (non-overlapping with the 16 Ming provinces!)
    const borderMarks = [
      { name: '拉萨', lon: 91.1, lat: 29.6, dx: 0, dy: 14 },
      { name: '吐鲁番', lon: 89.2, lat: 42.9, dx: 0, dy: 14 },
      { name: '喀什', lon: 76.0, lat: 39.5, dx: 0, dy: 14 },
      { name: '大员', lon: 120.2, lat: 23.0, dx: 18, dy: 2 },
      { name: '琼州', lon: 110.3, lat: 20.0, dx: 0, dy: 14 },
      { name: '汉城', lon: 127.0, lat: 37.6, dx: 0, dy: -12 },
      { name: '长崎', lon: 129.9, lat: 32.7, dx: 0, dy: 14 },
    ];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const m of borderMarks) {
      const [mx, my] = proj.project(m.lon, m.lat);
      ctx.fillStyle = '#EFE3C6';
      ctx.strokeStyle = 'rgba(72, 54, 34, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(mx, my, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '600 12.5px "Microsoft YaHei", "Noto Sans SC", "KaiTi", sans-serif';
      ctx.strokeStyle = 'rgba(242, 232, 206, 0.88)';
      ctx.lineWidth = 3.0;
      ctx.strokeText(m.name, mx + m.dx, my + m.dy);
      ctx.fillStyle = 'rgba(58, 44, 28, 0.80)';
      ctx.fillText(m.name, mx + m.dx, my + m.dy);
    }
    ctx.restore();
  }

  // Ornate Notched-Corner Cartouche Plaque + Carved Vermilion `御览` Seal
  if (proj.mode === 'world') {
    WMP_drawNotchedCartouche(ctx, proj.width * 0.635, proj.height * 0.77, 108, 31, '坤 舆 万 国 全 图', '御览舆图 · 四海同风');
  } else if (proj.mode === 'china') {
    WMP_drawNotchedCartouche(ctx, proj.width * 0.77, proj.height * 0.80, 96, 28, '九 州 山 河 舆 图', '九州一统 · 锦绣皇舆');
  }

  // Delicate outer parchment hairline halo frame + vintage copperplate latitude/longitude degree ticks!
  ctx.strokeStyle = 'rgba(72, 54, 32, 0.60)';
  ctx.lineWidth = 2.0;
  ctx.strokeRect(4, 4, proj.width - 8, proj.height - 8);
  ctx.strokeStyle = 'rgba(112, 84, 46, 0.40)';
  ctx.lineWidth = 0.95;
  ctx.strokeRect(10, 10, proj.width - 20, proj.height - 20);
  // Subtle engraved alternating degree tick bars along top/bottom/left/right margins
  ctx.fillStyle = 'rgba(84, 62, 36, 0.30)';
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
const WMP_MAX_CACHE = 4;

export function WMP_getProceduralMapCanvas(mode = 'world', width = 1920, height = 1080) {
  const safeMode = mode === 'china' || Object.hasOwn(FRONTIER_EXTENTS, mode) ? mode : 'world';
  const key = `${safeMode}:${width}x${height}`;
  if (WMP_CACHE.has(key)) {
    const hit = WMP_CACHE.get(key);
    // Refresh LRU order
    WMP_CACHE.delete(key);
    WMP_CACHE.set(key, hit);
    return hit;
  }

  const proj = WMP_createProjection(safeMode, width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Procedural parchment + ridged-FBM ink-wash terrain + NW hillshade pixel shader (high resolution!)
  const pixelCanvas = WMP_buildBasePixelCanvas(proj, proj.mode === 'frontier' ? 2 : safeMode === 'world' ? 1.5 : 1.25);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(pixelCanvas, 0, 0, width, height);
  pixelCanvas.width = 0;
  pixelCanvas.height = 0;

  // 2. Vintage graticule grid + compass roses & rhumb rays
  WMP_drawGraticule(ctx, proj);

  // 3. Concentric engraved shoreline ripples & open-ocean woodblock wave linework
  WMP_drawOceanWaves(ctx, proj);

  // 4. Seamless Antarctic polar ice shelf (world mode)
  WMP_fillAntarcticaBand(ctx, proj);

  // 5. Hand-drawn shaded relief mountain ridges & snow-capped peaks
  if (proj.mode === 'frontier') {
    ctx.save();
    WMP_traceAllLand(ctx, proj, false);
    ctx.clip('evenodd');
    WMP_frontierRelief(ctx, proj, WMP_hash2);
    ctx.restore();
  } else {
    WMP_drawMountainRanges(ctx, proj);
  }

  // 6. Tapering river networks & interior Chinese lakes
  WMP_drawHydrography(ctx, proj);

  // 7. Ming Great Wall, Grand Canal gold vein & frontier calligraphic battle arrows
  if (proj.reign !== 'song_1140') WMP_drawImperialInfrastructure(ctx, proj);

  // 8. Crisp hand-drawn ink coastlines & faint borders
  WMP_drawCoastlinesAndBorders(ctx, proj);
  if (proj.reign === 'ming_1542_jiajing') WMP_zhoushanIslands(ctx, proj);

  // 9. Stylized vintage curling cloud borders around corners & polar edges
  WMP_drawCloudBorders(ctx, proj);

  const entry = { canvas, proj, width, height, mode: safeMode };
  if (WMP_CACHE.size >= WMP_MAX_CACHE) {
    const oldestKey = WMP_CACHE.keys().next().value;
    const evicted = oldestKey ? WMP_CACHE.get(oldestKey) : null;
    if (oldestKey) WMP_CACHE.delete(oldestKey);
    if (evicted?.canvas) {
      evicted.canvas.width = 0;
      evicted.canvas.height = 0;
    }
  }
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

  const { width: baseW, height: baseH } = WMP_getRecommendedAtlasSize(mode);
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
