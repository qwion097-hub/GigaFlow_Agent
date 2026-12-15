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
document.querySelectorAll('#install li, #club .card').forEach(card => {
  const index = Array.from(card.parentElement.children).indexOf(card);
  card.style.setProperty('--delay', (index % 3) * 165 + 'ms');
  reveal.observe(card);
});
const device = document.querySelector('.v7-device');
const viewport = device.querySelector('.v7-viewport');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clock = device.querySelector('.v7-clock');
const formatTime = new Intl.DateTimeFormat('ru-RU', {hour:'2-digit', minute:'2-digit'});
function updateClock() {
  clock.textContent = formatTime.format(new Date());
  setTimeout(updateClock, 60000 - Date.now() % 60000);
}
updateClock();

const feed = device.querySelector('.v7-feed');
const dateLabel = feed.querySelector('.v7-date');
const originals = [...feed.querySelectorAll('.v7-arrival')];
const ru = document.documentElement.lang.startsWith('ru');
function bindCalendar(root) {
    root.querySelectorAll('[data-tab]').forEach(button => {
      button.onclick = () => {
        root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        root.querySelectorAll('[data-pane]').forEach(p=>p.toggleAttribute('data-off',p.dataset.pane!==button.dataset.tab));
      };
    });
}

let next = 0, timer, frame, visible = false;
const thinking = document.createElement('div');
thinking.className = 'v7-thinking';
thinking.textContent = ru ? 'Думаю…' : 'Thinking…';
function schedule(delay) {
  clearTimeout(timer);
  if (visible && !reduced.matches && next < originals.length) {
    if (!thinking.isConnected && feed.lastElementChild?.querySelector('.sent')) {
      timer = setTimeout(() => {
        feed.append(thinking);
        viewport.scrollTo({top:viewport.scrollHeight, behavior:"smooth"});
        schedule(delay - 800);
      }, 800);
    } else {
      timer = setTimeout(() => addMessage(true), delay);
    }
  }
}
feed.addEventListener('click', event => {
  if (event.target.closest('.widget')) schedule(3500);
});
function addMessage(animate) {
  const row = originals[next++].cloneNode(true);
  if (row.querySelector('.v7w-day')) bindCalendar(row);
  const time = row.querySelector('time');
  time.prepend(formatTime.format(new Date()));
  const body = row.querySelector('.v7-arrival-body');


  const reserved = thinking.isConnected ? thinking.offsetHeight + parseFloat(getComputedStyle(thinking).marginTop) : 0;
  thinking.remove();
  feed.append(row);
  if (!animate) return;

  // Reserve the thinking bubble's space and ease to the final height once.
  const height = row.getBoundingClientRect().height;
  const start = performance.now();
  function draw(now) {
    const progress = Math.min(1, (now - start) / 760);
    const eased = progress * progress * (3 - 2 * progress);
    row.style.height = progress === 1 ? '' : (reserved + (height - reserved) * eased) + 'px';
    body.style.opacity = progress === 1 ? '' : eased;
    viewport.scrollTop = viewport.scrollHeight;
    if (progress < 1) frame = requestAnimationFrame(draw);
  }
  draw(start);
  schedule(row.querySelector(".widget") ? 2450 : 1650);
}
function resetChat() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  feed.replaceChildren(dateLabel);
  next = 0;
  if (reduced.matches) {
    originals.forEach(() => addMessage(false));
    viewport.scrollTop = 0;
  } else if (visible) {
    device.classList.add('play');
    addMessage(true);
  }
}
const entrance = new IntersectionObserver(([entry]) => {
  if (visible === entry.isIntersecting) return;
  visible = entry.isIntersecting;
  if (!visible) clearTimeout(timer);
  else if (!next) resetChat();
  else schedule(1650);
});
entrance.observe(device);
reduced.addEventListener('change', resetChat);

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
