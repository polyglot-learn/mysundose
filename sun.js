import { hours, path } from './day.js';

const $ = (id) => document.getElementById(id);
const dome = $('dome'), sun = $('sun'), slider = $('time'), sky = $('sky');
const FIRST = hours[0].hour, LAST = hours.at(-1).hour;

// Sky top, sky at the horizon, text colour; one row per hour from 5 am.
const NIGHT = '#f0ece4', DAY = '#0f1023';
const skies = [
  ['#10112a', '#4b3b6e', NIGHT],
  ['#97a9df', '#ffc79c', DAY],
  ['#8dbbe8', '#ffe0b8', DAY],
  ['#7dbdec', '#e2f1f6', DAY],
  ...Array(8).fill(['#6ab6ec', '#d2ecf8', DAY]),
  ['#7db8ea', '#fbe7c4', DAY],
  ['#93afe2', '#ffcf9d', DAY],
  ['#9c9ad6', '#ffb18a', DAY],
  ['#10112a', '#5a3a66', NIGHT],
];

const x = (hour) => ((hour - FIRST) / (LAST - FIRST)) * 100;
const y = (height) => 100 - height * 100;
const clock = (h) => (h === 12 ? 'Noon' : h < 12 ? `${h} am` : `${h - 12} pm`);
const mins = (m) => (m < 10 ? String(m) : String(Math.floor(m)));

let skin = 2;

function show(hour) {
  const i = hour - FIRST;
  const { uv, height, skin: bySkin } = hours[i];
  const r = bySkin[skin];
  const [top, low, ink] = skies[i];
  sky.style.setProperty('--sky-top', top);
  sky.style.setProperty('--sky-low', low);
  sky.style.setProperty('--sky-ink', ink);
  sun.style.left = `${x(hour)}%`;
  sun.style.top = `${y(height)}%`;
  slider.value = hour;
  $('clock').textContent = `${clock(hour)}, UV index ${uv.toFixed(1)}`;
  $('burn').classList.toggle('off', !r);

  let said;
  if (!r) {
    const dark = height <= 0;
    $('minutes').textContent = !dark ? 'Too low' : hour < 12 ? 'Not yet' : 'All done';
    $('yield').textContent = dark
      ? 'The sun is below the horizon'
      : 'The sun is too low for skin to make vitamin\u00a0D';
    $('burn-text').textContent = 'No suggested time at this hour.';
    said = $('yield').textContent;
  } else {
    const limit = Math.min(60, r.burn / 2);
    $('minutes').textContent = `${mins(r.min)} minutes`;
    $('yield').textContent = r.cap
      ? `for about ${r.iu} IU, the most it would suggest`
      : `for about ${r.iu.toLocaleString('en-US')} IU of vitamin\u00a0D`;
    $('fill').style.width = `${(r.min / r.burn) * 100}%`;
    $('burn').style.setProperty('--half', `${(limit / r.burn) * 100}%`);
    $('burn-text').textContent = `Estimated burn time is ${mins(r.burn)} minutes. The most the app would ever suggest is ${mins(Math.floor(limit * 10) / 10)}.`;
    said = `${$('minutes').textContent} ${$('yield').textContent}`;
  }
  slider.setAttribute('aria-valuetext', `${clock(hour)}. ${said}`);
}

const svg = $('path');
svg.setAttribute('viewBox', '0 0 100 100');
svg.firstElementChild.setAttribute('d', 'M' + path.map(([h, height]) => `${x(h).toFixed(2)} ${y(height).toFixed(2)}`).join('L'));

// One sunrise on load, stopped by the first touch.
let hour = 10, rising;
const go = (h) => { hour = Math.max(FIRST, Math.min(LAST, h)); show(hour); };
const take = () => { clearInterval(rising); };
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !location.hash) {
  go(FIRST);
  rising = setInterval(() => { if (hour >= 10) take(); else go(hour + 1); }, 300);
} else go(10);

slider.addEventListener('input', () => { take(); go(+slider.value); });
$('skin').addEventListener('change', (e) => { take(); skin = +e.target.value; show(hour); });
sun.addEventListener('pointerdown', (e) => { take(); sun.setPointerCapture(e.pointerId); sun.classList.add('held'); e.preventDefault(); });
sun.addEventListener('pointermove', (e) => {
  if (!sun.classList.contains('held')) return;
  const box = dome.getBoundingClientRect();
  const h = Math.round(FIRST + ((e.clientX - box.left) / box.width) * (LAST - FIRST));
  if (h !== hour) go(h);
});
for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) sun.addEventListener(end, () => sun.classList.remove('held'));
