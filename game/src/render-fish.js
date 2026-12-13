// Drawing fish: one code-drawn body per silhouette shape (slim, deep, round,
// long, eel, cat), coloured per species, with fins, markings and a tail that
// beats. size 1 is roughly 90px nose to tail.
export function drawFish(ctx, species, x, y, size, dir, opts = {}) {
  const { alpha = 1, beat = 0, flop = 0, shadow = false } = opts;
  const L = 92 * size;
  const shapeH = { slim: 0.30, deep: 0.52, round: 0.48, long: 0.30, eel: 0.20, cat: 0.38 }[species.shape];
  const H = L * shapeH;
  const tailSwing = Math.sin(beat) * H * 0.34;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(flop);
  ctx.globalAlpha = alpha;
  const body = shadow ? '#17394a' : species.body;
  const belly = shadow ? '#1d4659' : species.belly;
  const fin = shadow ? '#122e3d' : species.fin;
  const accent = shadow ? '#0f2836' : species.accent;

  if (species.shape === 'eel') {
    // A ribbon body: a chain of tapering segments on a travelling wave.
    ctx.fillStyle = body;
    for (let i = 9; i >= 0; i--) {
      const t = i / 9;
      const sx = L * 0.5 - t * L;
      const sy = Math.sin(beat * 1.4 - t * 5.2) * H * 0.55;
      const r = H * (0.52 - t * 0.3);
      ctx.beginPath(); ctx.ellipse(sx, sy, r * 1.5, r, 0, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = accent;
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      ctx.beginPath();
      ctx.arc(L * 0.34 - t * L * 0.8, Math.sin(beat * 1.4 - t * 5.2) * H * 0.55, Math.max(1.6, H * 0.09), 0, 6.29);
      ctx.fill();
    }
    drawEye(ctx, L * 0.4, -H * 0.12, size, shadow);
    ctx.restore();
    return;
  }

  // Tail fin, forked, swinging with the beat.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.quadraticCurveTo(-L * 0.62, -H * 0.62 + tailSwing, -L * 0.66, -H * 0.78 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.52, tailSwing * 0.6, -L * 0.66, H * 0.78 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.62, H * 0.62 + tailSwing, -L * 0.38, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * (species.shape === 'deep' ? 1.05 : 0.8), L * 0.24, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.02, -H * 0.3, -L * 0.18, -H * 0.42);
  ctx.fill();

  // Body: nose right, a smooth teardrop with a flatter belly.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.34, -H * 0.58, -L * 0.1, -H * 0.56, -L * 0.42, -H * 0.1);
  ctx.quadraticCurveTo(-L * 0.46, 0, -L * 0.42, H * 0.1);
  ctx.bezierCurveTo(-L * 0.1, H * 0.56, L * 0.34, H * 0.58, L * 0.5, 0);
  ctx.fill();

  // Markings per species flavour: stripes, spots, a glowing brow.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = accent;
  ctx.globalAlpha = alpha * 0.5;
  if (species.id === 'perch' || species.id === 'snapper') {
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(L * 0.22 - i * L * 0.17, 0);
      ctx.rotate(0.22);
      ctx.fillRect(-L * 0.035, -H * 0.6, L * 0.07, H * 1.2);
      ctx.restore();
    }
  } else if (species.id === 'koi' || species.id === 'lanternback' || species.id === 'moth') {
    const blobs = [[0.24, -0.16, 0.16], [-0.02, 0.14, 0.2], [-0.26, -0.1, 0.13], [0.05, -0.3, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath(); ctx.ellipse(L * bx, H * by, L * br, H * br * 1.5, 0.4, 0, 6.29); ctx.fill();
    }
  } else if (species.id === 'tetra' || species.id === 'arowana') {
    ctx.fillRect(-L * 0.44, -H * 0.1, L * 0.9, H * 0.17);
    ctx.globalAlpha = alpha * 0.35;
    for (let i = 0; i < 6; i++) ctx.fillRect(L * 0.3 - i * L * 0.13, -H * 0.5, 2, H);
  } else if (species.id === 'sturgeon') {
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(L * 0.3 - i * L * 0.16, -H * 0.34);
      ctx.lineTo(L * 0.24 - i * L * 0.16, -H * 0.58);
      ctx.lineTo(L * 0.16 - i * L * 0.16, -H * 0.3);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Pectoral fin, gill curve, mouth.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.14, H * 0.08);
  ctx.quadraticCurveTo(-L * 0.02, H * 0.52, -L * 0.14, H * 0.44);
  ctx.quadraticCurveTo(-L * 0.02, H * 0.16, L * 0.14, H * 0.08);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(1.4, size * 2);
  ctx.beginPath(); ctx.arc(L * 0.3, 0, H * 0.42, -1.15, 1.15); ctx.stroke();
  ctx.beginPath(); ctx.arc(L * 0.46, H * 0.06, H * 0.14, 0.4, 2.4); ctx.stroke();
  if (species.shape === 'cat') {
    ctx.lineWidth = Math.max(1.2, size * 1.6);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.47, s * H * 0.08);
      ctx.quadraticCurveTo(L * 0.72, s * H * 0.3, L * 0.86, s * H * 0.18 + tailSwing * 0.3);
      ctx.stroke();
    }
  }
  drawEye(ctx, L * 0.36, -H * 0.16, size, shadow);
  ctx.restore();
}
function drawEye(ctx, x, y, size, shadow) {
  ctx.fillStyle = shadow ? '#0a1e2a' : '#10222e';
  ctx.beginPath(); ctx.arc(x, y, Math.max(2, size * 3.4), 0, 6.29); ctx.fill();
  if (!shadow) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(x + size * 1.2, y - size * 1.2, Math.max(0.9, size * 1.3), 0, 6.29); ctx.fill();
  }
}
