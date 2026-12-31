const $ = id => document.getElementById(id);
const canvas = $('sky'), ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const colors = ['#ffb000', '#ff3d8b', '#2ee6c8', '#fff7ea'];
let sparks = [];

function resize() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
addEventListener('resize', resize);
resize();

function firework(x = Math.random() * canvas.width, y = Math.random() * canvas.height * .6) {
  const color = colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * 5 + 1;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color });
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  sparks = sparks.filter(p => p.life > 0);
  for (const p of sparks) {
    p.x += p.vx; p.y += p.vy;
    p.vx *= .97; p.vy = p.vy * .97 + .06;
    p.life -= .013;
    ctx.globalAlpha = Math.max(p.life, 0);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  requestAnimationFrame(draw);
}
draw();

// Lanterns: small ones on tap, big one for wishes
function lantern(x = Math.random() * innerWidth, text = '') {
  if (!text && document.querySelectorAll('.lantern').length > 30) return;
  const el = document.createElement('div');
  const w = text ? 130 : 35 + Math.random() * 35;
  el.className = 'lantern';
  el.style.setProperty('--w', w + 'px');
  el.style.left = Math.min(Math.max(x - w / 2, 0), innerWidth - w) + 'px';
  el.style.animationDuration = 8 + Math.random() * 6 + 's';
  el.textContent = text; // textContent blocks XSS
  el.onanimationend = () => el.remove();
  $('lanterns').append(el);
}
const show = n => {
  for (let i = 0; i < n; i++)
    setTimeout(() => { firework(); lantern(); lantern(); }, i * 250);
};

// Every tap: firework plus lantern. First tap: full show.
let opened = false;
addEventListener('click', e => {
  if (e.target.closest('input')) return;
  if (!opened) { opened = true; show(12); return; }
  const keyboard = e.detail === 0;
  firework(keyboard ? undefined : e.clientX, keyboard ? undefined : e.clientY);
  lantern(keyboard ? undefined : e.clientX);
});

// Invite scenes
const scenes = [...document.querySelectorAll('.scene')];
let current = 0;
function go(i) {
  scenes[current].classList.remove('on');
  scenes[current = i].classList.add('on');
  scrollTo(0, 0);
}
document.querySelectorAll('.next').forEach(b => b.onclick = () => go(current + 1));

const words = ['You', 'are', 'so', 'special'];
function makeBalloons() {
  let count = 0;
  $('popped').hidden = true;
  $('balloons').replaceChildren(...words.map((word, i) => {
    const b = document.createElement('button');
    b.className = 'balloon';
    b.style.background = colors[i];
    b.setAttribute('aria-label', 'Pop balloon ' + (i + 1));
    b.onclick = () => {
      if (b.classList.contains('done')) return;
      b.classList.add('done');
      b.textContent = word;
      if (++count === words.length) { $('popped').hidden = false; show(4); }
    };
    return b;
  }));
}
makeBalloons();

$('envelope').onclick = () => {
  $('envelope').hidden = true;
  $('letter').hidden = $('read').hidden = false;
  show(3);
};
$('replay').onclick = () => {
  makeBalloons();
  $('envelope').hidden = false;
  $('letter').hidden = $('read').hidden = true;
  go(0);
};

// Shared link greeting: ?from=Name
const params = new URLSearchParams(location.search);
const from = params.get('from'), to = params.get('to');
if (to) {
  $('hello').textContent = `${to}, you have an invitation`;
  $('dear').textContent = `Dear ${to},`;
}
const target = new Date(2027, 0, 1).getTime(); // visitor's local midnight
let party;

function tick() {
  const left = Math.max(target - Date.now(), 0);
  const t = Math.ceil(left / 1000);
  const parts = { d: t / 86400, h: t / 3600 % 24, m: t / 60 % 60, s: t % 60 };
  for (const [id, v] of Object.entries(parts))
    $(id).textContent = String(Math.floor(v)).padStart(2, '0');

  const word = left ? 'Counting down to' : 'Happy New Year';
  $('greet').textContent = from ? `${from} wishes you: ${word}` : word;
  $('timer').hidden = !left;
  if (!left && !party) {
    show(10);
    party = calm ? true : setInterval(firework, 900);
  }
}
tick();
setInterval(tick, 250);

$('wishForm').onsubmit = e => {
  e.preventDefault();
  lantern(innerWidth / 2, $('wish').value);
  e.target.reset();
};

$('shareForm').onsubmit = async e => {
  e.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set('to', $('to').value.trim());
  url.searchParams.set('from', $('name').value.trim());
  try {
    await navigator.clipboard.writeText(url.href);
    $('status').textContent = 'Link copied.';
  } catch {
    $('status').textContent = url.href;
  }
};
