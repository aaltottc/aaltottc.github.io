(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.remove('no-js');
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const heroSlideshow = $('.hero-backdrop');
  if (heroSlideshow && window.Swiper) {
    new Swiper(heroSlideshow, {
      effect: 'slide',
      loop: true,
      speed: reducedMotion.matches ? 0 : 700,
      autoplay: reducedMotion.matches ? false : { delay: 8000, disableOnInteraction: false },
      allowTouchMove: false
    });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-update-dialog]');
    if (!link) return;
    const dialog = document.getElementById(link.dataset.updateDialog);
    if (!dialog || typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    dialog.showModal();
  });
  $$('.update-dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  });
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, amount) => a + (b - a) * amount;

  // Theme: an explicit saved choice wins; otherwise CSS follows the system preference.
  const themeButtons = $$('.themeBtn');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  function currentTheme() {
    if (root.dataset.theme === 'light' || root.dataset.theme === 'dark') return root.dataset.theme;
    return systemDark.matches ? 'dark' : 'light';
  }
  function updateThemeButtons() {
    const dark = currentTheme() === 'dark';
    themeButtons.forEach(button => {
      button.classList.toggle('isDark', dark);
      button.setAttribute('aria-label', dark ? button.dataset.labelLight : button.dataset.labelDark);
    });
  }
  try {
    const savedTheme = localStorage.getItem('attc-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') root.dataset.theme = savedTheme;
  } catch (_) { /* Storage can be disabled. */ }
  themeButtons.forEach(button => button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('attc-theme', next); } catch (_) { /* Ignore storage errors. */ }
    updateThemeButtons();
  }));
  systemDark.addEventListener('change', updateThemeButtons);
  updateThemeButtons();

  // Responsive navigation: use the menu button when the links no longer fit.
  const bar = $('#bar');
  const barInner = $('.bar-in');
  const panel = $('#panel');
  const menuButton = $('#menuBtn');
  function closeMenu() {
    if (!panel || !menuButton) return;
    panel.hidden = true;
    bar?.classList.remove('menu-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', menuButton.dataset.labelOpen || 'Open menu');
  }
  function fitHeader() {
    if (!bar || !barInner || !menuButton) return;
    bar.classList.remove('compact');
    const compact = innerWidth < 900 || barInner.scrollWidth > barInner.clientWidth + 1;
    bar.classList.toggle('compact', compact);
    if (!compact) closeMenu();
  }
  if (bar && barInner && panel && menuButton) {
    menuButton.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      bar.classList.toggle('menu-open', !panel.hidden);
      menuButton.setAttribute('aria-expanded', String(!panel.hidden));
      menuButton.setAttribute('aria-label', panel.hidden ? menuButton.dataset.labelOpen : menuButton.dataset.labelClose);
    });
    panel.addEventListener('click', event => {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) {
        closeMenu();
        menuButton.focus();
      }
    });
    addEventListener('resize', fitHeader);
    fitHeader();
  }

  // Mark the navigation link for the section currently around the middle of the viewport.
  const sectionLinks = $$('a[data-sec]');
  const sections = [$('#top'), ...$$('main section[id]')].filter(Boolean);
  if ('IntersectionObserver' in window && sectionLinks.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        sectionLinks.forEach(link => {
          if (link.dataset.sec === entry.target.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(section => observer.observe(section));
  }

  // Clipboard buttons are delegated because the same control can occur more than once.
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      const oldText = button.textContent;
      button.textContent = button.dataset.copiedLabel || 'Copied';
      button.setAttribute('aria-live', 'polite');
      setTimeout(() => { button.textContent = oldText; }, 1600);
    } catch (_) {
      // Clipboard access may be unavailable; the mailto link remains available.
    }
  });

  // Move the hero brand into the header as the visitor scrolls.
  const floatingLogo = $('#mL');
  const floatingName = $('#mN');
  const heroLogoTarget = $('#hL');
  const heroNameTarget = $('#hN');
  const headerLogoTarget = $('#bL');
  const headerNameTarget = $('#bN');
  const hero = $('#top');
  let geometry = null;
  let framePending = false;
  const rect = (element, documentCoordinates) => {
    const box = element.getBoundingClientRect();
    return { x: box.left, y: box.top + (documentCoordinates ? scrollY : 0), w: box.width, h: box.height };
  };
  function place(element, from, to, amount, scaleAmount) {
    if (!from.w || !to.w) return;
    const scale = mix(1, to.w / from.w, scaleAmount);
    element.style.transform = `translate(${mix(from.x, to.x, scaleAmount).toFixed(2)}px,${mix(from.y, to.y, amount).toFixed(2)}px) scale(${scale.toFixed(4)})`;
  }
  function updateBrand() {
    if (!geometry || reducedMotion.matches || !floatingLogo || !floatingName) return;
    const hit = Math.max(40, geometry.heroLogo.y - geometry.headerLogo.y, geometry.heroName.y - geometry.headerName.y);
    const q = clamp(scrollY / (hit * 0.9), 0, 1);
    root.classList.toggle('brand-scrolling', q > 0.01);
    root.classList.toggle('brand-at-header', q >= 0.995);
    const eased = 1 - (1 - q) * (1 - q);
    place(floatingLogo, geometry.heroLogo, geometry.headerLogo, q, eased);
    place(floatingName, geometry.heroName, geometry.headerName, q, eased);
    if (bar) bar.classList.toggle('solid', scrollY > geometry.end);
  }

  // The rally has a desktop and a mobile SVG; animate whichever one is visible.
  const rally = $('.rally');
  const scenes = $$('.rally svg').map(svg => ({
    svg,
    plan: $('.r-plan', svg),
    mask: $('.r-mask', svg),
    ball: $('.r-ball', svg),
    shadow: $('.r-shadow', svg),
    ty: Number(svg.dataset.ty),
    x0: Number(svg.dataset.x0),
    x1: Number(svg.dataset.x1),
    sr: Number(svg.dataset.sr),
    length: 0
  }));
  function updateRally() {
    if (!rally) return;
    const box = rally.getBoundingClientRect();
    const middle = (box.top + box.height / 2) / innerHeight;
    const progress = reducedMotion.matches ? 1 : clamp((.70 - middle) / (.70 - .32), 0, 1);
    scenes.forEach(scene => {
      if (!scene.svg.getClientRects().length || !scene.plan || !scene.mask || !scene.ball) return;
      if (!scene.length) {
        scene.length = scene.plan.getTotalLength();
        scene.mask.style.strokeDasharray = `${scene.length} ${scene.length}`;
      }
      const distance = progress * scene.length;
      const point = scene.plan.getPointAtLength(distance);
      const height = scene.ty - point.y;
      scene.ball.setAttribute('cx', point.x.toFixed(1));
      scene.ball.setAttribute('cy', point.y.toFixed(1));
      scene.mask.style.strokeDashoffset = (scene.length - distance).toFixed(1);
      if (scene.shadow) {
        scene.shadow.setAttribute('cx', point.x.toFixed(1));
        scene.shadow.setAttribute('rx', Math.max(scene.sr / 3, scene.sr - height * .05).toFixed(1));
        scene.shadow.setAttribute('opacity', point.x > scene.x0 && point.x < scene.x1 ? Math.max(.06, .32 - height * .0024).toFixed(2) : '0');
      }
    });
  }
  function measureBrand() {
    fitHeader();
    if (reducedMotion.matches) {
      root.classList.add('reduced-motion');
      updateRally();
      return;
    }
    root.classList.remove('reduced-motion');
    if (!hero || !heroLogoTarget || !heroNameTarget || !headerLogoTarget || !headerNameTarget || !floatingLogo || !floatingName || !bar) return;
    geometry = {
      heroLogo: rect(heroLogoTarget, true),
      heroName: rect(heroNameTarget, true),
      headerLogo: rect(headerLogoTarget, false),
      headerName: rect(headerNameTarget, false),
      end: Math.max(1, hero.offsetHeight - bar.offsetHeight)
    };
    floatingLogo.style.width = `${geometry.heroLogo.w}px`;
    floatingLogo.style.height = `${geometry.heroLogo.h}px`;
    floatingName.style.fontSize = getComputedStyle(heroNameTarget).fontSize;
    updateBrand();
    root.classList.add('ready');
    updateRally();
  }
  function onScroll() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      framePending = false;
      updateBrand();
      updateRally();
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', measureBrand);
  if ('ResizeObserver' in window && hero) new ResizeObserver(measureBrand).observe(hero);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureBrand);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      root.classList.add('reduced-motion');
      root.classList.remove('ready');
    }
    measureBrand();
  });
  measureBrand();
})();
