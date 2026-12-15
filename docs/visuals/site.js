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
const device = document.querySelector('.v7-device');
const viewport = device.querySelector('.v7-viewport');
const tabs = [...document.querySelectorAll('.demo-tabs button')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let frame, selected = 0;

function spring(t, damping, stiffness) {
  const d = damping / 2;
  const w = Math.sqrt(stiffness - d*d);
  return 1 - Math.exp(-d*t)*(Math.cos(w*t) + d/w*Math.sin(w*t));
}

function splitWords(card) {
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement.closest('time,svg,.wave')) nodes.push(node);
  }
  for (const node of nodes) {
    node.replaceWith(...node.data.split(/(\s+)/).map(part => {
      if (!part.trim()) return part;
      const span = document.createElement('span');
      span.className = 'word';
      span.textContent = part;
      return span;
    }));
  }
}
device.querySelectorAll('.v7-card:not(.sent)').forEach(splitWords);

function play(index, delay = 0) {
  cancelAnimationFrame(frame);
  selected = index;
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-pressed', String(i === index));
    document.getElementById(tab.getAttribute('aria-controls')).hidden = i !== index;
  });
  const messages = [...device.querySelectorAll('.demo-thread:not([hidden]) .v7-arrival')].map(row => ({
    row, body: row.querySelector('.v7-arrival-body'), words: [...row.querySelectorAll('.word')]
  }));
  const start = performance.now() + delay;
  function draw(now) {
    const elapsed = reduced.matches ? Infinity : (now - start)/1000;
    messages.forEach(({row, body, words}, i) => {
      const t = Math.max(0, elapsed - i*1.55);
      const done = t >= 1.4;
      const fade = Math.max(0, 1 - Math.max(0,t-2/60)*60/14)**3;
      row.style.gridTemplateRows = done ? '' : spring(t,17,170)+'fr';
      body.style.transform = done ? '' : 'translateY(calc('+18*(1-spring(Math.max(0,t-2/60),12,210))+' * var(--vp)))';
      body.style.opacity = done ? '' : 1-fade;
      body.style.filter = fade ? 'blur(calc('+4*fade+' * var(--vp)))' : '';
      words.forEach((word,j) => word.style.opacity = done ? '' : Math.min(1,Math.max(0,((t-.1)*25-j)/3)));
    });
    viewport.scrollTop = viewport.scrollHeight;
    if (elapsed < (messages.length-1)*1.55+1.4) frame = requestAnimationFrame(draw);
  }
  draw(performance.now());
}
const entrance = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  entrance.disconnect();
  device.classList.add('play');
  play(selected, 420);
});
entrance.observe(device);
tabs.forEach((tab, i) => tab.addEventListener('click', () => play(i)));
device.querySelector('.v7-menu').addEventListener('click', () => play((selected+1)%tabs.length));
reduced.addEventListener('change', () => play(selected));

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
