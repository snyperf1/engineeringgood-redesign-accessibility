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

document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add('js');
  initA11yPanel();
  initMobileNav();
  initActiveNavFallback();
  setYear();
  initReveal();
});
