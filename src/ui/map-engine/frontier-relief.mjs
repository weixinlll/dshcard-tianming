// Simplified ridge lines in geographic coordinates. Towns and routes share this projection.
const WMP_FRONTIER_RIDGES = [
  [[94.8, 39.7], [98, 39.1], [100.2, 38.2], [102.8, 37.2]], // 祁连
  [[105.9, 38], [106.1, 38.9], [106.7, 39.7]],
  [[106.2, 41.1], [109.8, 41.4], [112, 41.1], [113.4, 41.4]], // 阴山
  [[112, 35.4], [113.4, 36.2], [113.6, 37.8], [114.4, 39.1], [115.6, 39.8]], // 太行
  [[115.7, 40.7], [117.3, 41.2], [118.6, 40.7], [119.8, 40.6], [120.8, 41.3]], // 燕山
  [[121, 42.5], [122, 43.6], [122.3, 45.3]],
  [[122.1, 39.4], [123.3, 40.5], [124.5, 41.4], [126.4, 42.1]], // 千山
  [[106.5, 33.7], [109, 33.9], [110.5, 33.6], [111.6, 33.8], [113, 33.4]], // 秦岭、伏牛
  [[110, 32.3], [110.9, 32.5], [111.5, 32.4]],
  [[113.6, 31.6], [114.5, 31.55], [115.6, 31.2], [116.45, 31.1]], // 大别山
  [[117.4, 30.2], [118.2, 30.3], [119.4, 29.9]],
  [[116.5, 25.1], [117.6, 27.4], [118.5, 28.1], [119.3, 28.4], [120.6, 28.7]], // 武夷、浙南
];

// A broken dark contour and diluted ink on the shaded slope keep adjacent peaks distinct.
function WMP_paintPeak(ctx, x, y, size, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  const wash = ctx.createLinearGradient(0, -1, 0, 0);
  wash.addColorStop(0, '#456059');
  wash.addColorStop(0.5, 'rgba(72,102,86,.72)');
  wash.addColorStop(1, 'rgba(80,108,90,0)');
  ctx.beginPath();
  ctx.moveTo(-1.18, 0);
  ctx.bezierCurveTo(-.55, -.25, lean - .54, -.87, lean - .24, -.81);
  ctx.quadraticCurveTo(lean, -1.15, lean + .13, -.89);
  ctx.bezierCurveTo(lean + .46, -.65, .55, -.2, 1.2, 0);
  ctx.fillStyle = wash;
  ctx.fill();
  ctx.lineWidth = .037;
  ctx.strokeStyle = 'rgba(34,58,52,.77)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lean, -.96);
  ctx.lineTo(lean - .28, -.56);
  ctx.lineTo(lean - .21, -.58);
  ctx.quadraticCurveTo(-.35, -.27, -.92, -.11);
  ctx.quadraticCurveTo(-.51, -.38, lean - .31, -.75);
  ctx.fillStyle = 'rgba(255,238,188,.66)';
  ctx.fill();
  ctx.lineWidth = .026;
  ctx.strokeStyle = 'rgba(33,52,49,.55)';
  for (let i = 0; i < 5; i++) {
    const offset = i * .075;
    ctx.beginPath();
    ctx.moveTo(lean + offset, -.87 + offset * 1.48);
    ctx.quadraticCurveTo(.05 + offset, -.52 + offset, .25 + offset * 1.7, -.16 + offset * .25);
    ctx.stroke();
  }
  ctx.restore();
}

export function WMP_frontierRelief(ctx, proj, hash) {
  const scale = proj.width / 1600;
  const peaks = [];
  for (const [range, points] of WMP_FRONTIER_RIDGES.entries()) {
    let [x, y] = proj.project(...points[0]);
    for (let i = 1; i < points.length; i++) {
      const [endX, endY] = proj.project(...points[i]);
      const count = Math.ceil(Math.hypot(endX - x, endY - y) / (17 * scale));
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) / count;
        const px = x + (endX - x) * t;
        const py = y + (endY - y) * t;
        if (px < -60 || px > proj.width + 60 || py < -60 || py > proj.height + 60) continue;
        const seed = range * 100 + i;
        const size = (14 + 24 * hash(seed, j, 813)) * scale;
        const base = py + (hash(seed, j, 25) - .35) * 24 * scale;
        const lean = (hash(seed, j, 52) - .5) * .52;
        peaks.push([px, base, size, lean], [px + 8 * scale, base + size * .38, size * .61, -lean]);
      }
      x = endX;
      y = endY;
    }
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.globalAlpha = .78;
  peaks.sort((a, b) => a[1] - b[1]);
  for (const peak of peaks) WMP_paintPeak(ctx, ...peak);
}

export function WMP_zhoushanIslands(ctx, proj) {
  ctx.save();
  ctx.fillStyle = '#9fae89';
  ctx.strokeStyle = '#514b37';
  ctx.lineWidth = 1.6;
  for (const [lon, lat, radius] of [[122.1, 30.03, .18], [122.21, 30.32, .09], [122.34, 29.94, .065], [122.43, 30.7, .055]]) {
    ctx.beginPath();
    for (const [dx, dy] of [[-1, .2], [-.55, .85], [.14, .55], [.87, .8], [1, -.4], [0, -.85], [-.42, -.5]]) {
      ctx.lineTo(...proj.project(lon + dx * radius, lat + dy * radius));
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
