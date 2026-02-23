const A11Y_KEY = 'eg-redesign-a11y';
const defaults = {
  largeText: false,
  highContrast: false,
  reduceMotion: false,
  dyslexia: false,
  underline: false,
  focusRing: true,
};

function readPrefs() {
  try {
    const raw = localStorage.getItem(A11Y_KEY);
    if (!raw) return { ...defaults };
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return { ...defaults };
  }
}

function writePrefs(prefs) {
  try {
    localStorage.setItem(A11Y_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage failures
  }
}

function applyPrefs(prefs) {
  const body = document.body;
  body.classList.toggle('a11y-large-text', prefs.largeText);
  body.classList.toggle('a11y-high-contrast', prefs.highContrast);
  body.classList.toggle('a11y-reduce-motion', prefs.reduceMotion);
  body.classList.toggle('a11y-dyslexia', prefs.dyslexia);
  body.classList.toggle('a11y-underline', prefs.underline);
  body.classList.toggle('a11y-focus-ring', prefs.focusRing);
}

function initA11yPanel() {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <button class="a11y-tab" type="button" aria-expanded="false" aria-controls="a11y-panel">
      <span class="dot" aria-hidden="true"></span>
      Accessibility
    </button>
    <section class="a11y-panel" id="a11y-panel" hidden aria-labelledby="a11y-title">
      <h2 id="a11y-title">Accessibility tools</h2>
      <p>Adjust readability and motion settings. Preferences are saved on this device.</p>
      <div class="a11y-grid">
        ${[
          ['largeText', 'Larger text', 'Increases overall text size across the site.'],
          ['highContrast', 'Higher contrast', 'Boosts borders and text contrast for clarity.'],
          ['reduceMotion', 'Reduce motion', 'Disables page animations and smooth scrolling.'],
          ['dyslexia', 'Readable font mode', 'Switches to Atkinson Hyperlegible for readability.'],
          ['underline', 'Underline links', 'Makes links easier to identify in content blocks.'],
          ['focusRing', 'Strong focus outline', 'Shows a clearer keyboard focus ring.'],
        ]
          .map(
            ([key, title, desc]) => `
            <label class="a11y-option">
              <input type="checkbox" data-pref="${key}" />
              <span>
                <strong>${title}</strong>
                <span>${desc}</span>
              </span>
            </label>`,
          )
          .join('')}
      </div>
      <div class="a11y-actions">
        <button type="button" data-a11y-reset>Reset</button>
        <button type="button" class="primary" data-a11y-close>Close</button>
      </div>
    </section>
  `;

  document.body.append(wrapper);
  const trigger = wrapper.querySelector('.a11y-tab');
  const panel = wrapper.querySelector('.a11y-panel');
  const closeBtn = wrapper.querySelector('[data-a11y-close]');
  const resetBtn = wrapper.querySelector('[data-a11y-reset]');
  const checkboxes = Array.from(wrapper.querySelectorAll('input[data-pref]'));

  let prefs = readPrefs();
  applyPrefs(prefs);

  function syncUI() {
    checkboxes.forEach((box) => {
      box.checked = Boolean(prefs[box.dataset.pref]);
    });
  }

  function openPanel() {
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    const first = checkboxes[0];
    first?.focus();
  }

  function closePanel() {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }

  syncUI();

  trigger.addEventListener('click', () => {
    if (panel.hidden) openPanel();
    else closePanel();
  });

  closeBtn.addEventListener('click', closePanel);
  resetBtn.addEventListener('click', () => {
    prefs = { ...defaults };
    applyPrefs(prefs);
    writePrefs(prefs);
    syncUI();
  });

  checkboxes.forEach((box) => {
    box.addEventListener('change', () => {
      prefs = { ...prefs, [box.dataset.pref]: box.checked };
      applyPrefs(prefs);
      writePrefs(prefs);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      closePanel();
    }
  });

  document.addEventListener('click', (event) => {
    if (panel.hidden) return;
    if (panel.contains(event.target) || trigger.contains(event.target)) return;
    closePanel();
  });
}

function initMobileNav() {
  const toggle = document.querySelector('[data-nav-toggle]');
  const nav = document.querySelector('[data-nav]');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function initReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16 },
  );

  elements.forEach((el) => observer.observe(el));
}

function initActiveNavFallback() {
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.main-nav a[data-page]').forEach((a) => {
    if (a.dataset.page === path) a.setAttribute('aria-current', 'page');
  });
}

function setYear() {
  const node = document.querySelector('[data-year]');
  if (node) node.textContent = String(new Date().getFullYear());
}

function hashString(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function buildImageFallbackDataUri(seedValue, kind = 'photo') {
  const seed = hashString(String(seedValue || 'eg-image'));
  const width = kind === 'logo' ? 900 : 1200;
  const height = kind === 'logo' ? 360 : 800;
  const palettes =
    kind === 'logo'
      ? [
          ['#eef6f4', '#dfecea', '#0a7b6b'],
          ['#f3f4f8', '#e1e5f0', '#1f5bd8'],
          ['#f7f1e8', '#ece1d1', '#c96c2f'],
        ]
      : [
          ['#dbe7e8', '#c9dadd', '#0a7b6b'],
          ['#dfe4ef', '#cad5ea', '#1f5bd8'],
          ['#efe4d9', '#e5d3c2', '#c96c2f'],
          ['#e2ece5', '#cfdfd4', '#2f7d5c'],
        ];
  const [bg1, bg2, accent] = palettes[seed % palettes.length];
  const stripeOffset = 22 + (seed % 60);
  const circleX = Math.round(width * (0.18 + ((seed % 37) / 100)));
  const circleY = Math.round(height * (0.22 + ((seed % 23) / 100)));
  const circleR = kind === 'logo' ? 90 : 150;
  const ringX = Math.round(width * (0.78 - ((seed % 19) / 120)));
  const ringY = Math.round(height * (0.66 + ((seed % 13) / 140)));
  const ringR = kind === 'logo' ? 120 : 180;
  const iconSize = kind === 'logo' ? 110 : 150;
  const iconX = Math.round((width - iconSize) / 2);
  const iconY = Math.round((height - iconSize) / 2);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
        <pattern id="p" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="translate(${stripeOffset} ${stripeOffset}) rotate(12)">
          <rect width="56" height="56" fill="none"/>
          <path d="M0 28H56" stroke="${accent}" stroke-opacity="0.07" stroke-width="6"/>
        </pattern>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#g)"/>
      <rect width="${width}" height="${height}" fill="url(#p)"/>
      <circle cx="${circleX}" cy="${circleY}" r="${circleR}" fill="${accent}" opacity="0.14"/>
      <circle cx="${ringX}" cy="${ringY}" r="${ringR}" fill="none" stroke="${accent}" stroke-opacity="0.18" stroke-width="${kind === 'logo' ? 22 : 30}"/>
      <rect x="${iconX}" y="${iconY}" width="${iconSize}" height="${iconSize}" rx="${kind === 'logo' ? 26 : 30}" fill="#ffffff" fill-opacity="0.72" stroke="${accent}" stroke-opacity="0.25" stroke-width="4"/>
      <path d="M${Math.round(iconX + iconSize * 0.18)} ${Math.round(iconY + iconSize * 0.72)} L${Math.round(iconX + iconSize * 0.42)} ${Math.round(iconY + iconSize * 0.48)} L${Math.round(iconX + iconSize * 0.58)} ${Math.round(iconY + iconSize * 0.62)} L${Math.round(iconX + iconSize * 0.82)} ${Math.round(iconY + iconSize * 0.34)}" fill="none" stroke="${accent}" stroke-width="${kind === 'logo' ? 9 : 11}" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
      <circle cx="${Math.round(iconX + iconSize * 0.33)}" cy="${Math.round(iconY + iconSize * 0.33)}" r="${kind === 'logo' ? 11 : 14}" fill="${accent}" opacity="0.75"/>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function applyFallbackImage(img) {
  if (!img || img.dataset.egFallbackApplied === '1') return;
  const src = img.getAttribute('src') || '';
  if (!/engineeringgood\.org/.test(src)) return;

  const isLogo = /logo/i.test(img.alt || '') || img.closest('.logo-tile') || img.closest('.footer-brand');
  img.dataset.egFallbackApplied = '1';
  img.dataset.originalSrc = src;
  img.classList.add('eg-fallback-image');
  if (isLogo) img.classList.add('eg-fallback-logo');

  img.src = buildImageFallbackDataUri(src || img.alt || 'Engineering Good image', isLogo ? 'logo' : 'photo');
}

function initImageFallbacks() {
  const images = Array.from(document.querySelectorAll('img'));
  const sweep = () => {
    images.forEach((img) => {
      if (img.dataset.egFallbackApplied === '1') return;
      const src = img.getAttribute('src') || '';
      if (!/engineeringgood\.org/.test(src)) return;
      if (img.complete && img.naturalWidth === 0) applyFallbackImage(img);
    });
  };

  images.forEach((img) => {
    const src = img.getAttribute('src') || '';
    if (!/engineeringgood\.org/.test(src)) return;
    img.addEventListener('error', () => applyFallbackImage(img), { once: true });
    if (img.complete && img.naturalWidth === 0) {
      applyFallbackImage(img);
    }
  });

  // Some browsers delay error reporting; sweep repeatedly for a few seconds.
  [250, 800, 1600, 2600, 4200, 6500].forEach((delay) => {
    window.setTimeout(sweep, delay);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('js');
  initImageFallbacks();
  initA11yPanel();
  initMobileNav();
  initActiveNavFallback();
  setYear();
  initReveal();
});
