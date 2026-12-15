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
const widgets = ru ? [
  ['План на день', ['Сегодня','Завтра'],
    [['10:00','Интервью с клиентом'],['14:00','Макеты от Антона'],['17:30','Обсудить пилот']],
    [['11:00','Созвон с Леной'],['15:00','Проверить договор'],['18:00','Отчёт по расходам']]],
  ['Интервью с клиентом', ['Вопросы','Подготовка'],
    [['01','Как вы выбирали продукт?'],['02','Что повлияло на решение?']],
    [['01','Найти пять клиентов'],['02','Согласовать время встреч']]],
  ['Расходы', ['Сегодня','Неделя'],
    [['350 ₽','Такси до офиса'],['240 ₽','Кофе']],
    [['900 ₽','Транспорт'],['720 ₽','Кофейни'],['890 ₽','Домен']]],
  ['Договор.pdf', ['Оплата','Условия'],
    [['Сумма','10 000 ₽'],['Срок','15 января']],
    [['П. 2','Пеня 5% в день'],['П. 3','Автопродление']]]
] : [
  ['Daily plan', ['Today','Tomorrow'],
    [['10:00','Customer interview'],['14:00','Designs from Anton'],['17:30','Pilot review']],
    [['11:00','Call Lena'],['15:00','Review contract'],['18:00','Expense report']]],
  ['Customer interview', ['Questions','Preparation'],
    [['01','How did you choose a product?'],['02','What helped you decide?']],
    [['01','Find five customers'],['02','Schedule interviews']]],
  ['Expenses', ['Today','Week'],
    [['₽350','Taxi to work'],['₽240','Coffee']],
    [['₽900','Transport'],['₽720','Coffee shops'],['₽890','Domain']]],
  ['Contract.pdf', ['Payment','Terms'],
    [['Total','₽10,000'],['Due','January 15']],
    [['§ 2','5% daily penalty'],['§ 3','Automatic renewal']]]
];

function buildWidget(index) {
  const row = originals[1].cloneNode(true);
  const card = row.querySelector('.v7-card');
  card.classList.add('widget', ['agenda','checklist','expenses','contract'][index]);
  const [title, labels, ...pages] = widgets[index];
  const heading = document.createElement('b');
  heading.textContent = title;
  const controls = document.createElement('div');
  controls.className = 'widget-switch';
  const content = document.createElement('div');
  function select(page) {
    [...controls.children].forEach((button,i) => button.setAttribute('aria-pressed', String(i === page)));
    const entries = pages[page];
    const total = entries.reduce((n,[key]) => n + Number(key.replace(/\D/g,'')), 0);
    content.replaceChildren(...entries.map(([key,value]) => {
      const line = document.createElement(index === 1 ? 'label' : 'div');
      line.className = 'widget-line';
      const label = document.createElement('strong');
      label.textContent = key;
      if (index === 1) {
        const check = document.createElement('input');
        check.type = 'checkbox';
        const text = document.createElement('span');
        text.textContent = value;
        line.append(check,text);
      } else {
        line.append(label,value);
      }
      if (index === 2) line.style.setProperty('--part', 100*Number(key.replace(/\D/g,''))/total+'%');
      return line;
    }));
    if (index === 2) heading.textContent = title+' · '+total.toLocaleString(ru ? 'ru-RU' : 'en-US')+' ₽';
  }
  if (index === 1) {
    heading.textContent = ru ? 'Подготовка к интервью' : 'Interview checklist';
    select(1);
    card.replaceChildren(heading,content,card.querySelector('time'));
    return row;
  }
  if (index === 3) {
    heading.textContent = ru ? 'Условия оплаты' : 'Payment terms';
    select(0);
    const terms = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = ru ? 'Что проверить' : 'Review terms';
    terms.append(summary);
    for (const [key,value] of pages[1]) {
      const item = document.createElement('div');
      item.textContent = key+' · '+value;
      terms.append(item);
    }
    terms.addEventListener('toggle', () => {
      const bottom = viewport.getBoundingClientRect().bottom;
      const overflow = card.getBoundingClientRect().bottom - bottom + 6;
      if (overflow > 0) viewport.scrollTop += Math.ceil(overflow);
    });
    card.replaceChildren(heading,content,terms,card.querySelector('time'));
    return row;
  }
  labels.forEach((label,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => select(i);
    controls.append(button);
  });
  select(0);
  card.replaceChildren(heading,controls,content,card.querySelector('time'));
  return row;
}
const templates = document.querySelector('#chat-widgets').content;
const titles = ru ? ['☀️ Доброе утро!', '', '📋 Задачи команды', '✈️ Маршрут до аэропорта', '🌱 Вырасти иву', '📦 Доставка']
  : ['☀️ Good morning!', '', '📋 Team brief', '✈️ Route to the airport', '🌱 Grow a willow', '📦 Delivery'];

function growWillow(root) {
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const score = root.querySelector('[data-game-score]');
  let height = 0, x = 58, start = performance.now(), animation;
  function paint(now) {
    cancelAnimationFrame(animation);
    if (!root.isConnected || root.getBoundingClientRect().bottom < viewport.getBoundingClientRect().top) return;
    x = reduced.matches ? 58 : Math.round(58 + 44*Math.sin((now-start)/460));
    ctx.fillStyle = '#142e47';
    ctx.fillRect(0,0,116,72);
    ctx.fillStyle = '#244761';
    for(let i=0;i<116;i++) ctx.fillRect(i,45+Math.sin(i/11)*5,1,28);
    ctx.fillStyle = '#386b59';
    ctx.fillRect(0,60,116,12);
    ctx.fillStyle = '#91cef9';
    ctx.fillRect(x,13,3,5);
    ctx.fillRect(x-1,16,5,3);
    const top = 52-height*4;
    ctx.fillStyle = '#ab805e';
    ctx.fillRect(57,top,3,9+height*4);
    for(let j=0;j<3+height;j++) {
      ctx.fillStyle = j%2 ? '#65ae76' : '#a2d272';
      const dx = 56+(j%2?1:-1)*j*2;
      ctx.fillRect(dx,top+j,6,4+j);
    }
    score.textContent = height;
    if (!reduced.matches && height<8) animation = requestAnimationFrame(paint);
  }
  root.querySelector('button').onclick = () => {
    const hit = Math.abs(x-58)<15;
    if(height===8) { height=0; animation = requestAnimationFrame(paint); }
    else if(hit) height++;
    root.querySelector('[data-game-hint]').textContent = height===8
      ? (ru?'Ива выросла! Ещё раз?':'Fully grown! Play again?')
      : hit ? (ru?'Попадание!':'Nice!') : (ru?'Попробуй ещё раз':'Try again');
    if(reduced.matches) paint(performance.now());
  };
  const observer = new IntersectionObserver(([entry]) => {
    if (!root.isConnected) return observer.disconnect();
    if (entry.isIntersecting) animation = requestAnimationFrame(paint);
  }, {root:viewport});
  observer.observe(root);
  root.dispose = () => { observer.disconnect(); cancelAnimationFrame(animation); };
}

function demoWidget(index) {
  const row = originals[1].cloneNode(true);
  const card = row.querySelector('.v7-card');
  const root = templates.children[index].cloneNode(true);
  card.className = 'v7-card widget iva-card';
  const title = document.createElement('strong');
  title.textContent = titles[index];
  card.replaceChildren(title,root,card.querySelector('time'));
  if(index===0) {
    root.querySelectorAll('[data-tab]').forEach(button => {
      button.onclick = () => {
        root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        root.querySelectorAll('[data-pane]').forEach(p=>p.toggleAttribute('data-off',p.dataset.pane!==button.dataset.tab));
      };
    });
  }
  if(index===4) growWillow(root);
  return row;
}

// The source timeline uses 60 frames per second.
function widgetMotion(root) {
  const all = attr => [...root.querySelectorAll('[data-'+attr+']')];
  const tracks = [];
  const ease = (t,a,b) => 1-(1-Math.min(1,Math.max(0,(t-a)/(b-a))))**3;
  for(const el of all('in')) {
    const a = +el.dataset.in*4;
    tracks.push(t=>{
      el.style.opacity = ease(t,a,a+14);
      el.style.transform = 'translateY(calc('+8*(1-ease(t,a,a+20))+' * var(--vp)))';
    });
  }
  for(const el of all('fade')) {
    const a = +el.dataset.fade;
    tracks.push(t=>el.style.opacity= ease(t,a,a+16));
  }
  for(const el of all('grow')) {
    const a = +el.dataset.grow;
    tracks.push(t=>el.style.transform='scaleX('+ease(t,a,a+26)+')');
  }
  for(const el of all('draw')) {
    const [a,b] = el.dataset.draw.split(',').map(Number);
    const car = root.querySelector('[data-car]');
    const length = el.getTotalLength();
    tracks.push(t=>{
      const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
      const f = u<.5 ? 4*u**3 : 1-4*(1-u)**3;
      el.style.strokeDashoffset = 1-f;
      if(car) {
        const pt = el.getPointAtLength(f*length);
        car.setAttribute('transform','translate('+pt.x+' '+pt.y+')');
        root.querySelector('[data-eta-bar]').style.transform='scaleX('+f+')';
      }
    });
    for(const dot of all('pop')) {
      const x = +dot.dataset.pop;
      const at = a+(x<.5?Math.cbrt(x/4):1-Math.cbrt((1-x)/4))*(b-a)-2;
      tracks.push(t=>{
        dot.style.opacity=ease(t,at,at+8);
        dot.style.transform='scale('+(.5+.5*spring(Math.max(0,t-at)/60,12,210))+')';
      });
    }
  }
  return t=>tracks.forEach(fn=>fn(t));
}
const message = i => () => originals[i].cloneNode(true);
const sequence = [
  () => demoWidget(0), () => demoWidget(1), () => demoWidget(2), message(0), message(1), () => buildWidget(1),
  () => demoWidget(3), () => demoWidget(4), () => demoWidget(5), message(4), message(5), () => buildWidget(2), message(8), () => buildWidget(3)
];
let next = 0, timer, frame, visible = false;
const thinking = document.createElement('div');
thinking.className = 'v7-thinking';
thinking.textContent = ru ? 'Думаю…' : 'Thinking…';
function schedule(delay) {
  clearTimeout(timer);
  if (visible && !reduced.matches && next < sequence.length) {
    if (!thinking.isConnected && feed.lastElementChild?.querySelector('.sent')) {
      timer = setTimeout(() => {
        feed.append(thinking);
        viewport.scrollTop = viewport.scrollHeight;
        schedule(delay - 340);
      }, 340);
    } else {
      timer = setTimeout(() => addMessage(true), delay);
    }
  }
}
feed.addEventListener('click', event => {
  if (event.target.closest('.widget')) schedule(2200);
});
function addMessage(animate) {
  const row = sequence[next++]();
  const time = row.querySelector('time');
  time.prepend(formatTime.format(new Date()));
  const body = row.querySelector('.v7-arrival-body');
  const words = [...row.querySelectorAll('.word')];

  const reserved = thinking.isConnected ? thinking.offsetHeight + parseFloat(getComputedStyle(thinking).marginTop) : 0;
  thinking.remove();
  feed.append(row);
  if (!animate) return;

  const motion = widgetMotion(row);
  const start = performance.now();
  function draw(now) {
    const t = (now - start)/1000;
    motion(t*60);
    if (reserved) row.style.minHeight = t < 0.5 ? reserved + "px" : "";
    const fade = Math.max(0, 1 - Math.max(0,t-2/60)*60/14)**3;
    row.style.gridTemplateRows = t >= 1 ? '' : spring(t,17,170)+'fr';
    body.style.transform = t >= 1.4 ? '' : 'translateY(calc('+18*(1-spring(Math.max(0,t-2/60),12,210))+' * var(--vp)))';
    body.style.opacity = 1-fade;
    body.style.filter = fade ? 'blur(calc('+4*fade+' * var(--vp)))' : '';
    words.forEach((word,j) => word.style.opacity = Math.min(1,Math.max(0,((t-.1)*25-j)/3)));
    if (feed.lastElementChild === row) viewport.scrollTop = viewport.scrollHeight;
    if (t < Math.max(1.48,words.length/25+.3) && row.isConnected) frame = requestAnimationFrame(draw);
  }
  draw(start);
  schedule(row.querySelector(".v7w-game") ? 3600 : row.querySelector(".widget") ? 1950 : 1150);
}
function resetChat() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  feed.querySelector('.v7w-game')?.dispose?.();
  feed.replaceChildren(dateLabel);
  next = 0;
  if (reduced.matches) {
    sequence.forEach(() => addMessage(false));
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
  else schedule(1150);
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
