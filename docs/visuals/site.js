const main = document.querySelector('main');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector('.sculpture');
const context = canvas.getContext('2d');
const { sin, cos, PI } = Math;

// Project a trefoil onto the canvas, sorting its cross sections by depth.
const rings = [];
for (let i = 0; i < 480; i++) {
  const angle = i * PI / 240;
  const radius = 243 + 110 * cos(3 * angle);
  rings.push({
    x: 500 + radius * cos(2 * angle - 0.32),
    y: 500 + radius * sin(2 * angle - 0.32),
    z: sin(3 * angle),
    angle
  });
}
rings.sort((a, b) => a.z - b.z);

function render(phase) {
  context.clearRect(0, 0, 1000, 1000);
  for (const { x, y, z, angle } of rings) {
    const radius = 90 + 13 * z;
    const shift = 0.55 * sin(angle * 5 + phase);
    const sheen = context.createLinearGradient(x - radius, y - shift * radius, x + radius, y + shift * radius);
    sheen.addColorStop(0, '#657180');
    sheen.addColorStop(0.12, '#161b25');
    sheen.addColorStop(0.28 + shift * 0.16, '#9caab8');
    sheen.addColorStop(0.43 + shift * 0.19, '#fbfdff');
    sheen.addColorStop(0.6, '#6f7a89');
    sheen.addColorStop(0.78, '#10141e');
    sheen.addColorStop(1, '#b9d0e4');
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * PI);
    context.fillStyle = sheen;
    context.fill();
    context.fillStyle = 'rgba(5,10,19,' + (1 - z) * 0.26 + ')';
    context.fill();
    context.strokeStyle = '#ffffff50';
    context.lineWidth = 1.5;
    context.stroke();
  }
}

let timer;
let visible = false;
function updateMotion() {
  clearInterval(timer);
  if (visible && !reduced.matches && !document.hidden) {
    timer = setInterval(() => render(performance.now() / 1900), 65);
  }
}
render(0);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateMotion();
}).observe(canvas);
document.addEventListener('visibilitychange', updateMotion);
reduced.addEventListener('change', updateMotion);

main.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reduced.matches) return;
  main.style.setProperty('--x', event.clientX + 'px');
  main.style.setProperty('--y', event.clientY + 'px');
  main.style.setProperty('--lit', '1');
});
main.addEventListener('pointerleave', () => main.style.removeProperty('--lit'));

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('enter');
    reveal.unobserve(entry.target);
  }
});
document.querySelectorAll('#features .card').forEach((card, index) => {
  card.style.setProperty('--delay', (index % 3) * 80 + 'ms');
  reveal.observe(card);
});
