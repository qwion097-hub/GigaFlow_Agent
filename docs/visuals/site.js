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
const phone = document.querySelector('.phone');
const showcase = phone.closest('.showcase');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

const phoneObserver = new IntersectionObserver(([entry]) => {
  if (entry.intersectionRatio >= .25) {
    phone.classList.add('in-view');
  } else if (!entry.isIntersecting) {
    phone.classList.remove('in-view');
  }
}, { threshold: [0, .25] });
phoneObserver.observe(phone);

showcase.addEventListener('pointermove', event => {
  if (!motion.matches || !finePointer.matches || event.pointerType === 'touch') return;
  const bounds = showcase.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  phone.style.setProperty('--yaw', (x * 10) + 'deg');
  phone.style.setProperty('--pitch', (-y * 7) + 'deg');
});
showcase.addEventListener('pointerleave', () => {
  phone.style.removeProperty('--yaw');
  phone.style.removeProperty('--pitch');
});

const scenarios = document.querySelectorAll('.scenarios button');
for (const button of scenarios) {
  button.addEventListener('click', () => {
    for (const option of scenarios) {
      const active = option === button;
      option.setAttribute('aria-pressed', String(active));
      document.getElementById(option.getAttribute('aria-controls')).hidden = !active;
    }
  });
}

const navigation = document.querySelector('.nav-links');
const menuToggle = navigation.querySelector('.menu-toggle');
const menuOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';
function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
}
menuToggle.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', String(!menuOpen()));
});
document.addEventListener('click', event => {
  if (!menuToggle.contains(event.target)) closeMenu();
});
navigation.addEventListener('focusout', event => {
  if (!navigation.contains(event.relatedTarget)) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuOpen()) {
    closeMenu();
    menuToggle.focus();
  }
});
matchMedia('(max-width: 1080px)').addEventListener('change', closeMenu);
