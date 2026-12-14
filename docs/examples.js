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
