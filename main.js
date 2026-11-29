const page = document.documentElement;
const languageButton = document.querySelector('#language');
const themeButton = document.querySelector('#theme');
const description = document.querySelector('meta[name="description"]');
const themeColor = document.querySelector('meta[name="theme-color"]');
const translations = [...document.querySelectorAll('[data-en]')].map((element) => ({
  element,
  persian: [...element.childNodes].map((node) => node.cloneNode(true)),
  english: element.dataset.en,
}));
const metadata = {
  fa: {
    title: 'فاطمه ابراهیمی | طراح محصول',
    description: description.content,
    switchLabel: 'Switch to English',
    switchText: 'English',
    themeLabel: 'حالت تاریک',
  },
  en: {
    title: 'Fateme Ebrahimi | Product Designer',
    description: 'Fateme Ebrahimi, product and UX designer. From architecture to digital product design.',
    switchLabel: 'تغییر زبان به فارسی',
    switchText: 'فارسی',
    themeLabel: 'Dark mode',
  },
};

function setLanguage(language) {
  const english = language === 'en';
  const details = metadata[language];

  page.lang = language;
  page.dir = english ? 'ltr' : 'rtl';
  document.title = details.title;
  description.content = details.description;
  languageButton.lang = english ? 'fa' : 'en';
  languageButton.textContent = details.switchText;
  languageButton.setAttribute('aria-label', details.switchLabel);
  themeButton.setAttribute('aria-label', details.themeLabel);
  themeButton.title = details.themeLabel;

  for (const translation of translations) {
    const { element, persian, english: text } = translation;
    element.replaceChildren(...(english ? [text] : persian.map((node) => node.cloneNode(true))));
  }
}

const locationURL = new URL(window.location.href);
setLanguage(locationURL.searchParams.get('lang') === 'en' ? 'en' : 'fa');

function setTheme(theme) {
  const dark = theme === 'dark';
  page.dataset.theme = theme;
  themeButton.setAttribute('aria-pressed', String(dark));
  themeColor.content = dark ? '#171521' : '#ffffff';
}

let savedTheme;
try {
  savedTheme = window.localStorage.getItem('portfolio-theme');
} catch {
  // The switch still works if the browser blocks local storage.
}
setTheme(savedTheme === 'dark' ? 'dark' : 'light');

themeButton.addEventListener('click', () => {
  const theme = page.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try {
    window.localStorage.setItem('portfolio-theme', theme);
  } catch {
    // Keep the selected theme active for the current visit.
  }
});

languageButton.addEventListener('click', () => {
  const language = page.lang === 'fa' ? 'en' : 'fa';
  const url = new URL(window.location.href);
  if (language === 'en') {
    url.searchParams.set('lang', 'en');
  } else {
    url.searchParams.delete('lang');
  }
  setLanguage(language);
  // Some browsers restrict history updates when opening the HTML directly.
  try {
    window.history.replaceState(null, '', url);
  } catch {
    // The current language remains active for the life of the document.
  }
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
let scheduled = false;

function updateParallax() {
  if (scheduled) return;
  scheduled = true;

  requestAnimationFrame(() => {
    const top = hero.getBoundingClientRect().top;
    const offset = reduceMotion.matches ? 0 : Math.min(Math.max(-top, 0) * 0.18, 54);
    hero.style.setProperty('--hero-offset', `${offset}px`);
    scheduled = false;
  });
}

window.addEventListener('scroll', updateParallax, { passive: true });
reduceMotion.addEventListener('change', updateParallax);
updateParallax();

function typeOnEnter(element) {
  const text = element.textContent;
  const segmenter = new Intl.Segmenter(page.lang, { granularity: 'grapheme' });
  const characters = [...segmenter.segment(text)].map(({ segment }) => segment);
  const source = document.createElement('span');
  const display = document.createElement('span');
  source.className = 'typing-source';
  display.className = 'typing-display';
  display.setAttribute('aria-hidden', 'true');
  source.append(...element.childNodes);
  element.append(source, display);

  const duration = Math.min(1750, 440 + characters.length * 27);
  const start = performance.now();
  let shown = 0;

  function typeFrame(now) {
    // A language change replaces both spans with the translated text.
    if (source.parentNode !== element) return;
    const progress = (now - start) / duration;
    if (progress >= 1 || reduceMotion.matches) {
      display.remove();
      source.replaceWith(...source.childNodes);
      return;
    }
    const count = Math.max(1, Math.floor(progress * characters.length));
    if (count !== shown) {
      display.textContent = characters.slice(0, count).join('');
      shown = count;
    }
    requestAnimationFrame(typeFrame);
  }

  typeFrame(start);
}

if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (reduceMotion.matches) continue;

      target.animate(
        [{ opacity: 0.6, translate: '0 14px' }, { opacity: 1, translate: '0 0' }],
        { duration: 420, easing: 'cubic-bezier(.2,.65,.28,1)' },
      );
    }
  }, { threshold: 0.2 });

  for (const element of document.querySelectorAll('.job, .education-card, .product')) {
    observer.observe(element);
  }

  const planes = document.querySelectorAll('.paper-plane, .product-plane');
  const flightObserver = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      flightObserver.unobserve(target);
      target.classList.remove('plane-pending');
      if (!reduceMotion.matches) target.classList.add('plane-arriving');
    }
  }, { threshold: 0.65 });

  for (const plane of planes) {
    plane.classList.add('plane-pending');
    flightObserver.observe(plane);
  }

  if (typeof Intl.Segmenter === 'function') {
    const typingObserver = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        typingObserver.unobserve(target);
        if (!reduceMotion.matches) typeOnEnter(target);
      }
    });

    for (const element of document.querySelectorAll('[data-scroll-type]')) {
      typingObserver.observe(element);
    }
  }
}
