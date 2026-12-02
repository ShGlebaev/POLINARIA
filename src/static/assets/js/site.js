/* ============================================================
   Публичный сайт: загрузка контента из API, меню, галерея, форма, QR
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const ICONS = {
    github: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.9-1.29 2.74-1.02 2.74-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>',
    behance: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.2 6.3c1.9 0 3 .9 3 2.6 0 1-.5 1.7-1.3 2.1 1.1.3 1.7 1.2 1.7 2.5 0 1.9-1.3 3-3.5 3H3V6.3h6.2Zm-3.6 3.9h3c.8 0 1.2-.4 1.2-1.1s-.4-1-1.2-1h-3v2.1Zm0 4.4h3.3c.9 0 1.3-.4 1.3-1.2s-.5-1.2-1.4-1.2H5.6v2.4ZM15.2 7h5.4v1.4h-5.4V7Zm2.7 2.7c2.2 0 3.6 1.6 3.6 4v.5h-5.3c.2 1 .9 1.5 1.9 1.5.8 0 1.3-.3 1.6-.8h1.7c-.4 1.5-1.7 2.4-3.3 2.4-2.2 0-3.7-1.6-3.7-3.8s1.4-3.8 3.5-3.8Zm-1.7 3.1h3.5c-.1-1-.8-1.6-1.7-1.6s-1.6.6-1.8 1.6Z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.8 4.3 18.9 18c-.2 1-.8 1.2-1.6.8l-4.4-3.3-2.1 2c-.2.2-.4.4-.9.4l.3-4.5 8.2-7.4c.4-.3-.1-.5-.6-.2L7.7 12.4 3.3 11c-1-.3-1-1 .2-1.4l17-6.5c.8-.3 1.5.2 1.3 1.2Z"/></svg>',
    dribbble: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M5 6.5c3.6 3.9 8.3 5.6 14.4 4.5M3 13.4c5.2-.4 9.6 1.4 12.6 6.3M8.6 3c2.9 4 4.7 8.3 5.1 14.8"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    vk: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.8 17.2c-5.3 0-8.6-3.7-8.8-9.7h2.7c.1 4.4 2.1 6.3 3.6 6.7V7.5h2.6v3.8c1.4-.2 2.9-1.9 3.4-3.8h2.6c-.4 2.3-1.9 4-3 4.7 1.1.6 2.8 2.1 3.5 5h-2.9c-.5-1.7-1.9-3-3.6-3.2v3.2h-.1Z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    site: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18"/></svg>',
    figma: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3h3v6H9a3 3 0 1 1 0-6Zm3 0h3a3 3 0 1 1 0 6h-3V3Zm3 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM9 10h3v6H9a3 3 0 0 1 0-6Zm0 7h3v3a3 3 0 1 1-3-3Z"/></svg>'
  };

  function icon(name) {
    return ICONS[(name || 'link').toLowerCase()] || ICONS.link;
  }

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    }
    for (const c of children) {
      if (c === null || c === undefined) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  /* ---------- шапка и мобильное меню ---------- */

  const header = $('#header');
  const burger = $('#burger');
  const mobileNav = $('#mobileNav');

  function closeMenu() {
    mobileNav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  }

  burger.addEventListener('click', () => {
    const open = mobileNav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  $$('a', mobileNav).forEach(a => a.addEventListener('click', closeMenu));
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1000) closeMenu();
  });

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- активный раздел в меню (scroll spy) ---------- */

  const navLinks = $$('.site-nav a');
  const sections = navLinks
    .map(a => ({ link: a, section: $(a.getAttribute('href')) }))
    .filter(x => x.section);

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(l => l.classList.remove('is-active'));
        const found = sections.find(s => s.section === entry.target);
        if (found) found.link.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => spy.observe(s.section));

    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    $$('.reveal').forEach(node => revealObs.observe(node));
  } else {
    $$('.reveal').forEach(n => n.classList.add('is-visible'));
  }

  /* ---------- данные сайта ---------- */

  function setText(id, value) {
    const node = document.getElementById(id);
    if (node && value !== undefined && value !== null && value !== '') {
      node.textContent = value;
    }
  }

  function applySettings(s) {
    if (!s) return;
    if (s.site_name) {
      document.title = `${s.site_name} — ${s.site_role || 'портфолио'}`;
      $$('.brand-name').forEach(n => (n.textContent = s.site_name));
      const brandRole = $('.brand-role');
      if (brandRole && s.site_role) brandRole.textContent = s.site_role;
    }
    const heroTitle = $('#heroTitle');
    if (heroTitle && s.hero_title) {
      const parts = s.hero_title.split('\n');
      heroTitle.innerHTML = parts
        .map((line, i) => i === 0 ? escapeHtml(line) : `<span>${escapeHtml(line)}</span>`)
        .join('<br>')
        .replace(/(интерфейсы|с первого экрана|верится)/i, m => `<em>${m}</em>`);
    }
    setText('heroKicker', s.hero_kicker);
    setText('heroLead', s.hero_lead);
    setText('heroCity', s.site_city);
    const portraitImg = $('#portraitImg');
    if (portraitImg && s.portrait) portraitImg.src = s.portrait;
    const aboutPhoto = $('#aboutPhoto');
    if (aboutPhoto && s.about_photo) aboutPhoto.src = s.about_photo;
    setText('aboutTitle', s.about_title);
    setText('aboutText', s.about_text);
    setText('aboutSignature', s.about_signature);
    setText('service1Title', s.service_1_title);
    setText('service1Text', s.service_1_text);
    setText('service2Title', s.service_2_title);
    setText('service2Text', s.service_2_text);
    setText('service3Title', s.service_3_title);
    setText('service3Text', s.service_3_text);
    setText('footerNote', s.footer_note);

    const statMap = { stat_years: 0, stat_projects: 1, stat_clients: 2, stat_awards: 3 };
    const stats = $$('#heroStats .stat b');
    Object.entries(statMap).forEach(([key, idx]) => {
      if (stats[idx] && s[key]) stats[idx].textContent = s[key];
    });

    if (s.email) {
      [['contactEmail', `mailto:${s.email}`], ['footerEmail', `mailto:${s.email}`]].forEach(([id, href]) => {
        const a = document.getElementById(id);
        if (!a) return;
        a.href = href;
        const label = a.querySelector('span:last-child') || a;
        if (label.children.length) label.lastChild.textContent = s.email;
        else label.textContent = s.email;
      });
    }
    if (s.phone) {
      const digits = s.phone.replace(/[^\d+]/g, '');
      [['contactPhone', `tel:${digits}`], ['footerPhone', `tel:${digits}`]].forEach(([id, href]) => {
        const a = document.getElementById(id);
        if (!a) return;
        a.href = href;
        const label = a.querySelector('span:last-child') || a;
        if (label.children.length) label.lastChild.textContent = s.phone;
        else label.textContent = s.phone;
      });
    }
    if (s.telegram) {
      const handle = s.telegram.replace(/^@/, '');
      const a = $('#contactTelegram');
      if (a) {
        a.href = `https://t.me/${handle}`;
        const label = a.querySelector('span:last-child') || a;
        if (label.children.length) label.lastChild.textContent = s.telegram;
        else label.textContent = s.telegram;
      }
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  /* ---------- проекты ---------- */

  function renderProjects(projects) {
    const grid = $('#projectsGrid');
    grid.textContent = '';
    if (!projects || !projects.length) {
      grid.append(el('div', { class: 'empty-state', style: 'grid-column:span 12' },
        'Список работ скоро пополнится — загляните позже.'));
      return;
    }
    projects.forEach((p, i) => {
      const media = el('div', { class: 'project-media' });
      if (p.cover) {
        media.append(el('img', {
          src: p.cover, alt: `Проект «${p.title}»`, loading: i < 2 ? 'eager' : 'lazy',
          decoding: 'async', width: 1200, height: 750
        }));
      }
      const tags = el('div', { class: 'tags' });
      (p.tags || []).forEach(t => tags.append(el('span', { class: 'tag' }, t)));

      const arrow = el('span', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-arrow"/></svg>' });
      const goBtn = p.url
        ? el('a', {
            class: 'project-link', href: p.url, target: '_blank', rel: 'noopener noreferrer',
            'aria-label': `Открыть проект «${p.title}»`
          })
        : el('button', {
            class: 'project-link', type: 'button',
            'aria-label': `Подробнее о проекте «${p.title}»`,
            onclick: () => {
              if (p.cover) openLightbox(p.cover, `${p.title} — ${p.role || ''}`);
            }
          });

      const card = el('article', { class: 'project reveal' },
        media,
        el('div', { class: 'project-body' },
          el('div', { class: 'project-meta' },
            el('span', {}, p.role || 'Проект'), p.year ? el('span', { class: 'dot' }) : null,
            p.year ? el('span', {}, p.year) : null),
          el('h3', {}, p.title),
          p.description ? el('p', { class: 'desc' }, p.description) : null,
          tags,
          el('span', { class: 'project-go' },
            p.url ? 'Открыть проект' : 'Смотреть подробнее', arrow)
        ),
        goBtn
      );
      grid.append(card);
    });
    observeReveals(grid);
  }

  /* ---------- галерея ---------- */

  function renderGallery(items) {
    const grid = $('#galleryGrid');
    grid.textContent = '';
    (items || []).forEach((g, i) => {
      const fig = el('figure', { class: 'gallery-item', role: 'button', tabindex: '0',
        'aria-label': `Открыть изображение: ${g.title || ''}` });
      fig.style.margin = '0';
      const img = el('img', {
        src: g.src, alt: g.title || 'Работа из портфолио', loading: 'lazy', decoding: 'async',
        width: 1200, height: 750
      });
      fig.append(img);
      if (g.title || g.caption) {
        fig.append(el('figcaption', {},
          el('strong', {}, g.title || ''),
          g.caption ? el('span', {}, g.caption) : null));
      }
      const open = () => openLightbox(g.src, [g.title, g.caption].filter(Boolean).join(' — '));
      fig.addEventListener('click', open);
      fig.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      });
      grid.append(fig);
    });
    setText('galleryCount', `${(items || []).length} ${plural((items || []).length, ['кадр', 'кадра', 'кадров'])}`);
  }

  function plural(n, forms) {
    const a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
  }

  /* ---------- лайтбокс ---------- */

  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxCaption = $('#lightboxCaption');
  let lastFocus = null;

  function openLightbox(src, caption) {
    lastFocus = document.activeElement;
    lightboxImg.src = src;
    lightboxImg.alt = caption || '';
    lightboxCaption.textContent = caption || '';
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    $('#lightboxClose').focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  $('#lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', e => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeMenu();
    }
  });

  /* ---------- ссылки и соцсети в футере ---------- */

  function renderLinks(links) {
    const socialBox = $('#footerSocials');
    const listBox = $('#footerLinks');
    socialBox.textContent = '';
    listBox.textContent = '';
    (links || []).forEach(l => {
      socialBox.append(el('a', {
        href: l.url, target: '_blank', rel: 'noopener noreferrer',
        'aria-label': l.label, title: l.label, html: icon(l.icon)
      }));
      listBox.append(el('li', {}, el('a', {
        href: l.url, target: '_blank', rel: 'noopener noreferrer'
      }, l.label)));
    });
  }

  /* ---------- QR-код ---------- */

  function drawQr(url) {
    const canvas = $('#qrCanvas');
    if (!canvas || typeof qrcode !== 'function') return;
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    const count = qr.getModuleCount();
    const scale = canvas.width / (count + 8);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0f1b2d';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect((c + 4) * scale, (r + 4) * scale, Math.ceil(scale), Math.ceil(scale));
        }
      }
    }
  }

  /* ---------- форма ---------- */

  const form = $('#contactForm');
  const statusBox = $('#formStatus');
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setFieldError(fieldName, message) {
    const field = form.querySelector(`.field[data-field="${fieldName}"]`);
    if (!field) return;
    field.classList.toggle('has-error', Boolean(message));
    const msg = field.querySelector('.error-msg');
    if (msg) msg.textContent = message || '';
    const input = field.querySelector('input, textarea, select');
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function validate(values) {
    const errors = {};
    if (values.name.trim().length < 2) errors.name = 'Напишите имя — хотя бы 2 символа';
    if (!values.email.trim()) errors.email = 'Укажите email для ответа';
    else if (!values.email.includes('@') || !EMAIL_RE.test(values.email.trim()))
      errors.email = 'Похоже, в адресе ошибка: нужен символ @ и домен';
    if (values.message.trim().length < 10) errors.message = 'Расскажите о задаче подробнее (от 10 символов)';
    return errors;
  }

  function showStatus(text, kind) {
    statusBox.textContent = text;
    statusBox.className = `form-status is-visible ${kind}`;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    ['name', 'email', 'message'].forEach(f => setFieldError(f, ''));
    const fd = new FormData(form);
    const values = {
      name: String(fd.get('name') || ''),
      email: String(fd.get('email') || ''),
      message: String(fd.get('message') || ''),
      budget: String(fd.get('budget') || ''),
      company: String(fd.get('company') || '')
    };
    const errors = validate(values);
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([k, v]) => setFieldError(k, v));
      const first = form.querySelector('.field.has-error input, .field.has-error textarea');
      if (first) first.focus();
      showStatus('Проверьте поля формы: ' + Object.values(errors)[0], 'err');
      return;
    }

    const btn = $('#submitBtn');
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Отправляем…';
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.field) setFieldError(data.field, data.error);
        throw new Error(data.error || 'Не удалось отправить заявку');
      }
      form.reset();
      showStatus(data.message || 'Спасибо! Заявка отправлена.', 'ok');
      statusBox.scrollIntoView({ block: 'nearest' });
    } catch (err) {
      showStatus(err.message || 'Сервер недоступен. Напишите на почту hello@orlova.design.', 'err');
    } finally {
      btn.disabled = false;
      btn.innerHTML = original;
    }
  });

  form.addEventListener('input', (e) => {
    const field = e.target.closest('.field');
    if (field && field.classList.contains('has-error')) {
      setFieldError(field.dataset.field, '');
    }
  });

  /* ---------- загрузка данных ---------- */

  function observeReveals(root) {
    if (!('IntersectionObserver' in window)) {
      $$('.reveal', root).forEach(n => n.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); obs.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px' });
    $$('.reveal', root).forEach(n => obs.observe(n));
  }

  async function loadSite() {
    // подпись года
    setText('year', new Date().getFullYear());
    try {
      const res = await fetch('/api/site', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('bad status');
      const data = await res.json();
      applySettings(data.settings);
      renderProjects(data.projects);
      renderGallery(data.gallery);
      renderLinks(data.links);
    } catch (err) {
      console.warn('Контент не загрузился, показываю статичную разметку:', err);
      renderProjects([
        { title: 'Terra — банк для фрилансеров', role: 'Продуктовый дизайн · дизайн-система', year: '2025', description: 'Личный кабинет и мобильное приложение: счета, налоги, выплаты по договорам.', cover: '/static/assets/img/works/terra.svg', url: 'https://example.com/terra', tags: ['Fintech', 'Design System'] },
        { title: 'Кофейня «Полдень»', role: 'Айдентика · упаковка · сайт', year: '2025', description: 'Айдентика городской кофейни: знак, палитра, стаканы, вывеска и сайт с меню.', cover: '/static/assets/img/works/polden.svg', tags: ['Branding', 'Web'] },
        { title: 'Atlas — аналитика для агентств', role: 'UX/UI · исследование', year: '2024', description: 'Дашборд, который читают без обучения.', cover: '/static/assets/img/works/atlas.svg', tags: ['SaaS', 'Dashboard'] },
        { title: 'Тихий дом — книжная серия', role: 'Типографика · вёрстка', year: '2024', description: 'Обложки и внутренние блоки для серии нон-фикшн.', cover: '/static/assets/img/works/tihiy-dom.svg', tags: ['Editorial'] }
      ]);
      renderGallery([
        { title: 'Terra / экраны', caption: 'Дизайн-система', src: '/static/assets/img/works/terra.svg' },
        { title: 'Полдень / знак', caption: 'Логотип кофейни', src: '/static/assets/img/works/polden.svg' },
        { title: 'Atlas / дашборд', caption: 'Плотный экран аналитики', src: '/static/assets/img/works/atlas.svg' },
        { title: 'Тихий дом / обложки', caption: 'Серия книг', src: '/static/assets/img/works/tihiy-dom.svg' },
        { title: 'Плакаты', caption: 'Серия «Форма и шум»', src: '/static/assets/img/works/plakaty.svg' }
      ]);
      renderLinks([
        { label: 'GitHub', url: 'https://github.com/orlova-design', icon: 'github' },
        { label: 'Behance', url: 'https://behance.net/orlovadesign', icon: 'behance' },
        { label: 'Telegram', url: 'https://t.me/orlova_design', icon: 'telegram' },
        { label: 'Dribbble', url: 'https://dribbble.com/orlova', icon: 'dribbble' }
      ]);
    }
    drawQr(window.location.origin + '/');
    observeReveals(document);
  }

  loadSite();
})();
