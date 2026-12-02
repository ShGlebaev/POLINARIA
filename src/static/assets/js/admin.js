/* ============================================================
   Админ-панель: вход, заявки, проекты, галерея, ссылки, настройки
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const state = {
    settings: {},
    projects: [],
    gallery: [],
    links: [],
    requests: [],
    counts: {},
    filter: 'all',
    search: '',
    openId: null,
    tab: 'requests'
  };

  const STATUS = {
    new: { label: 'Новая', cls: 'status-new' },
    in_progress: { label: 'В работе', cls: 'status-in_progress' },
    done: { label: 'Завершена', cls: 'status-done' },
    spam: { label: 'Спам', cls: 'status-spam' }
  };

  const ICONS = {
    github: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.9-1.29 2.74-1.02 2.74-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>',
    behance: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.2 6.3c1.9 0 3 .9 3 2.6 0 1-.5 1.7-1.3 2.1 1.1.3 1.7 1.2 1.7 2.5 0 1.9-1.3 3-3.5 3H3V6.3h6.2Zm-3.6 3.9h3c.8 0 1.2-.4 1.2-1.1s-.4-1-1.2-1h-3v2.1Zm0 4.4h3.3c.9 0 1.3-.4 1.3-1.2s-.5-1.2-1.4-1.2H5.6v2.4ZM15.2 7h5.4v1.4h-5.4V7Zm2.7 2.7c2.2 0 3.6 1.6 3.6 4v.5h-5.3c.2 1 .9 1.5 1.9 1.5.8 0 1.3-.3 1.6-.8h1.7c-.4 1.5-1.7 2.4-3.3 2.4-2.2 0-3.7-1.6-3.7-3.8s1.4-3.8 3.5-3.8Zm-1.7 3.1h3.5c-.1-1-.8-1.6-1.7-1.6s-1.6.6-1.8 1.6Z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.8 4.3 18.9 18c-.2 1-.8 1.2-1.6.8l-4.4-3.3-2.1 2c-.2.2-.4.4-.9.4l.3-4.5 8.2-7.4c.4-.3-.1-.5-.6-.2L7.7 12.4 3.3 11c-1-.3-1-1 .2-1.4l17-6.5c.8-.3 1.5.2 1.3 1.2Z"/></svg>',
    dribbble: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9.5"/><path d="M5 6.5c3.6 3.9 8.3 5.6 14.4 4.5M3 13.4c5.2-.4 9.6 1.4 12.6 6.3M8.6 3c2.9 4 4.7 8.3 5.1 14.8"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    vk: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.8 17.2c-5.3 0-8.6-3.7-8.8-9.7h2.7c.1 4.4 2.1 6.3 3.6 6.7V7.5h2.6v3.8c1.4-.2 2.9-1.9 3.4-3.8h2.6c-.4 2.3-1.9 4-3 4.7 1.1.6 2.8 2.1 3.5 5h-2.9c-.5-1.7-1.9-3-3.6-3.2v3.2h-.1Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    figma: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 3h3v6H9a3 3 0 1 1 0-6Zm3 0h3a3 3 0 1 1 0 6h-3V3Zm3 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM9 10h3v6H9a3 3 0 0 1 0-6Zm0 7h3v3a3 3 0 1 1-3-3Z"/></svg>',
    site: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>'
  };

  const icon = n => ICONS[(n || 'link').toLowerCase()] || ICONS.link;

  /* ---------------- утилиты ---------------- */

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function fmtDate(raw) {
    // SQLite отдаёт UTC в формате 'YYYY-MM-DD HH:MM:SS'
    const date = new Date(String(raw).replace(' ', 'T') + 'Z');
    if (isNaN(date)) return raw;
    const now = Date.now();
    const diff = (now - date.getTime()) / 1000;
    if (diff < 60) return 'только что';
    if (diff < 3600) return `${Math.floor(diff / 60)} мин назад`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} ч назад`;
    return date.toLocaleString('ru-RU', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  let toastTimer;
  function toast(message, isError) {
    const node = $('#toast');
    node.textContent = message;
    node.classList.toggle('is-error', Boolean(isError));
    node.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('is-visible'), 3200);
  }

  async function api(method, path, body) {
    const opts = { method, headers: { Accept: 'application/json' }, credentials: 'same-origin' };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    if (res.status === 401) {
      showLogin();
      throw new Error('Сессия истекла — войдите снова');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Ошибка ${res.status}`);
    return data;
  }

  /* ---------------- вход / выход ---------------- */

  function showLogin() {
    $('#adminApp').hidden = true;
    $('#loginScreen').hidden = false;
    $('#loginScreen').style.display = '';
  }

  async function showApp() {
    $('#loginScreen').hidden = true;
    $('#loginScreen').style.display = 'none';
    $('#adminApp').hidden = false;
    await refreshAll();
  }

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusBox = $('#loginStatus');
    statusBox.className = 'form-status';
    const password = $('#loginPassword').value;
    try {
      await api('POST', '/api/login', { password });
      $('#loginPassword').value = '';
      await showApp();
    } catch (err) {
      statusBox.textContent = err.message || 'Неверный пароль';
      statusBox.className = 'form-status is-visible err';
      $('#loginPassword').select();
    }
  });

  $('#logoutBtn').addEventListener('click', async () => {
    try { await api('POST', '/api/logout'); } catch (_) { /* уже вышли */ }
    showLogin();
    toast('Вы вышли из панели');
  });

  /* ---------------- вкладки ---------------- */

  const TITLES = {
    requests: 'Заявки',
    projects: 'Проекты',
    gallery: 'Галерея',
    links: 'Ссылки и соцсети',
    settings: 'Настройки'
  };

  function switchTab(tab) {
    state.tab = tab;
    $$('.nav-item').forEach(b => b.classList.toggle('is-active', b.dataset.tab === tab));
    $$('.view').forEach(v => (v.hidden = v.dataset.view !== tab));
    $('#viewTitle').textContent = TITLES[tab] || tab;
    $('.admin-side').classList.remove('is-open');
  }

  $$('.nav-item').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  $('#adminBurger').addEventListener('click', () => $('.admin-side').classList.toggle('is-open'));

  /* ---------------- загрузка данных ---------------- */

  async function refreshAll() {
    try {
      const data = await api('GET', '/api/admin/overview');
      state.settings = data.settings || {};
      state.counts = data.counts || {};
      state.projects = data.projects || [];
      state.gallery = data.gallery || [];
      state.links = data.links || [];
      state.requests = data.requests || [];
      renderStats();
      renderRequests();
      renderProjectsAdmin();
      renderGalleryAdmin();
      renderLinksAdmin();
      fillSettingsForm();
      const badge = $('#badgeRequests');
      const unread = data.unread || 0;
      badge.textContent = unread;
      badge.hidden = unread === 0;
      $('#topStatus').textContent = 'Подключено к серверу';
    } catch (err) {
      if (err.message !== 'Сессия истекла — войдите снова') {
        $('#topStatus').textContent = 'Нет связи с сервером';
        toast(err.message, true);
      }
    }
  }

  async function loadRequests() {
    try {
      const data = await api('GET', `/api/admin/requests?status=${state.filter}`);
      state.requests = data.items || [];
      renderRequests();
    } catch (err) {
      toast(err.message, true);
    }
  }

  /* ---------------- заявки ---------------- */

  function renderStats() {
    const c = state.counts || {};
    const row = $('#statsRow');
    row.innerHTML = `
      <div class="stat-card highlight"><span>Новые заявки</span><b>${c.new || 0}</b></div>
      <div class="stat-card"><span>В работе</span><b>${c.in_progress || 0}</b></div>
      <div class="stat-card"><span>Завершено</span><b>${c.done || 0}</b></div>
      <div class="stat-card"><span>Всего обращений</span><b>${c.total || 0}</b></div>`;
  }

  function filteredRequests() {
    const q = state.search.trim().toLowerCase();
    if (!q) return state.requests;
    return state.requests.filter(r =>
      [r.name, r.email, r.message, r.budget].join(' ').toLowerCase().includes(q));
  }

  function renderRequests() {
    const list = $('#requestsList');
    const items = filteredRequests();
    if (!items.length) {
      list.innerHTML = '<div class="empty">Пока нет заявок по этому фильтру. Форма на сайте — сразу сюда.</div>';
      return;
    }
    list.innerHTML = items.map(r => {
      const st = STATUS[r.status] || STATUS.new;
      const initials = (r.name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
      const open = state.openId === r.id;
      return `
      <article class="request-card ${r.status === 'new' ? 'is-new' : ''} ${open ? 'is-open' : ''}" data-id="${r.id}">
        <div class="request-head">
          <div class="request-person">
            <span class="avatar">${esc(initials)}</span>
            <div style="min-width:0">
              <div class="request-name">
                ${esc(r.name)}
                <span class="status-pill ${st.cls}">${st.label}</span>
                <span style="font-weight:400;color:var(--muted);font-size:12px">№${r.id}</span>
              </div>
              <div class="request-sub">${esc(r.email)}${r.budget ? ' · ' + esc(r.budget) : ''} · ${fmtDate(r.created_at)}</div>
            </div>
          </div>
          <button class="request-arrow" data-toggle="${r.id}" aria-label="Показать заявку">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
          </button>
        </div>
        <div class="request-body">
          <p class="request-message">${esc(r.message)}</p>
          <div class="request-meta">
            <span>Получено: ${esc(r.created_at)} UTC</span>
            <span>·</span>
            <a href="mailto:${esc(r.email)}">Ответить письмом</a>
            ${r.note ? `<span>·</span><span>Заметка: ${esc(r.note)}</span>` : ''}
          </div>
          <div class="request-controls">
            <select data-status-for="${r.id}" aria-label="Статус заявки">
              ${Object.entries(STATUS).map(([k, v]) =>
                `<option value="${k}" ${k === r.status ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
            <input data-note-for="${r.id}" placeholder="Личная заметка (видна только вам)" value="${esc(r.note)}">
            <button class="mini-btn" data-save="${r.id}">Сохранить</button>
            <button class="mini-btn danger" data-delete="${r.id}">Удалить</button>
          </div>
        </div>
      </article>`;
    }).join('');

    list.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
      const id = Number(b.dataset.toggle);
      state.openId = state.openId === id ? null : id;
      renderRequests();
    }));
    list.querySelectorAll('[data-save]').forEach(b => b.addEventListener('click', async () => {
      const id = Number(b.dataset.save);
      const status = list.querySelector(`[data-status-for="${id}"]`).value;
      const note = list.querySelector(`[data-note-for="${id}"]`).value;
      try {
        await api('PATCH', `/api/admin/requests/${id}`, { status, note });
        toast('Заявка обновлена');
        await refreshAll();
      } catch (err) { toast(err.message, true); }
    }));
    list.querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', async () => {
      const id = Number(b.dataset.delete);
      if (!confirm(`Удалить заявку №${id}? Действие необратимо.`)) return;
      try {
        await api('DELETE', `/api/admin/requests/${id}`);
        toast('Заявка удалена');
        await refreshAll();
      } catch (err) { toast(err.message, true); }
    }));
  }

  $$('#requestTabs .chip').forEach(chip => chip.addEventListener('click', () => {
    state.filter = chip.dataset.status;
    $$('#requestTabs .chip').forEach(c => c.classList.toggle('is-active', c === chip));
    loadRequests();
  }));

  $('#requestSearch').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderRequests();
  });

  /* ---------------- проекты ---------------- */

  function renderProjectsAdmin() {
    const grid = $('#projectsAdmin');
    if (!state.projects.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1">Проектов пока нет. Добавьте первый — он появится на главной.</div>';
      return;
    }
    grid.innerHTML = state.projects.map(p => `
      <article class="card-item">
        <div class="card-media">
          ${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy">` : ''}
        </div>
        <div class="card-body">
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.role || '')}${p.year ? ' · ' + esc(p.year) : ''}</p>
          ${p.visible ? '' : '<span class="tag tag-hidden">скрыт</span>'}
          <div class="card-actions">
            <button class="mini-btn" data-edit-project="${p.id}">Редактировать</button>
            <button class="mini-btn danger" data-del-project="${p.id}">Удалить</button>
          </div>
        </div>
      </article>`).join('');

    grid.querySelectorAll('[data-edit-project]').forEach(b =>
      b.addEventListener('click', () => projectModal(state.projects.find(p => p.id === Number(b.dataset.editProject)))));
    grid.querySelectorAll('[data-del-project]').forEach(b =>
      b.addEventListener('click', async () => {
        const id = Number(b.dataset.delProject);
        if (!confirm('Удалить проект? Он исчезнет с сайта.')) return;
        try {
          await api('DELETE', `/api/admin/projects/${id}`);
          toast('Проект удалён');
          await refreshAll();
        } catch (err) { toast(err.message, true); }
      }));
  }

  $('#addProject').addEventListener('click', () => projectModal(null));

  function projectModal(project) {
    const p = project || {};
    openModal(project ? 'Редактирование проекта' : 'Новый проект', `
      <div class="field"><label>Название <span class="req">*</span></label>
        <input name="title" required maxlength="160" value="${esc(p.title || '')}"></div>
      <div class="form-row">
        <div class="field"><label>Роль / что делали</label>
          <input name="role" maxlength="160" value="${esc(p.role || '')}" placeholder="Продуктовый дизайн · дизайн-система"></div>
        <div class="field"><label>Год</label>
          <input name="year" maxlength="16" value="${esc(p.year || '')}" placeholder="2025"></div>
      </div>
      <div class="field"><label>Описание</label>
        <textarea name="description" rows="3" maxlength="1200">${esc(p.description || '')}</textarea></div>
      <div class="field"><label>Теги (через запятую)</label>
        <input name="tags" value="${esc((p.tags || []).join(', '))}" placeholder="Fintech, Design System"></div>
      <div class="field"><label>Ссылка на проект или GitHub</label>
        <input name="url" type="url" value="${esc(p.url || '')}" placeholder="https://github.com/..."></div>
      <div class="field"><label>Обложка</label>
        <div class="upload-row">
          <img class="thumb" id="coverPreview" src="${esc(p.cover || '/static/assets/img/favicon.svg')}" alt="">
          <span class="file-btn btn btn-outline btn-sm">Загрузить файл<input type="file" id="coverFile" accept="image/*"></span>
          <input name="cover" style="flex:1 1 220px;height:36px;padding:0 10px;border:1px solid var(--line);border-radius:8px;font:inherit;font-size:13px" value="${esc(p.cover || '')}" placeholder="/uploads/...">
        </div>
      </div>
      <div class="field"><label><input type="checkbox" name="visible" ${p.visible === false ? '' : 'checked'}> Показывать на сайте</label></div>
      <div class="modal-actions">
        <button class="btn btn-outline" type="button" data-close="1">Отмена</button>
        <button class="btn btn-primary" type="submit">Сохранить</button>
      </div>
    `, async (form) => {
      const fd = new FormData(form);
      const payload = {
        title: fd.get('title'),
        role: fd.get('role'),
        year: fd.get('year'),
        description: fd.get('description'),
        url: fd.get('url'),
        cover: fd.get('cover'),
        tags: String(fd.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean),
        visible: Boolean(fd.get('visible'))
      };
      const id = p.id;
      await api(id ? 'PUT' : 'POST', id ? `/api/admin/projects/${id}` : '/api/admin/projects', payload);
      toast(id ? 'Проект обновлён' : 'Проект добавлен');
      await refreshAll();
    }, (form) => {
      bindUpload(form.querySelector('#coverFile'), form.querySelector('[name=cover]'), form.querySelector('#coverPreview'));
    });
  }

  /* ---------------- галерея ---------------- */

  function renderGalleryAdmin() {
    const grid = $('#galleryAdmin');
    if (!state.gallery.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1">В галерее пока пусто. Добавьте 3–5 изображений.</div>';
      return;
    }
    grid.innerHTML = state.gallery.map(g => `
      <article class="card-item">
        <div class="card-media"><img src="${esc(g.src)}" alt="" loading="lazy"></div>
        <div class="card-body">
          <h3>${esc(g.title || 'Без названия')}</h3>
          <p>${esc(g.caption || '')}</p>
          ${g.visible ? '' : '<span class="tag tag-hidden">скрыто</span>'}
          <div class="card-actions">
            <button class="mini-btn" data-edit-photo="${g.id}">Изменить</button>
            <button class="mini-btn danger" data-del-photo="${g.id}">Удалить</button>
          </div>
        </div>
      </article>`).join('');

    grid.querySelectorAll('[data-edit-photo]').forEach(b =>
      b.addEventListener('click', () => photoModal(state.gallery.find(g => g.id === Number(b.dataset.editPhoto)))));
    grid.querySelectorAll('[data-del-photo]').forEach(b =>
      b.addEventListener('click', async () => {
        const id = Number(b.dataset.delPhoto);
        if (!confirm('Удалить фотографию из галереи?')) return;
        try {
          await api('DELETE', `/api/admin/gallery/${id}`);
          toast('Фото удалено');
          await refreshAll();
        } catch (err) { toast(err.message, true); }
      }));
  }

  $('#addPhoto').addEventListener('click', () => photoModal(null));

  function photoModal(item) {
    const g = item || {};
    openModal(item ? 'Редактирование фото' : 'Новое фото в галерее', `
      <div class="field"><label>Название</label>
        <input name="title" maxlength="160" value="${esc(g.title || '')}" placeholder="Terra / экраны"></div>
      <div class="field"><label>Подпись</label>
        <input name="caption" maxlength="300" value="${esc(g.caption || '')}" placeholder="Дизайн-система личного кабинета"></div>
      <div class="field"><label>Изображение <span class="req">*</span></label>
        <div class="upload-row">
          <img class="thumb" id="photoPreview" src="${esc(g.src || '/static/assets/img/favicon.svg')}" alt="">
          <span class="file-btn btn btn-outline btn-sm">Загрузить файл<input type="file" id="photoFile" accept="image/*"></span>
          <input name="src" style="flex:1 1 220px;height:36px;padding:0 10px;border:1px solid var(--line);border-radius:8px;font:inherit;font-size:13px" value="${esc(g.src || '')}" placeholder="/uploads/...">
        </div>
      </div>
      <div class="field"><label><input type="checkbox" name="visible" ${g.visible === false ? '' : 'checked'}> Показывать на сайте</label></div>
      <div class="modal-actions">
        <button class="btn btn-outline" type="button" data-close="1">Отмена</button>
        <button class="btn btn-primary" type="submit">Сохранить</button>
      </div>
    `, async (form) => {
      const fd = new FormData(form);
      const payload = {
        title: fd.get('title'),
        caption: fd.get('caption'),
        src: fd.get('src'),
        visible: Boolean(fd.get('visible'))
      };
      if (!payload.src) throw new Error('Загрузите изображение или укажите ссылку');
      const id = g.id;
      await api(id ? 'PUT' : 'POST', id ? `/api/admin/gallery/${id}` : '/api/admin/gallery', payload);
      toast(id ? 'Фото обновлено' : 'Фото добавлено');
      await refreshAll();
    }, (form) => {
      bindUpload(form.querySelector('#photoFile'), form.querySelector('[name=src]'), form.querySelector('#photoPreview'));
    });
  }

  /* ---------------- ссылки ---------------- */

  function renderLinksAdmin() {
    const box = $('#linksAdmin');
    if (!state.links.length) {
      box.innerHTML = '<div class="empty">Ссылок нет. Добавьте GitHub, Telegram, Behance и почту.</div>';
      return;
    }
    box.innerHTML = state.links.map(l => `
      <div class="link-row" data-id="${l.id}">
        <span class="link-icon">${icon(l.icon)}</span>
        <div style="min-width:0">
          <div class="link-label">${esc(l.label)} ${l.visible ? '' : '<span class="tag tag-hidden">скрыта</span>'}</div>
        </div>
        <div class="link-url">
          <a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:none">${esc(l.url)}</a>
        </div>
        <div class="link-actions">
          <button class="mini-btn" data-edit-link="${l.id}">Изменить</button>
          <button class="mini-btn danger" data-del-link="${l.id}">Удалить</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('[data-edit-link]').forEach(b =>
      b.addEventListener('click', () => linkModal(state.links.find(l => l.id === Number(b.dataset.editLink)))));
    box.querySelectorAll('[data-del-link]').forEach(b =>
      b.addEventListener('click', async () => {
        const id = Number(b.dataset.delLink);
        if (!confirm('Удалить ссылку?')) return;
        try {
          await api('DELETE', `/api/admin/links/${id}`);
          toast('Ссылка удалена');
          await refreshAll();
        } catch (err) { toast(err.message, true); }
      }));
  }

  $('#addLink').addEventListener('click', () => linkModal(null));

  function linkModal(link) {
    const l = link || {};
    openModal(link ? 'Редактирование ссылки' : 'Новая ссылка', `
      <div class="field"><label>Название <span class="req">*</span></label>
        <input name="label" required maxlength="80" value="${esc(l.label || '')}" placeholder="GitHub"></div>
      <div class="field"><label>Адрес <span class="req">*</span></label>
        <input name="url" required maxlength="500" value="${esc(l.url || '')}" placeholder="https://github.com/username"></div>
      <div class="form-row">
        <div class="field"><label>Иконка</label>
          <select name="icon">
            ${['github', 'behance', 'telegram', 'dribbble', 'instagram', 'vk', 'mail', 'figma', 'site', 'link']
              .map(k => `<option value="${k}" ${k === (l.icon || 'link') ? 'selected' : ''}>${k}</option>`).join('')}
          </select></div>
        <div class="field"><label>Тип</label>
          <select name="kind">
            ${['social', 'code', 'contact'].map(k =>
              `<option value="${k}" ${k === (l.kind || 'social') ? 'selected' : ''}>${k}</option>`).join('')}
          </select></div>
      </div>
      <div class="field"><label><input type="checkbox" name="visible" ${l.visible === false ? '' : 'checked'}> Показывать на сайте</label></div>
      <div class="modal-actions">
        <button class="btn btn-outline" type="button" data-close="1">Отмена</button>
        <button class="btn btn-primary" type="submit">Сохранить</button>
      </div>
    `, async (form) => {
      const fd = new FormData(form);
      const payload = {
        label: fd.get('label'), url: fd.get('url'), icon: fd.get('icon'),
        kind: fd.get('kind'), visible: Boolean(fd.get('visible'))
      };
      const id = l.id;
      await api(id ? 'PUT' : 'POST', id ? `/api/admin/links/${id}` : '/api/admin/links', payload);
      toast(id ? 'Ссылка обновлена' : 'Ссылка добавлена');
      await refreshAll();
    });
  }

  /* ---------------- настройки ---------------- */

  function fillSettingsForm() {
    const form = $('#settingsForm');
    Object.entries(state.settings).forEach(([key, value]) => {
      const field = form.elements.namedItem(key);
      if (field && typeof value === 'string') field.value = value;
    });
    const portraitPreview = $('#portraitPreview');
    if (portraitPreview) portraitPreview.src = state.settings.portrait || '/static/assets/img/portrait.svg';
    const aboutPreview = $('#aboutPreview');
    if (aboutPreview) aboutPreview.src = state.settings.about_photo || '/static/assets/img/photo/workspace.jpg';
    const pf = $('#portraitFile');
    if (pf && !pf.__bound) { bindUpload(pf, $('#s_portrait'), portraitPreview); pf.__bound = true; }
    const af = $('#aboutFile');
    if (af && !af.__bound) { bindUpload(af, $('#s_about_photo'), aboutPreview); af.__bound = true; }
  }

  $('#settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = {};
    $$('input, textarea', form).forEach(inp => {
      if (inp.name) data[inp.name] = inp.value;
    });
    try {
      await api('PUT', '/api/admin/settings', data);
      $('#settingsStatus').textContent = 'Сохранено только что';
      toast('Настройки сохранены');
      await refreshAll();
      $('#settingsStatus').textContent = 'Сохранено только что';
    } catch (err) { toast(err.message, true); }
  });

  $('#passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = {
      current_password: form.elements.current_password.value,
      new_password: form.elements.new_password.value
    };
    try {
      await api('PUT', '/api/admin/settings', payload);
      form.reset();
      $('#passwordStatus').textContent = 'Пароль изменён';
      toast('Пароль обновлён');
    } catch (err) {
      $('#passwordStatus').textContent = err.message;
      toast(err.message, true);
    }
  });

  /* ---------------- модальное окно ---------------- */

  const modal = $('#modal');
  let modalSubmit = null;

  function openModal(title, innerHtml, onSubmit, onReady) {
    $('#modalTitle').textContent = title;
    const form = $('#modalForm');
    form.innerHTML = innerHtml;
    modal.hidden = false;
    modalSubmit = onSubmit;
    if (onReady) onReady(form);
    const first = form.querySelector('input, textarea, select');
    if (first) setTimeout(() => first.focus(), 60);
  }

  function closeModal() {
    modal.hidden = true;
    $('#modalForm').innerHTML = '';
    modalSubmit = null;
  }

  $$('[data-close]').forEach(node => node.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  $('#modalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!modalSubmit) return;
    const submitBtn = e.target.querySelector('button[type=submit]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await modalSubmit(e.target);
      closeModal();
    } catch (err) {
      toast(err.message, true);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  /* ---------------- загрузка файлов ---------------- */

  function bindUpload(input, targetInput, preview) {
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        toast('Файл больше 8 МБ', true);
        input.value = '';
        return;
      }
      const fd = new FormData();
      fd.append('file', file);
      try {
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Не удалось загрузить файл');
        targetInput.value = data.url;
        if (preview) preview.src = data.url;
        toast('Файл загружен');
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  /* ---------------- старт ---------------- */

  async function boot() {
    try {
      const res = await fetch('/api/session', { credentials: 'same-origin' });
      const data = await res.json();
      if (data.authenticated) await showApp();
      else showLogin();
    } catch (_) {
      showLogin();
    }
  }

  boot();
})();
