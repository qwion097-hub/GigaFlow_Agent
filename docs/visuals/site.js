const main = document.querySelector('main');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector('.sculpture');
const context = canvas.getContext('2d');

// Sweep a sphere along the knot. The nearest surface at each pixel determines
// both the overlap and the normal used to reflect the studio lights.
function drawKnot() {
  const size = canvas.width;
  const depth = new Float32Array(size * size);
  const radius = 77;
  for (let i = 0; i < 1100; i++) {
    const a = i * Math.PI * 2 / 1100;
    const distance = 238 + 104 * Math.cos(3 * a);
    const cx = 475 + distance * Math.cos(2 * a - .32);
    const cy = 520 + distance * Math.sin(2 * a - .32);
    const cz = 245 + 128 * Math.sin(3 * a);
    for (let y = Math.ceil(cy - radius); y <= cy + radius; y++) {
      const span = radius ** 2 - (y - cy) ** 2;
      const half = Math.sqrt(span);
      for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
        const index = y * size + x;
        const z = cz + Math.sqrt(span - (x - cx) ** 2);
        if (z > depth[index]) depth[index] = z;
      }
    }
  }
  const pixels = context.createImageData(size, size);
  for (let i = 0; i < depth.length; i++) {
    if (!depth[i]) continue;
    const dx = (depth[i - 2] - depth[i + 2]) / 4;
    const dy = (depth[i - 2 * size] - depth[i + 2 * size]) / 4;
    const nz = 1 / Math.sqrt(1 + dx * dx + dy * dy);
    const reflection = 2 * nz * nz * (.42 * dx + .83 * dy + .34) - .34;
    const highlight = Math.exp(-(((reflection + .48) / .32) ** 2));
    const strip = Math.exp(-(((reflection - .55) / .14) ** 2));
    const rim = Math.pow(1 - nz, 2);
    const light = (35 + 210 * highlight + 162 * strip + 140 * rim) * (.49 + depth[i] / 720);
    pixels.data.set([light * .94, light, light * 1.07 + 5, 255], i * 4);
  }
  context.putImageData(pixels, 0, 0);
}
drawKnot();

const pointer = { x: 0, y: 0 };
const glow = document.createElement('div');
glow.className = 'cursor-glow';
glow.setAttribute('aria-hidden', 'true');
main.prepend(glow);
let frame = 0;
let lastTime = 0;
let x = 0;
let y = 0;
function glide(time) {
  const amount = 1 - Math.exp(-Math.min(time - lastTime, 50) / 155);
  lastTime = time;
  x += (pointer.x - x) * amount;
  y += (pointer.y - y) * amount;
  glow.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
  frame = Math.hypot(pointer.x - x, pointer.y - y) > .3 ? requestAnimationFrame(glide) : 0;
}
main.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reduced.matches) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  if (!glow.classList.contains('active')) {
    x = pointer.x;
    y = pointer.y;
    glow.classList.add('active');
  }
  if (!frame) frame = requestAnimationFrame(glide);
});
main.addEventListener('pointerleave', () => glow.classList.remove('active'));

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('enter');
    reveal.unobserve(entry.target);
  }
}, {threshold: .12});
document.querySelectorAll('#features .card, #install li, #club .card').forEach(card => {
  const index = Array.from(card.parentElement.children).indexOf(card);
  card.style.setProperty('--delay', (index % 3) * 165 + 'ms');
  reveal.observe(card);
});
