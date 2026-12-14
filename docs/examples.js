const buttons = document.querySelectorAll('.tabs button');
for (const button of buttons) {
  button.addEventListener('click', () => {
    for (const item of buttons) {
      const selected = item === button;
      item.setAttribute('aria-pressed', String(selected));
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}

// Draw the folded ribbon once. The SVG scales with the hero.
const ribbon = document.querySelector('.flow');
for (let i = 0; i <= 88; i++) {
  const t = i / 88;
  const line = document.createElementNS(ribbon.namespaceURI, 'path');
  line.setAttribute('d', [
    'M-20 580',
    'C330 ' + (650 - 130*t) + ' 530 ' + (770 - 200*t) + ' 755 ' + (380 + 140*t),
    'S1130 ' + (750 - 640*t) + ' 1490 ' + (40 + 300*t)
  ].join(' '));
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', 'url(#silk)');
  line.setAttribute('stroke-opacity', 0.12 + 0.5 * Math.pow(t, 4));
  if (i % 4) line.setAttribute('stroke-dasharray', '1 4');
  ribbon.append(line);
}
