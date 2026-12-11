(() => {
  'use strict';

  const words = {
    en: {
      brand: 'RB Liquid Glass, by Rafael Bourim',
      index: 'INTERFACE STUDY · 01',
      repo: 'GitHub repository',
      languages: 'Language',
      meta: 'RAFAEL BOURIM / OPTICS STUDY',
      intro: 'Clear surfaces with computed rounded-edge displacement.',
      bevel: 'Optical bevel',
      description: 'Fine lines behind the glass shift at the rim and magnify through its center.',
      strength: 'Glass strength',
      zero: 'Off',
      strong: 'Strong',
      compare: 'Compare without glass',
      restore: 'Restore glass',
      seo: 'An interactive study in optical glass by Rafael Bourim.',
    },
    pt: {
      brand: 'RB Liquid Glass, de Rafael Bourim',
      index: 'ESTUDO DE INTERFACE · 01',
      repo: 'Repositório no GitHub',
      languages: 'Idioma',
      meta: 'RAFAEL BOURIM / ESTUDO DE ÓPTICA',
      intro: 'Superfícies transparentes que desviam a luz nas bordas arredondadas.',
      bevel: 'Bisel óptico',
      description: 'As linhas ao fundo se curvam nas bordas e aparecem ampliadas no centro do vidro.',
      strength: 'Força do vidro',
      zero: 'Desligado',
      strong: 'Intenso',
      compare: 'Comparar sem vidro',
      restore: 'Restaurar vidro',
      seo: 'Um estudo interativo sobre a óptica do vidro, por Rafael Bourim.',
    },
  };

  const field = document.querySelector('.field');
  const panel = document.querySelector('.panel');
  const slider = document.querySelector('#strength');
  const value = document.querySelector('#value');
  const compare = document.querySelector('#compare');
  const languageButtons = document.querySelectorAll('[data-language]');
  const languageKey = 'rb-glass-language';
  const baselineStrength = 85;

  let language = navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
  let bypass = false;
  let renderer = null;
  let timer = null;

  try {
    const saved = localStorage.getItem(languageKey);
    if (saved && Object.hasOwn(words, saved)) language = saved;
  } catch {
    // Storage may not be available when the demo is opened as a local file.
  }

  for (let i = 0; i < 110; i += 1) {
    const star = document.createElement('i');
    const size = `${0.8 + i % 4 * 0.6}px`;
    Object.assign(star.style, {
      left: `${i * 37.71 % 100}%`,
      top: `${i * 23.13 % 100}%`,
      width: size,
      height: size,
      opacity: 0.2 + i % 5 * 0.15,
      animationDelay: `-${i % 7}s`,
    });
    field.append(star);
  }

  function updateCompare() {
    compare.setAttribute('aria-pressed', String(bypass));
    compare.textContent = words[language][bypass ? 'restore' : 'compare'];
  }

  function translate() {
    const strings = words[language];
    document.documentElement.lang = language === 'pt' ? 'pt-BR' : 'en';
    for (const node of document.querySelectorAll('[data-i18n]')) {
      node.textContent = strings[node.dataset.i18n];
    }
    for (const node of document.querySelectorAll('[data-i18n-aria]')) {
      node.setAttribute('aria-label', strings[node.dataset.i18nAria]);
    }
    document.querySelector('meta[name="description"]').content = strings.seo;
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    }
    updateCompare();
  }

  function updateMeter() {
    const percentage = `${Math.round(Number(slider.value) / Number(slider.max) * 100)}%`;
    value.value = percentage;
    slider.setAttribute('aria-valuetext', percentage);
    slider.style.setProperty('--strength', percentage);
  }

  function draw() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    updateMeter();
    updateCompare();

    const strength = Number(slider.value);
    const inactive = bypass || strength === 0;
    panel.toggleAttribute('data-plain', inactive);
    if (renderer?.render(inactive ? 0 : strength / baselineStrength)) return;

    delete panel.dataset.optics;
    panel.toggleAttribute('data-compat', !inactive);
  }

  slider.addEventListener('input', () => {
    updateMeter();
    if (timer === null) timer = setTimeout(draw, 55);
  });
  slider.addEventListener('change', draw);
  compare.addEventListener('click', () => {
    bypass = !bypass;
    draw();
  });

  try {
    renderer = window.createRbOptics?.(panel, field, () => {
      renderer = null;
      draw();
    }) ?? null;
  } catch {
    renderer = null;
  }

  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      language = button.dataset.language;
      try {
        localStorage.setItem(languageKey, language);
      } catch {
        // The selected language still applies for the current page.
      }
      translate();
    });
  }

  translate();
  draw();
})();
