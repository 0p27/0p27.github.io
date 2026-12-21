// Background: a grid tunnel you fly through as you scroll. Down = forward, up = back.
const cv = document.getElementById('tunnel');
const ctx = cv.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FRAMES = 14;      // squares in the tunnel
const SPEED = 0.0025;   // how fast scrolling moves you

function draw() {
  const dpr = devicePixelRatio || 1;
  const w = innerWidth, h = innerHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  const t = still ? 0 : (scrollY * SPEED) % 1;
  ctx.lineWidth = 1;

  // Lines from the screen corners and edges to the vanishing point
  ctx.strokeStyle = 'rgba(27,29,34,.10)';
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const x = (w * i) / 4, y = (h * i) / 4;
    ctx.moveTo(x, 0); ctx.lineTo(cx, cy);
    ctx.moveTo(x, h); ctx.lineTo(cx, cy);
    ctx.moveTo(0, y); ctx.lineTo(cx, cy);
    ctx.moveTo(w, y); ctx.lineTo(cx, cy);
  }
  ctx.stroke();

  // Squares at fixed depths, shifted by scroll so they move towards or away from you
  for (let i = 0; i < FRAMES; i++) {
    const z = (i + 1 - t) / FRAMES;       // 0 = at the viewer, 1 = far away
    const s = 1 / (z * 6 + 0.2) / 5;      // perspective scale
    ctx.strokeStyle = `rgba(27,29,34,${0.22 * (1 - z)})`;
    ctx.strokeRect(cx - w * s, cy - h * s, w * s * 2, h * s * 2);
  }
}

let queued = false;
const request = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
addEventListener('scroll', request, { passive: true });
addEventListener('resize', request);
draw();
