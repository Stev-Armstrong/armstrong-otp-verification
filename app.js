const card = document.querySelector('.card');
const digits = [...document.querySelectorAll('input')];
const title = document.querySelector('#title');
const status = document.querySelector('#status');
const hint = document.querySelector('#hint');
const originalHint = hint.innerHTML;
const sparks = document.querySelector('.sparks');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const demoCode = '4545';
let attempt = 0;

function reset() {
  attempt += 1;
  card.dataset.state = 'ready';
  title.textContent = 'Verification code';
  hint.innerHTML = originalHint;
  status.textContent = '';
  sparks.replaceChildren();
  for (const field of digits) {
    field.getAnimations().forEach(animation => animation.cancel());
    field.disabled = false;
    field.value = '';
  }
  digits[0].focus();
}

function orbit(field, index) {
  const angle = index * Math.PI / 2 + Math.PI;
  const center = (digits[0].offsetLeft + digits[3].offsetLeft) / 2;
  const delta = center - field.offsetLeft;
  const frames = [{ transform: 'none' }];
  for (let step = 0; step <= 16; step += 1) {
    const rotation = angle + step * Math.PI / 8;
    const radius = 48 - step * 1.5;
    const x = delta + Math.cos(rotation) * radius;
    const y = Math.sin(rotation) * radius;
    frames.push({ transform: `translate(${x}px, ${y}px) rotate(${step * 22.5}deg) scale(.82)` });
  }
  frames.push({ transform: `translateX(${delta}px) scale(.18)`, opacity: 0 });
  return field.animate(frames, { duration: 1320, fill: 'forwards' });
}

function celebrate() {
  if (reducedMotion.matches) return;
  for (let index = 0; index < 24; index += 1) {
    const particle = document.createElement('i');
    particle.className = 'spark';
    sparks.append(particle);
    const angle = index * Math.PI / 12;
    const distance = 52 + (index % 5) * 15;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const animation = particle.animate([
      { transform: 'scale(.5)', opacity: 1 },
      { transform: `translate(${x}px, ${y}px) rotate(200deg)`, opacity: 0 }
    ], { duration: 850 + (index % 4) * 110, easing: 'ease-out' });
    animation.finished.then(() => particle.remove());
  }
}

async function verify() {
  const code = digits.map(field => field.value).join('');
  if (code.length !== 4 || card.dataset.state === 'checking') return;
  const currentAttempt = ++attempt;
  card.dataset.state = 'checking';
  status.textContent = 'Checking code…';
  digits.forEach(field => { field.disabled = true; });
  if (!reducedMotion.matches) {
    await Promise.allSettled(digits.map((field, index) => orbit(field, index).finished));
  }
  if (currentAttempt !== attempt) return;
  digits.forEach(field => field.getAnimations().forEach(animation => animation.cancel()));
  if (code === demoCode) {
    card.dataset.state = 'verified';
    title.textContent = 'Verified successfully';
    hint.textContent = 'Demo verification complete.';
    status.textContent = 'Code accepted.';
    celebrate();
    return;
  }
  reset();
  card.dataset.state = 'error';
  status.textContent = 'Incorrect code. Try 4545.';
}

function enter(raw, index) {
  const numbers = raw.replace(/[^0-9]/g, '');
  if (numbers.length === 4) index = 0;
  digits[index].value = '';
  const inserted = [...numbers].slice(0, digits.length - index);
  inserted.forEach((number, offset) => { digits[index + offset].value = number; });
  if (inserted.length) digits[Math.min(index + inserted.length, 3)].focus();
  verify();
}

digits.forEach((field, index) => {
  field.addEventListener('focus', () => field.select());
  field.addEventListener('input', () => enter(field.value, index));
  field.addEventListener('paste', event => {
    event.preventDefault();
    enter(event.clipboardData.getData('text'), index);
  });
  field.addEventListener('keydown', event => {
    if (event.key === 'Backspace' && !field.value && index > 0) {
      event.preventDefault();
      digits[index - 1].value = '';
      digits[index - 1].focus();
    }
    if (event.key === 'ArrowLeft' && index > 0) digits[index - 1].focus();
    if (event.key === 'ArrowRight' && index < 3) digits[index + 1].focus();
  });
});
document.querySelector('#reset').addEventListener('click', reset);
