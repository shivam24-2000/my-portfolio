// Styles are linked from index.html so they load before first paint.
const root = document.documentElement;
root.classList.add('js');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Theme toggle ────────────────────────────────────────────────────────────
const themeBtn = document.getElementById('theme-toggle');
const applyTheme = (next) => {
  root.setAttribute('data-theme', next);
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', next === 'dark' ? '#141517' : '#f5f4f0');
  try { localStorage.setItem('theme', next); } catch { /* storage unavailable */ }
};

themeBtn?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  if (prefersReducedMotion) { applyTheme(next); return; }

  // Preferred: the new theme spreads out in a circle from the toggle button.
  if (document.startViewTransition) {
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => applyTheme(next));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => {});
    return;
  }

  // Fallback: gentle cross-fade.
  root.classList.add('theme-transition');
  clearTimeout(themeBtn._t);
  themeBtn._t = setTimeout(() => root.classList.remove('theme-transition'), 400);
  applyTheme(next);
});

// ── Nav: border on scroll, mobile menu, active section ──────────────────────
const nav = document.getElementById('nav');
const onScroll = () => nav?.classList.toggle('scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const menuBtn = document.getElementById('menu-btn');
const navLinks = document.getElementById('nav-links');
const setMenu = (open) => {
  navLinks?.classList.toggle('open', open);
  menuBtn?.setAttribute('aria-expanded', String(open));
  menuBtn?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  const icon = menuBtn?.querySelector('i');
  if (icon) icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
};
menuBtn?.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
navLinks?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const links = [...document.querySelectorAll('.nav-links a')];
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const id = `#${entry.target.id}`;
    links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === id));
  });
}, { rootMargin: '-40% 0px -55% 0px' });
document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));

// ── Reveal on scroll (+ count-up for impact KPIs) ───────────────────────────
function countUp(el) {
  const target = parseFloat(el.dataset.count);
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  if (prefersReducedMotion || Number.isNaN(target)) return;
  const duration = 1200;
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    // By default values like 99.95 count only the last stretch so they read as "climbing to" an SLA;
    // data-from overrides the starting point. data-final sets the exact resting text.
    const from = el.dataset.from !== undefined ? parseFloat(el.dataset.from) : (target > 50 ? target - 5 : 0);
    el.textContent = (from + (target - from) * eased).toFixed(decimals);
    if (p < 1) requestAnimationFrame(tick);
    else if (el.dataset.final !== undefined) el.textContent = el.dataset.final;
  };
  requestAnimationFrame(tick);
}

const revealObserver = new IntersectionObserver((entries, obs) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    entry.target.querySelectorAll('[data-count]').forEach(countUp);
    obs.unobserve(entry.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach((el) => {
  // light stagger for siblings in the same grid
  const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains('reveal')) : [];
  const idx = siblings.indexOf(el);
  if (idx > 0) el.style.transitionDelay = `${Math.min(idx * 70, 280)}ms`;
  revealObserver.observe(el);
});

// ── Copy email ──────────────────────────────────────────────────────────────
const toast = document.getElementById('toast');
let toastTimer;
const showToast = (msg) => {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
};

const copyBtn = document.getElementById('copy-email');
copyBtn?.addEventListener('click', async () => {
  const email = copyBtn.dataset.email;
  try {
    await navigator.clipboard.writeText(email);
    showToast('Email copied to clipboard');
    // Brief "copied" state: icon swaps to a check with a small pop.
    const icon = copyBtn.querySelector('i');
    if (icon) icon.className = 'fa-solid fa-check';
    copyBtn.classList.remove('copied');
    void copyBtn.offsetWidth; // restart the animation on repeat clicks
    copyBtn.classList.add('copied');
    clearTimeout(copyBtn._t);
    copyBtn._t = setTimeout(() => {
      copyBtn.classList.remove('copied');
      if (icon) icon.className = 'fa-regular fa-copy';
    }, 1800);
  } catch {
    window.location.href = `mailto:${email}`;
  }
});

// ── Footer year ─────────────────────────────────────────────────────────────
const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());

// ════════════════════════════════════════════════════════════════════════════
// Motion & graphics layer (all decorative; skipped under reduced motion)
// ════════════════════════════════════════════════════════════════════════════

// ── Headlines: split into words for a staggered build-in ────────────────────
// The hero title animates on load; section titles animate when their header is revealed.
function splitWords(el) {
  let i = 0;
  const wrap = () => {
    const span = document.createElement('span');
    span.className = 'w';
    span.style.setProperty('--i', String(i++));
    return span;
  };
  [...el.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = wrap(); w.textContent = part; frag.appendChild(w);
      });
      node.replaceWith(frag);
    } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
      const w = wrap(); node.replaceWith(w); w.appendChild(node);
    }
  });
}
if (!prefersReducedMotion) {
  document.querySelectorAll('.hero-title, .section-title').forEach(splitWords);
}

// ── Marquee: duplicate each row once so the loop is seamless ────────────────
document.querySelectorAll('.marquee-track').forEach((track) => {
  [...track.children].forEach((item) => {
    const clone = item.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });
});

// ── SVG diagrams: freeze SMIL packets under reduced motion ──────────────────
if (prefersReducedMotion) {
  document.querySelectorAll('svg.arch').forEach((svg) => svg.pauseAnimations?.());
  document.querySelectorAll('.arch-packets').forEach((g) => g.remove());
}

// ── Pointer effects: card spotlight + tilt, magnetic buttons ────────────────
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const MAX_TILT = 3; // degrees
  document.querySelectorAll('.spot').forEach((card) => {
    const tilt = !prefersReducedMotion && !card.classList.contains('project-featured');
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      card.style.setProperty('--mx', `${px}px`);
      card.style.setProperty('--my', `${py}px`);
      if (tilt) {
        card.style.setProperty('--ry', `${((px / r.width) - 0.5) * 2 * MAX_TILT}deg`);
        card.style.setProperty('--rx', `${(0.5 - (py / r.height)) * 2 * MAX_TILT}deg`);
      }
    });
    if (tilt) {
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    }
  });

  if (!prefersReducedMotion) {
    const PULL = 0.28; const MAX = 8; // px
    document.querySelectorAll('.btn-primary, .btn-ghost.btn-lg, .icon-btn').forEach((btn) => {
      btn.classList.add('magnetic');
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = Math.max(-MAX, Math.min(MAX, (e.clientX - (r.left + r.width / 2)) * PULL));
        const dy = Math.max(-MAX, Math.min(MAX, (e.clientY - (r.top + r.height / 2)) * PULL));
        btn.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
    });
  }
}

// ── Scroll-linked: progress bar + timeline fill ─────────────────────────────
const progress = document.getElementById('scroll-progress');
const timeline = document.querySelector('.timeline');
const tlItems = [...document.querySelectorAll('.tl-item')];
let ticking = false;
function onScrollFrame() {
  ticking = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress?.style.setProperty('--p', String(max > 0 ? window.scrollY / max : 0));

  if (timeline && !prefersReducedMotion) {
    const r = timeline.getBoundingClientRect();
    const anchor = window.innerHeight * 0.6;
    const t = Math.min(1, Math.max(0, (anchor - r.top) / r.height));
    timeline.style.setProperty('--tl', t.toFixed(4));
    tlItems.forEach((item) => {
      item.classList.toggle('passed', item.getBoundingClientRect().top + 10 < anchor);
    });
  }
}
window.addEventListener('scroll', () => {
  if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); }
}, { passive: true });
onScrollFrame();
