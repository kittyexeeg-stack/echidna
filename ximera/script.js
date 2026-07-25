/* ═══════════ Ximera Reviews — интерактив и анимации ═══════════ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ─── 1. Канвас-фон: желейные точки в «космосе», отталкиваются от курсора ─── */
(function bgField() {
  if (reduceMotion) return;
  const cv = document.getElementById('bg');
  const ctx = cv.getContext('2d');
  let w, h, dots = [];
  const mouse = { x: -999, y: -999 };

  function resize() {
    w = cv.width = innerWidth;
    h = cv.height = innerHeight;
    const count = Math.min(90, Math.floor((w * h) / 20000));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.2 + 1.2,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      ox: 0, oy: 0,
    }));
  }
  resize();
  addEventListener('resize', resize);
  addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });

  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      // дрейф в пространстве
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0) d.x = w; if (d.x > w) d.x = 0;
      if (d.y < 0) d.y = h; if (d.y > h) d.y = 0;

      // желе: смещение от курсора с упругим возвратом
      const dx = d.x - mouse.x, dy = d.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      const R = 150;
      if (dist < R) {
        const force = (1 - dist / R) * 14;
        d.ox += (dx / (dist || 1)) * force * 0.15;
        d.oy += (dy / (dist || 1)) * force * 0.15;
      }
      d.ox *= 0.88; d.oy *= 0.88; // возврат как желе

      const px = d.x + d.ox, py = d.y + d.oy;
      const glow = dist < R ? 1 : 0.5;
      ctx.beginPath();
      ctx.arc(px, py, d.r + (dist < R ? 1.2 : 0), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,${40 + glow * 30},${48 + glow * 30},${0.35 + glow * 0.4})`;
      ctx.shadowBlur = dist < R ? 14 : 6;
      ctx.shadowColor = 'rgba(255,43,52,.8)';
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
  frame();
})();

/* ─── 2. Свечение за курсором ─── */
(function cursorGlow() {
  if (reduceMotion) return;
  const g = document.getElementById('cursor-glow');
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
  addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; });
  (function loop() {
    x += (tx - x) * 0.18; y += (ty - y) * 0.18;
    g.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  })();
})();

/* ─── 3. 3D-тилт блоков от курсора + подсветка ─── */
document.querySelectorAll('[data-tilt]').forEach(el => {
  const strength = 10;
  el.addEventListener('mousemove', e => {
    if (reduceMotion) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transform =
      `perspective(800px) rotateY(${(px - 0.5) * strength}deg) rotateX(${(0.5 - py) * strength}deg) translateY(-4px)`;
    el.style.setProperty('--mx', px * 100 + '%');
    el.style.setProperty('--my', py * 100 + '%');
  });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; });
});

/* ─── 4. Магнитные кнопки ─── */
document.querySelectorAll('[data-magnetic]').forEach(btn => {
  btn.addEventListener('mousemove', e => {
    if (reduceMotion) return;
    const r = btn.getBoundingClientRect();
    const mx = e.clientX - r.left - r.width / 2;
    const my = e.clientY - r.top - r.height / 2;
    btn.style.transform = `translate(${mx * 0.18}px, ${my * 0.28}px)`;
  });
  btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
});

/* ─── 5. Появление при скролле ─── */
const io = new IntersectionObserver((entries) => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* ─── 6. Счётчики статистики ─── */
function animateCount(el, target) {
  const dur = 1100, start = performance.now(), from = 0;
  function step(t) {
    const p = Math.min(1, (t - start) / dur);
    el.textContent = Math.floor(from + (target - from) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// Адрес бэкенда. Пусто = тот же сайт (локальный запуск). На GitHub Pages
// задаётся через window.XIMERA_API в index.html (адрес туннеля к твоему ПК).
const API_BASE = (window.XIMERA_API || '').replace(/\/$/, '');

async function loadStats() {
  try {
    const s = await (await fetch(API_BASE + '/api/stats')).json();
    animateCount(document.getElementById('st-orders'), s.orders);
    animateCount(document.getElementById('st-reviews'), s.reviews);
    animateCount(document.getElementById('st-workers'), s.workers);
  } catch (e) {
    // Бэкенда нет (сайт на GitHub Pages) — прячем счётчики
    const st = document.querySelector('.stats');
    if (st) st.style.display = 'none';
  }
}
loadStats();

// Telegram-бот для приёма заказов (когда сайт без бэкенда)
const BOT_USERNAME = 'ximerajob_bot';
const BOT_URL = 'https://t.me/' + BOT_USERNAME + '?start=order';

function orderToText(p) {
  return `📢 Заказ отзывов\n` +
    `Компания: ${p.company}\n` +
    `Сфера: ${p.sphere}\n` +
    `Площадка: ${p.platform}\n` +
    `Адрес: ${p.address}\n` +
    `Город: ${p.city}\n` +
    `Отзывов сейчас: ${p.review_count}\n` +
    `Нужно отзывов: ${p.quantity}\n` +
    `О чём писать: ${p.description}\n` +
    `Контакт: ${p.contact}`;
}

/* ─── 7. Салют из звёзд при отправке ─── */
function celebrate() {
  const layer = document.getElementById('fx-layer');
  // Пять звёзд по бокам (слева и справа)
  ['12%', '88%'].forEach(side => {
    const box = document.createElement('div');
    box.className = 'fx-side';
    box.textContent = '★★★★★';
    box.style.left = side;
    box.style.transform = 'translate(-50%,-50%)';
    layer.appendChild(box);
    setTimeout(() => box.remove(), 1700);
  });
  // Разлетающиеся звёзды
  for (let i = 0; i < 28; i++) {
    const s = document.createElement('div');
    s.className = 'fx-star';
    s.textContent = '★';
    s.style.left = (10 + Math.random() * 80) + 'vw';
    s.style.top = (30 + Math.random() * 45) + 'vh';
    s.style.fontSize = (18 + Math.random() * 30) + 'px';
    s.style.animationDelay = (Math.random() * 0.4) + 's';
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1500);
  }
}

/* ─── 8. Отправка формы ─── */
const form = document.getElementById('order-form');
const msg = document.getElementById('form-msg');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = form.querySelector('.submit-btn');
  const label = btn.querySelector('.btn-label');
  const fd = new FormData(form);

  const payload = {
    company: fd.get('company').trim(),
    sphere: (fd.get('sphere') || '').trim(),
    platform: fd.get('platform'),
    address: (fd.get('address') || '').trim(),
    city: fd.get('city').trim(),
    review_count: parseInt(fd.get('review_count')) || 0,
    quantity: parseInt(fd.get('quantity')) || 1,
    description: fd.get('description').trim(),
    contact: fd.get('contact').trim(),
  };

  msg.className = 'form-msg';
  msg.textContent = '';
  btn.disabled = true;
  label.textContent = 'Отправляем...';

  let handled = false;
  try {
    const res = await fetch(API_BASE + '/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.ok) {
        msg.className = 'form-msg ok';
        msg.textContent = `✅ Заказ #${data.id} принят! Исполнители уже видят его в боте.`;
        form.reset();
        loadStats();
        celebrate();
        handled = true;
      }
    }
  } catch (e) { /* бэкенд недоступен — уходим в Telegram ниже */ }

  if (!handled) {
    // Бэкенд недоступен (сайт открыт без запущенного сервера)
    msg.className = 'form-msg err';
    msg.innerHTML = '⚠️ Сервер приёма заказов сейчас офлайн. Заказы принимаются, ' +
      'когда запущено приложение Ximera. Попробуйте позже.';
  }
  btn.disabled = false;
  label.textContent = '✍️ Отправить заказ';
});
