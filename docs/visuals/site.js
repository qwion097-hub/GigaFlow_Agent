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

let next = 0, timer, visible = false;
const panel = device.querySelector('.demo-preview');
const triggers = [...device.querySelectorAll('[data-preview]')];
function showPreview(active) {
  clearTimeout(timer);
  setTyping(false);
  panel.hidden = !active;
  triggers.forEach(button => button.setAttribute('aria-expanded', String(button === active)));
  if (active) {
    panel.querySelectorAll('section').forEach(section => section.hidden = section.id !== active.dataset.preview);
  } else schedule(1800);
}
triggers.forEach(button => button.onclick = () => showPreview(button.getAttribute('aria-expanded') === 'true' ? null : button));
panel.querySelector('button').onclick = () => showPreview(null);
device.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !panel.hidden) {
    triggers.find(b => b.getAttribute('aria-expanded') === 'true')?.focus();
    showPreview(null);
  }
});

// Measure the previous bubble once, then animate the whole feed on the compositor.
function appendBubble(node, animate) {
  const anchor = thinking.isConnected ? thinking.previousElementSibling : feed.lastElementChild;
  const before = anchor.getBoundingClientRect().bottom;
  feed.getAnimations().forEach(animation => animation.cancel());
  if (node !== thinking) setTyping(false);
  feed.append(node);
  if (!animate) return;
  viewport.scrollTop = viewport.scrollHeight;
  const offset = before - anchor.getBoundingClientRect().bottom;
  const duration = node === thinking ? 310 : Math.min(1050, 550 + Math.abs(offset)*1.8);
  feed.animate([{transform:'translateY('+offset+'px)'},{transform:'translateY(0)'}],
    {duration, easing:'cubic-bezier(.4,0,.3,1)'});
  node.animate([{opacity:0},{opacity:1}], {duration:duration*.8,easing:'ease-out'});
}
const thinking = document.createElement('div');
thinking.className = 'v7-thinking';
thinking.setAttribute('role','status');
const statusLabel = device.querySelector('.v7-sub');
const idleLabel = statusLabel.textContent;
function setTyping(active) {
  if (!active) thinking.remove();
  statusLabel.textContent = active ? (ru ? 'печатает…' : 'typing…') : idleLabel;
  statusLabel.classList.toggle('typing',active);
}
function schedule(delay) {
  clearTimeout(timer);
  if (visible && panel.hidden && !reduced.matches && next < originals.length) {
    if (!thinking.isConnected && feed.lastElementChild?.querySelector('.sent')) {
      timer = setTimeout(() => {
        thinking.textContent = ru ? 'Думаю…' : 'Thinking…';
        appendBubble(thinking, true);
        timer = setTimeout(() => {
          setTyping(true);
          thinking.textContent = ru ? 'Печатает' : 'Typing';
          for (let i = 0; i < 3; i++) {
            const dot = document.createElement('span');
            dot.textContent = '.';
            dot.animate([{opacity:.35}, {opacity:1}, {opacity:.35}],
              {duration:600, delay:100*i, iterations:1});
            thinking.append(dot);
          }
          timer = setTimeout(() => addMessage(true), 630);
        }, 540);
      }, 790);
      return;
    }
    timer = setTimeout(() => addMessage(true), delay);
  }
}
feed.addEventListener('click', event => {
  if (event.target.closest('.widget')) schedule(3500);
});
function addMessage(animate) {
  const row = originals[next++].cloneNode(true);
  if (row.querySelector('.v7w-day')) bindCalendar(row);
  const toggle = row.querySelector('.risk-toggle');
  if (toggle) toggle.onclick = () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    const list = row.querySelector('#risk-list');
    toggle.setAttribute('aria-expanded', String(open));
    list.setAttribute('aria-hidden', String(!open));
    const start = list.getBoundingClientRect().height;
    const end = open ? list.firstElementChild.scrollHeight : 0;
    list.getAnimations().forEach(a => a.cancel());
    list.style.height = end + 'px';
    const animation = list.animate([{height:start+'px'}, {height:end+'px'}],
      {duration:reduced.matches ? 0 : 420, easing:'ease-in-out'});
    function follow() {
      if (animation.playState === 'idle') return;
      const extra = row.getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom + 6;
      if (extra > 0) viewport.scrollTop += Math.ceil(extra);
      if (animation.playState !== 'finished') requestAnimationFrame(follow);
      else if (open) list.style.height = 'auto';
    }
    requestAnimationFrame(follow);
  };
  const time = row.querySelector('time');
  time.prepend(formatTime.format(new Date()));
  appendBubble(row, animate);
  if (!animate) return;
  schedule(2350);
}
function resetChat() {
  clearTimeout(timer);
  feed.getAnimations().forEach(animation => animation.cancel());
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
  if (!visible) { clearTimeout(timer); setTyping(false); }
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
const header = document.querySelector('header.nav');
const links = header.querySelector('.links');
function updateGlass() {
  header.classList.toggle('floating', window.scrollY > 36);
}
window.addEventListener('scroll', updateGlass, {passive:true});
updateGlass();
function highlightLink(event) {
  const link = event.target.closest('a');
  if (!link) return;
  links.style.setProperty('--lens-width', (link.offsetWidth + 20)+'px');
  links.style.setProperty('--lens-x', (link.offsetLeft - 10)+'px');
}
links.addEventListener('pointerover', highlightLink);
links.addEventListener('focusin', highlightLink);

const themeSwitch = document.querySelector('.theme-switch');
function updateThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const label = dark ? (ru ? 'Светлая тема' : 'Light mode') : (ru ? 'Тёмная тема' : 'Dark mode');
  themeSwitch.title = label;
  themeSwitch.setAttribute('aria-label', label);
}
themeSwitch.onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('gf-theme', root.dataset.theme); } catch {}
  updateThemeButton();
};
updateThemeButton();

const lens = document.createElement('div');
lens.className = 'glass-lens';
lens.setAttribute('aria-hidden','true');
document.body.append(lens);
function hideLens() { lens.classList.remove('visible'); }
window.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reduced.matches) return hideLens();
  lens.style.transform = 'translate3d('+event.clientX+'px,'+event.clientY+'px,0) translate(-50%,-50%)';
  lens.classList.add('visible');
}, {passive:true});
document.documentElement.addEventListener('pointerleave', hideLens);
window.addEventListener('blur',hideLens);
window.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse') hideLens()});

const pipeline = document.querySelector('.pipeline');
const scenarios = ru ? [
  ['Задача','Напоминание','Голосовое из Telegram','В заметках найден проект Марка','«Отправить макеты Марку» · завтра в 10:00'],
  ['Сумма','Категория','Фото чека из Telegram','В чеке две позиции · 250 ₽ и 320 ₽','Кафе · 570 ₽ к подтверждению'],
  ['Срок','Риски','Файл «Договор.pdf»','Оплата 10 000 ₽ до 15 января','Пеня 5% в день и автопродление']
] : [
  ['Task','Reminder','Voice note from Telegram','Found Mark’s project in notes','Send Mark the designs tomorrow at 10'],
  ['Total','Category','Receipt photo from Telegram','Two items · ₽250 and ₽320','Café · ₽570 pending confirmation'],
  ['Deadline','Risks','Contract.pdf','Payment of ₽10,000 by January 15','5% daily penalty and automatic renewal']
];
const choices = [...pipeline.querySelectorAll('.pipe-options button')];
const steps = [...pipeline.querySelectorAll('.pipe-step')];
const logList = pipeline.querySelector('ol');
let scenario = 0, pipelineTimer, inView = false, paused = false;
const pauseButton = pipeline.querySelector('.play-toggle');
function syncPipeline() {
  clearTimeout(pipelineTimer);
  const running = inView && !document.hidden && !paused && !reduced.matches;
  pipeline.classList.toggle('running',running);
  pauseButton.hidden = reduced.matches;
  pauseButton.textContent = paused ? (ru?'Продолжить':'Resume') : (ru?'Пауза':'Pause');
  if (running || reduced.matches) runPipeline(scenario);
}
pauseButton.onclick = () => { paused = !paused; syncPipeline(); };
document.addEventListener('visibilitychange',syncPipeline);
reduced.addEventListener('change',syncPipeline);
function runPipeline(index) {
  clearTimeout(pipelineTimer);
  scenario = index;
  const data = scenarios[index];
  choices.forEach((button,i) => button.setAttribute('aria-pressed',String(i===index)));
  steps[3].querySelector('span').textContent = data[0];
  steps[4].querySelector('span').textContent = data[1];
  logList.replaceChildren();
  function advance(stage) {
    steps.forEach((step,i) => step.classList.toggle('active',stage===3 ? i>=3 : i===stage));
    if(stage !== 1) {
      const line = document.createElement('li');
      line.textContent = data[stage===0 ? 2 : stage+1];
      logList.append(line);
    }
    if(stage<3) {
      if(reduced.matches || paused) advance(stage+1);
      else pipelineTimer = setTimeout(()=>advance(stage+1),950);
    } else if (pipeline.classList.contains('running')) {
      pipelineTimer = setTimeout(()=>runPipeline((index+1)%scenarios.length),2400);
    }
  }
  advance(0);
}
choices.forEach((button,i)=>button.onclick=()=>runPipeline(i));
pipeline.querySelector('.rerun').onclick=()=>runPipeline(scenario);
const pipelineObserver = new IntersectionObserver(([entry])=>{
  inView = entry.isIntersecting;
  syncPipeline();
});
pipelineObserver.observe(pipeline);
steps[3].querySelector('span').textContent = scenarios[0][0];
steps[4].querySelector('span').textContent = scenarios[0][1];
