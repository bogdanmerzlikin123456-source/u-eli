(function () {
  'use strict';

  var doc = document;
  var body = doc.body;
  var $ = function (selector, context) { return (context || doc).querySelector(selector); };
  var $$ = function (selector, context) { return Array.prototype.slice.call((context || doc).querySelectorAll(selector)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var numberFmt = new Intl.NumberFormat('ru-RU');
  var months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  var menuOpen = false;
  var modalOpen = false;
  var lightboxOpen = false;
  var lastMenuTrigger = null;
  var lastLightboxTrigger = null;
  var lastModalTrigger = null;

  function rub(value) {
    return numberFmt.format(Math.round(value)) + ' ₽';
  }

  function plural(n, one, few, many) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function parseDate(value) {
    var parts = value.split('-').map(Number);
    if (parts.length !== 3 || !parts[0]) return null;
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }

  function iso(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function addDays(date, days) {
    var next = new Date(date.getTime());
    next.setDate(next.getDate() + days);
    return next;
  }

  function formatDate(date) {
    return date.getDate() + ' ' + months[date.getMonth()] + ' ' + date.getFullYear();
  }

  function syncLock() {
    body.classList.toggle('is-locked', menuOpen || modalOpen || lightboxOpen);
    toggleMobileBar(window.scrollY || 0);
  }

  var header = $('#header');
  var progressBar = $('#progress-bar');
  var mobileBar = $('#mobile-bar');
  var footer = $('.footer');
  var lastY = window.scrollY;
  var scrollQueued = false;

  function updateNav() {
    var links = $$('.nav a');
    var pos = window.scrollY + window.innerHeight * 0.33;
    var current = '';
    $$('main section[id]').forEach(function (section) {
      if (section.offsetTop <= pos) current = section.id;
    });
    links.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('href') === '#' + current);
    });
  }

  function toggleMobileBar(y) {
    if (!mobileBar) return;
    var show = y > window.innerHeight * 0.85 && !menuOpen && !modalOpen && !lightboxOpen;
    if (footer && footer.getBoundingClientRect().top < window.innerHeight - 40) show = false;
    var calc = doc.getElementById('booking');
    if (calc) {
      var rect = calc.getBoundingClientRect();
      if (rect.top < window.innerHeight - 80 && rect.bottom > 120) show = false;
    }
    mobileBar.classList.toggle('is-visible', show);
  }

  function onScroll() {
    scrollQueued = false;
    var y = window.scrollY;

    if (header) {
      header.classList.toggle('is-scrolled', y > 40);
      var down = y > lastY + 4;
      var up = y < lastY - 4;
      if (down && y > 560 && !menuOpen && !modalOpen && !lightboxOpen) {
        header.classList.add('is-hidden');
      } else if (up || y < 300 || menuOpen || modalOpen || lightboxOpen) {
        header.classList.remove('is-hidden');
      }
    }

    if (progressBar) {
      var max = doc.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';
    }

    toggleMobileBar(y);
    updateNav();
    lastY = y;
  }

  function requestScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(onScroll);
  }

  var parallaxItems = $$('[data-parallax]');
  var parallaxQueued = false;

  function updateParallax() {
    parallaxQueued = false;
    if (!parallaxItems.length) return;
    var vh = window.innerHeight;
    parallaxItems.forEach(function (host) {
      var img = host.querySelector('img');
      if (!img) return;
      var rect = host.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > vh + 80) return;
      var offset = ((rect.top + rect.height / 2) - vh / 2) / vh * -48;
      offset = Math.max(-40, Math.min(40, offset));
      img.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0) scale(1.04)';
    });
  }

  function requestParallax() {
    if (parallaxQueued) return;
    parallaxQueued = true;
    window.requestAnimationFrame(updateParallax);
  }

  if (parallaxItems.length && !reduced && window.innerWidth > 760) {
    window.addEventListener('scroll', requestParallax, { passive: true });
    window.addEventListener('resize', requestParallax, { passive: true });
    updateParallax();
  }

  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', function () {
    requestScroll();
  }, { passive: true });
  window.addEventListener('load', requestScroll);

  if (header) {
    header.classList.toggle('is-scrolled', window.scrollY > 40);
    requestScroll();
  }

  var revealEls = $$('.reveal');
  if (!reduced && 'IntersectionObserver' in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, index) {
        if (!entry.isIntersecting) return;
        entry.target.style.transitionDelay = Math.min(index * 70, 280) + 'ms';
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  var statNumbers = $$('.stats strong[data-count]');
  var statsBlock = $('.stats');
  if (statNumbers.length && statsBlock && !reduced && 'IntersectionObserver' in window) {
    var statsDone = false;
    var statsObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || statsDone) return;
        statsDone = true;
        statNumbers.forEach(function (el) {
          var target = parseInt(el.getAttribute('data-count'), 10);
          if (!isFinite(target)) return;
          var start = null;
          var duration = 1200;
          function step(now) {
            if (start === null) start = now;
            var progress = Math.min(1, (now - start) / duration);
            var eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(target * eased));
            if (progress < 1) window.requestAnimationFrame(step);
          }
          window.requestAnimationFrame(step);
        });
        statsObserver.disconnect();
      });
    }, { threshold: 0.4 });
    statsObserver.observe(statsBlock);
  }

  var seasonRoot = $('[data-season-root]');
  if (seasonRoot) {
    var seasonTabs = $$('[data-season-tab]', seasonRoot);
    var seasonMedia = $$('[data-season-media]', seasonRoot);
    var seasonPanels = $$('[data-season-panel]', seasonRoot);
    var seasonIndex = $('[data-season-index]', seasonRoot);

    function selectSeason(name) {
      seasonTabs.forEach(function (tab) {
        var active = tab.getAttribute('data-season-tab') === name;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
      });
      seasonMedia.forEach(function (item) {
        var active = item.getAttribute('data-season-media') === name;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-hidden', active ? 'false' : 'true');
      });
      seasonPanels.forEach(function (panel) {
        panel.hidden = panel.getAttribute('data-season-panel') !== name;
      });
      if (seasonIndex) seasonIndex.textContent = name === 'summer' ? '02' : '01';
    }

    seasonTabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        selectSeason(tab.getAttribute('data-season-tab'));
      });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % seasonTabs.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + seasonTabs.length) % seasonTabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = seasonTabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        var targetTab = seasonTabs[next];
        selectSeason(targetTab.getAttribute('data-season-tab'));
        targetTab.focus();
      });
    });
  }

  var menu = $('#mobile-menu');
  var burger = $('.burger');
  var menuClose = $('.menu-close');
  function openMenu() {
    if (!menu) return;
    menuOpen = true;
    lastMenuTrigger = doc.activeElement;
    menu.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    if (burger) {
      burger.setAttribute('aria-expanded', 'true');
      burger.setAttribute('aria-label', 'Закрыть меню');
    }
    syncLock();
    header.classList.remove('is-hidden');
    if (menuClose) menuClose.focus({ preventScroll: true });
  }

  function closeMenu(restoreFocus) {
    if (!menu) return;
    menuOpen = false;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    if (burger) {
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
    }
    syncLock();
    if (restoreFocus && burger) burger.focus({ preventScroll: true });
  }

  if (burger) {
    burger.addEventListener('click', function () {
      if (menuOpen) closeMenu(true);
      else openMenu();
    });
  }
  if (menuClose) {
    menuClose.addEventListener('click', function () { closeMenu(true); });
  }
  if (menu) {
    $$('.mobile-nav a, .mobile-menu-foot a', menu).forEach(function (link) {
      link.addEventListener('click', function () { closeMenu(false); });
    });
  }

  var toast = $('#toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2800);
  }

  var lightbox = $('#lightbox');
  var lightboxImg = $('#lightbox-img');
  var lightboxCap = $('#lightbox-cap');
  var lightboxCount = $('#lightbox-count');
  var lightboxClose = $('.lightbox-close');
  var galleryItems = $$('button[data-full]');
  var currentPhoto = 0;

  function preloadPhoto(index) {
    if (!galleryItems.length) return;
    var item = galleryItems[(index + galleryItems.length) % galleryItems.length];
    var img = new Image();
    img.src = item.getAttribute('data-full');
  }

  function showPhoto(index) {
    if (!galleryItems.length) return;
    currentPhoto = (index + galleryItems.length) % galleryItems.length;
    var item = galleryItems[currentPhoto];
    lightboxImg.src = item.getAttribute('data-full');
    lightboxImg.alt = item.getAttribute('data-alt') || '';
    lightboxCap.textContent = item.getAttribute('data-caption') || '';
    lightboxCount.textContent = (currentPhoto + 1) + ' / ' + galleryItems.length;
    preloadPhoto(currentPhoto + 1);
    preloadPhoto(currentPhoto - 1);
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastLightboxTrigger = galleryItems[index] || null;
    showPhoto(index);
    lightboxOpen = true;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    syncLock();
    if (lightboxClose) lightboxClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightboxOpen = false;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxImg.removeAttribute('src');
    syncLock();
    if (lastLightboxTrigger) lastLightboxTrigger.focus({ preventScroll: true });
  }

  galleryItems.forEach(function (item, index) {
    item.addEventListener('click', function () { openLightbox(index); });
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) closeLightbox();
    });
  }
  var prevPhoto = $('.lightbox-nav.prev');
  var nextPhoto = $('.lightbox-nav.next');
  if (prevPhoto) prevPhoto.addEventListener('click', function () { showPhoto(currentPhoto - 1); });
  if (nextPhoto) nextPhoto.addEventListener('click', function () { showPhoto(currentPhoto + 1); });

  var calcDate = $('#calc-date');
  var calcNights = $('#calc-nights');
  var calcNightsMinus = $('#nights-minus');
  var calcNightsPlus = $('#nights-plus');
  var calcGuests = $('#calc-guests');
  var calcBanya = $('#calc-banya');
  var calcSecond = $('#calc-second');
  var banyaRow = $('#banya-row');
  var banyaHint = $('#banya-hint');
  var secondRow = $('#second-row');
  var calcSeason = $('#calc-season');
  var calcBreakdown = $('#calc-breakdown');
  var calcTotal = $('#calc-total');
  var calcFine = $('#calc-fine');
  var state = { nights: 2, start: null, guests: '', holiday: false, stay: 0, discount: 0, banya: 0, second: false, total: 0, prepay: 1000 };
  var banyaUserChoice = false;
  var today = new Date();
  today.setHours(12, 0, 0, 0);

  function dayKey(date) {
    return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  }

  function rateFor(date) {
    var key = dayKey(date);
    if (key === 20261230) return 12500;
    if (key === 20261231 || key === 20270101) return 14000;
    if (key >= 20270102 && key <= 20270109) return 12500;
    if (key === 20270110) return 4000;
    var weekday = date.getDay();
    return weekday === 5 || weekday === 6 ? 6000 : 3500;
  }

  function isHolidayNight(date) {
    var key = dayKey(date);
    return key >= 20261230 && key <= 20270109;
  }

  function calcLine(label, value, className) {
    return '<div class="calc-line' + (className ? ' ' + className : '') + '"><span>' + label + '</span><strong>' + value + '</strong></div>';
  }

  function setNights(value) {
    state.nights = Math.min(14, Math.max(1, value));
    if (calcNights) calcNights.textContent = String(state.nights);
    compute();
  }

  function compute() {
    if (!calcDate) return;
    if (!calcDate.value) calcDate.value = iso(addDays(today, 7));
    var start = parseDate(calcDate.value);
    if (!start) return;

    var nights = state.nights;
    var rates = [];
    var holidayNights = 0;
    for (var i = 0; i < nights; i++) {
      var day = addDays(start, i);
      rates.push(rateFor(day));
      if (isHolidayNight(day)) holidayNights++;
    }

    var holiday = holidayNights > 0;
    var stay = rates.reduce(function (sum, rate) { return sum + rate; }, 0);
    var discount = nights >= 2 ? Math.round(rates[1] * 0.1) : 0;

    if (holiday) {
      calcBanya.checked = true;
    } else {
      calcBanya.checked = banyaUserChoice;
    }

    var banya = 0;
    var second = false;
    if (holiday) {
      banya = 0;
    } else if (calcBanya.checked) {
      banya = 3000;
      if (nights >= 2 && calcSecond.checked) {
        banya += 1500;
        second = true;
      }
    }

    var total = stay - discount + banya;

    if (banyaRow) banyaRow.classList.toggle('is-locked', holiday);
    calcBanya.disabled = holiday;
    if (banyaHint) {
      banyaHint.textContent = holiday ? 'Включена в стоимость новогодних дат' : '3 000 ₽ за топку, без ограничения по времени';
    }
    if (calcSeason) {
      calcSeason.textContent = holiday ? 'Новогодние даты' : 'Обычные даты';
      calcSeason.classList.toggle('is-holiday', holiday);
    }

    var showSecond = !holiday && calcBanya.checked && nights >= 2;
    if (secondRow) secondRow.hidden = !showSecond;
    if (!showSecond) calcSecond.checked = false;

    var lines = [];
    lines.push(calcLine('Проживание · ' + nights + ' ' + plural(nights, 'ночь', 'ночи', 'ночей'), rub(stay)));
    if (discount > 0) lines.push(calcLine('Скидка 10% на вторую ночь', '−' + rub(discount), 'discount'));
    if (holiday) {
      lines.push(calcLine('Баня', 'включена', 'note'));
    } else if (calcBanya.checked) {
      lines.push(calcLine('Баня · ' + (second ? '2 топки' : '1 топка'), rub(banya)));
    }
    if (calcBreakdown) calcBreakdown.innerHTML = lines.join('');
    if (calcTotal) calcTotal.textContent = rub(total);

    state.start = start;
    state.guests = calcGuests ? calcGuests.value : '';
    state.holiday = holiday;
    state.stay = stay;
    state.discount = discount;
    state.banya = banya;
    state.second = second;
    state.total = total;
    state.prepay = holiday ? 5000 : 1000;

    if (calcFine) {
      calcFine.textContent = 'Предоплата ' + rub(state.prepay) + ' · залог 3 000 ₽';
    }

    if (modalOpen) updateRequestText();
  }

  if (calcDate) {
    calcDate.min = iso(today);
    var nextFriday = new Date(today.getTime());
    var daysToFriday = (5 - nextFriday.getDay() + 7) % 7;
    if (daysToFriday === 0) daysToFriday = 7;
    nextFriday.setDate(nextFriday.getDate() + daysToFriday);
    calcDate.value = iso(nextFriday);
    calcDate.addEventListener('change', function () {
      if (!calcDate.value) calcDate.value = iso(nextFriday);
      compute();
    });
  }

  if (calcNightsMinus) calcNightsMinus.addEventListener('click', function () { setNights(state.nights - 1); });
  if (calcNightsPlus) calcNightsPlus.addEventListener('click', function () { setNights(state.nights + 1); });
  if (calcGuests) calcGuests.addEventListener('change', compute);
  if (calcBanya) {
    calcBanya.addEventListener('change', function () {
      if (!calcBanya.disabled) banyaUserChoice = calcBanya.checked;
      compute();
    });
  }
  if (calcSecond) calcSecond.addEventListener('change', compute);

  $$('[data-banya-open]').forEach(function (link) {
    link.addEventListener('click', function () {
      banyaUserChoice = true;
      compute();
    });
  });

  var modal = $('#request-modal');
  var requestText = $('#request-text');
  var requestName = $('#request-name');
  var copyButton = $('#copy-request');
  var calcSubmit = $('#calc-submit');

  try {
    var storedName = window.localStorage.getItem('ueli-guest-name');
    if (storedName && requestName) requestName.value = storedName;
  } catch (error) {
    storedName = null;
  }

  function buildRequestText() {
    if (!state.start) return '';
    var name = requestName ? requestName.value.trim() : '';
    var lines = [];
    lines.push('Здравствуйте! Хочу забронировать домик «У Ели».');
    if (name) lines.push('Меня зовут ' + name + '.');
    lines.push('');
    lines.push('Дата заезда: ' + formatDate(state.start));
    lines.push('Дата выезда: ' + formatDate(addDays(state.start, state.nights)));
    lines.push('Ночей: ' + state.nights);
    lines.push('Гости: ' + state.guests);
    if (state.holiday) {
      lines.push('Баня: включена');
    } else {
      lines.push('Баня: ' + (state.banya > 0 ? 'да, ' + (state.second ? 'две топки' : 'одна топка') : 'нет'));
    }
    lines.push('');
    lines.push('Расчёт:');
    lines.push('• Проживание: ' + rub(state.stay));
    if (state.discount > 0) lines.push('• Скидка на вторую ночь: −' + rub(state.discount));
    if (state.holiday) {
      lines.push('• Баня: включена');
    } else if (state.banya > 0) {
      lines.push('• Баня: ' + rub(state.banya));
    }
    lines.push('• Итого: ' + rub(state.total));
    lines.push('• Предоплата: ' + rub(state.prepay));
    lines.push('');
    lines.push('Подскажите, пожалуйста, свободны ли эти даты?');
    return lines.join('\n');
  }

  function updateRequestText() {
    if (!requestText) return;
    requestText.value = buildRequestText();
  }

  function openModal(trigger) {
    if (!modal) return;
    lastModalTrigger = trigger || doc.activeElement;
    updateRequestText();
    modalOpen = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    syncLock();
    window.setTimeout(function () {
      if (requestName) requestName.focus({ preventScroll: true });
    }, 80);
  }

  function closeModal() {
    if (!modal) return;
    modalOpen = false;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    syncLock();
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus({ preventScroll: true });
    }
  }

  if (calcSubmit) {
    calcSubmit.addEventListener('click', function () { openModal(calcSubmit); });
  }
  if (copyButton) {
    copyButton.addEventListener('click', function () {
      if (!requestText) return;
      var text = requestText.value;
      var fallback = function () {
        requestText.focus();
        requestText.select();
        var done = false;
        try {
          done = doc.execCommand('copy');
        } catch (error) {
          done = false;
        }
        showToast(done ? 'Заявка скопирована' : 'Выделите текст и нажмите Ctrl+C');
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () {
          showToast('Заявка скопирована');
        }).catch(fallback);
      } else {
        fallback();
      }
    });
  }
  if (requestName) {
    requestName.addEventListener('input', function () {
      updateRequestText();
      try {
        window.localStorage.setItem('ueli-guest-name', requestName.value.trim());
      } catch (error) {
        return;
      }
    });
  }
  $$('[data-close-modal]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });

  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (modalOpen) closeModal();
      else if (lightboxOpen) closeLightbox();
      else if (menuOpen) closeMenu(true);
      return;
    }
    if (lightboxOpen) {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPhoto(currentPhoto - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showPhoto(currentPhoto + 1);
      }
    }
  });

  var snowCanvas = $('#snow');
  if (snowCanvas && !reduced) {
    (function snow() {
      var context = snowCanvas.getContext('2d');
      if (!context) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var flakes = [];
      var width = 0;
      var height = 0;
      var frameId = null;
      var resizeTimer = null;
      var running = false;

      function resize() {
        var rect = snowCanvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        if (!width || !height) return;
        snowCanvas.width = Math.floor(width * dpr);
        snowCanvas.height = Math.floor(height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        var count = Math.min(110, Math.max(26, Math.round(width / 15)));
        flakes = [];
        for (var i = 0; i < count; i++) {
          flakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: Math.random() * 1.7 + 0.5,
            vy: Math.random() * 0.5 + 0.22,
            vx: (Math.random() - 0.5) * 0.26,
            alpha: Math.random() * 0.45 + 0.2,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      function frame(time) {
        if (!running) return;
        context.clearRect(0, 0, width, height);
        for (var i = 0; i < flakes.length; i++) {
          var flake = flakes[i];
          flake.y += flake.vy;
          flake.x += flake.vx + Math.sin(time / 2800 + flake.phase) * 0.2;
          if (flake.y > height + 6) {
            flake.y = -6;
            flake.x = Math.random() * width;
          }
          if (flake.x < -6) flake.x = width + 6;
          else if (flake.x > width + 6) flake.x = -6;
          context.beginPath();
          context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
          context.fillStyle = 'rgba(245, 239, 228, ' + flake.alpha + ')';
          context.fill();
        }
        frameId = window.requestAnimationFrame(frame);
      }

      function start() {
        if (running || doc.hidden) return;
        running = true;
        frameId = window.requestAnimationFrame(frame);
      }

      function stop() {
        running = false;
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = null;
      }

      resize();
      start();

      window.addEventListener('resize', function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          stop();
          resize();
          start();
        }, 200);
      }, { passive: true });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) start();
          else stop();
        }, { threshold: 0 }).observe(snowCanvas);
      }

      doc.addEventListener('visibilitychange', function () {
        if (doc.hidden) stop();
        else start();
      });
    })();
  }

  compute();

  var loader = $('#loader');
  if (loader && (doc.documentElement.classList.contains('intro-skip') || reduced)) {
    loader.classList.add('is-done');
  } else if (loader) {
    var loaderNum = $('#loader-num');
    var loaderStart = performance.now();
    var loaderFinished = false;

    function finishLoader() {
      if (loaderFinished) return;
      loaderFinished = true;
      loader.classList.add('is-done');
      try {
        window.sessionStorage.setItem('ueli-intro', '1');
      } catch (error) {
        return;
      }
    }

    function loaderTick(now) {
      var progress = Math.min(1, (now - loaderStart) / 650);
      if (loaderNum) loaderNum.textContent = String(Math.round(progress * 100));
      if (progress < 1) window.requestAnimationFrame(loaderTick);
    }

    function scheduleLoaderFinish() {
      var wait = Math.max(0, 850 - (performance.now() - loaderStart));
      window.setTimeout(finishLoader, wait + 120);
    }

    window.requestAnimationFrame(loaderTick);
    if (doc.readyState === 'complete') {
      scheduleLoaderFinish();
    } else {
      window.addEventListener('load', scheduleLoaderFinish);
    }
    window.setTimeout(finishLoader, 2400);
  }
})();
