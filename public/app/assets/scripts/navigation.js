(() => {
  const app = () => window.MiGranjaApp;
  const auth = () => window.MiGranjaAuth;
  const shell = document.getElementById('app-shell');
  const siteBar = document.getElementById('site-bar');
  const menuToggle = document.getElementById('menu-toggle');
  const menuBackdrop = document.getElementById('menu-backdrop');
  let toastTimer;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const fmtDate = value => value ? new Date(`${value}T12:00:00`).toLocaleDateString('es-PE') : 'Sin fecha';
  const data = () => auth().getData();
  const toast = message => {
    shell.querySelector('.toast')?.remove();
    const element = document.createElement('div'); element.className = 'toast'; element.role = 'status'; element.textContent = message; shell.append(element);
    clearTimeout(toastTimer); toastTimer = setTimeout(() => element.remove(), 3200);
  };
  function closeMenu() {
    siteBar.classList.remove('menu-open'); menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menú'); menuBackdrop.hidden = true;
  }
  const listRow = (title, detail, route) => `<button class="list-row" data-route="${route}"><span><strong>${esc(title)}</strong><small>${esc(detail)}</small></span><span>›</span></button>`;
  function renderDataScreens(route) {
    const d = data();
    const root = document.getElementById('screen-root');
    if (route === 'inicio/resumen') {
      const pending = d.vaccinations.filter(v => v.status !== 'Aplicada').length;
      const alertCount = pending;
      root.querySelector('.summary-grid')?.replaceChildren();
      const grid = root.querySelector('.summary-grid');
      if (grid) grid.innerHTML = [
        ['animals', 'Animales', 'animales/listado'], ['lots', 'Lotes', 'lotes/listado'],
        ['vaccinations', 'Vacunas pendientes', 'vacunacion/proximas'], ['alerts', 'Alertas', 'inicio/alertas']
      ].map(([key, label, target]) => `<button type="button" data-route="${target}"><strong>${key === 'alerts' ? alertCount : key === 'vaccinations' ? pending : d[key].length}</strong><span>${label}</span></button>`).join('');
      return;
    }
    if (route === 'animales/listado') {
      const list = root.querySelector('[data-search-list]');
      if (list) list.innerHTML = d.animals.length ? d.animals.map(a => listRow(a.code, `${a.breed || 'Raza no indicada'} · ${a.lot || 'Sin lote'} · ${a.status || 'Activo'}`, 'animales/detalle')).join('') : '<p class="empty-state muted">Todavía no has registrado animales. Usa “Registrar animal” para agregar el primero.</p>';
    }
    if (route === 'lotes/listado') {
      const list = root.querySelector('[data-search-list]');
      if (list) list.innerHTML = d.lots.length ? d.lots.map(l => listRow(l.name, `${d.animals.filter(a => a.lotId === l.id || a.lot === l.name).length} animales · ${l.location || 'Sin ubicación'}`, 'lotes/detalle')).join('') : '<p class="empty-state muted">Todavía no has creado lotes.</p>';
    }
    if (route === 'alimentacion/listado') {
      const list = root.querySelector('.legacy-list');
      if (list) list.innerHTML = d.feedings.length ? d.feedings.map(f => listRow(fmtDate(f.date), `${f.time || ''} · ${f.targetName} · ${f.type} · ${f.quantity} ${f.unit}`, 'alimentacion/detalle')).join('') : '<p class="empty-state muted">No hay registros de alimentación.</p>';
    }
    if (route === 'vacunacion/listado') {
      const rows = d.vaccinations.length ? d.vaccinations.map(v => listRow(v.targetName, `⚕ ${v.vaccine} · ${fmtDate(v.date)} · ${(v.status || 'Pendiente').toUpperCase()}`, 'vacunacion/detalle')).join('') : '<p class="empty-state muted">No hay vacunaciones registradas.</p>';
      root.querySelectorAll('.list-row[data-route="vacunacion/detalle"]').forEach(el => el.remove());
      const chips = root.querySelector('.chip-row'); if (chips) chips.insertAdjacentHTML('afterend', rows);
    }
    if (route === 'vacunacion/proximas') {
      root.querySelectorAll('.list-row').forEach(el => el.remove());
      const pending = d.vaccinations.filter(v => v.status !== 'Aplicada');
      const first = root.querySelector('.eyebrow');
      if (first) first.insertAdjacentHTML('afterend', pending.length ? pending.map(v => listRow(`${v.targetName} · ${fmtDate(v.date)}`, `⚕ ${v.vaccine}`, 'vacunacion/detalle')).join('') : '<p class="empty-state muted">No tienes vacunas pendientes.</p>');
    }
    if (route === 'manejo/ubicaciones') {
      const existing = [...root.querySelectorAll('.list-row')]; existing.forEach(el => { if (!el.textContent.includes('Buscar animal/lote')) el.remove(); });
      const anchor = root.querySelector('.list-row');
      if (anchor) anchor.insertAdjacentHTML('afterend', d.lots.length ? d.lots.map(l => listRow(l.location || 'Sin ubicación', `${l.name} · ${d.animals.filter(a => a.lotId === l.id || a.lot === l.name).length} animales`, 'manejo/detalle-ubicacion')).join('') : '<p class="empty-state muted">No hay ubicaciones registradas.</p>');
    }
    if (route === 'manejo/movimientos') {
      root.querySelectorAll('[data-route="manejo/detalle-movimiento"]').forEach(el => el.remove());
      const rows = d.movements.length ? d.movements.map(m => listRow(m.targetName, `${m.origin} → ${m.destination} · ${fmtDate(m.date)} ${m.time || ''}`, 'manejo/detalle-movimiento')).join('') : '<p class="empty-state muted">No hay movimientos registrados.</p>';
      const first = root.querySelector('.chip-row'); if (first) first.insertAdjacentHTML('afterend', rows);
    }
    if (route === 'reportes/resumen-operativo') {
      const stats = root.querySelector('.stat-grid');
      if (stats) {
        const counts = stats.querySelectorAll('strong'); if (counts[0]) counts[0].textContent = d.animals.length; if (counts[1]) counts[1].textContent = d.lots.length;
      }
      const card = [...root.querySelectorAll('.card')].find(el => el.textContent.includes('Registros esta semana'));
      if (card) {
        const values = card.querySelectorAll('.detail-row strong');
        [d.feedings.length, d.vaccinations.length, d.movements.length].forEach((value, i) => { if (values[i]) values[i].textContent = value; });
      }
    }
    if (route === 'inicio/alertas') {
      const pending = d.vaccinations.filter(v => v.status !== 'Aplicada').length;
      const p = root.querySelector('.card p'); if (p) p.textContent = `${pending} vacunas pendientes y ${d.animals.length === 0 ? 0 : d.animals.filter(a => !a.lotId && !a.lot).length} animales sin lote`;
      const badges = root.querySelectorAll('.badge'); if (badges[0]) badges[0].textContent = `${pending} pendientes ›`; if (badges[1]) badges[1].textContent = `${pending} pendientes ›`;
    }
    if (route === 'reportes/reporte-generado') {
      const values = root.querySelectorAll('.report-table .detail-row strong');
      const pending = d.vaccinations.filter(v => v.status !== 'Aplicada').length;
      [d.animals.length, d.feedings.length, d.vaccinations.length, d.movements.length, pending].forEach((value, i) => { if (values[i]) values[i].textContent = value; });
    }
    if (route === 'reportes/buscar') {
      const list = root.querySelector('[data-search-list]');
      if (list) list.innerHTML = [
        d.animals.length ? `<div class="search-group"><p class="eyebrow">Animales</p>${d.animals.map(a => listRow(`${a.code} · ${a.breed}`, a.lot || 'Sin lote', 'animales/detalle')).join('')}</div>` : '',
        d.lots.length ? `<div class="search-group"><p class="eyebrow">Lotes</p>${d.lots.map(l => listRow(l.name, l.location || 'Sin ubicación', 'lotes/detalle')).join('')}</div>` : '',
        d.vaccinations.length ? `<div class="search-group"><p class="eyebrow">Vacunaciones</p>${d.vaccinations.map(v => listRow(`Vacunación · ${v.targetName}`, v.vaccine, 'vacunacion/detalle')).join('')}</div>` : ''
      ].join('') || '<p class="empty-state muted">Todavía no hay información para buscar.</p>';
    }
    if (route === 'inicio/alertas-vacunas' || route === 'inicio/alertas-altas') {
      const pending = d.vaccinations.filter(v => v.status !== 'Aplicada');
      const list = root.querySelector('.list-group');
      if (list) list.innerHTML = pending.length ? pending.map(v => listRow(`${v.targetName} · ${v.vaccine}`, `Pendiente · ${fmtDate(v.date)}`, 'inicio/detalle-alerta')).join('') : '<p class="empty-state muted">No hay alertas pendientes.</p>';
      const label = root.querySelector('.eyebrow'); if (label) label.textContent = `Pendientes · ${pending.length}`;
    }
    if (route === 'historial/buscar') {
      const card = root.querySelector('.card');
      if (card) card.innerHTML = d.animals.length || d.lots.length ? [
        ...d.animals.slice(0, 2).map(a => listRow(a.code, `Animal · ${a.breed}`, 'historial/animal')),
        ...d.lots.slice(0, 1).map(l => listRow(l.name, `Lote · ${l.location || 'Sin ubicación'}`, 'historial/lote'))
      ].join('') : '<p class="empty-state muted">No hay búsquedas recientes ni registros todavía.</p>';
    }
    if (route === 'inicio/alertas-vacunas') {
      const pending = d.vaccinations.filter(v => v.status !== 'Aplicada');
      root.querySelectorAll('.list-row').forEach(el => el.remove());
      const heading = [...root.querySelectorAll('.eyebrow')].find(el => el.textContent.includes('Pendientes'));
      if (heading) { heading.textContent = `Pendientes · ${pending.length}`; heading.insertAdjacentHTML('afterend', pending.map(v => listRow(v.targetName, `${v.vaccine} · ${fmtDate(v.date)}`, 'inicio/detalle-alerta')).join('') || '<p class="empty-state muted">No hay vacunas pendientes.</p>'); }
    }
    if (route === 'animales/detalle') {
      const animal = d.animals[0];
      if (!animal) root.querySelector('.screen').innerHTML = '<h2>Sin animales registrados</h2><p class="empty-state muted">Registra tu primer animal para consultar su ficha.</p><button class="btn btn--legacy btn--full" data-route="animales/registrar">Registrar animal</button>';
      else { const values = root.querySelectorAll('.detail-row > span:last-child'); [animal.code, animal.sex, animal.breed, animal.lot || 'Sin lote', animal.status || 'Activo', animal.location || 'Sin ubicación'].forEach((v, i) => { if (values[i]) values[i].textContent = v; }); }
    }
    if (route === 'lotes/detalle') {
      const lot = d.lots[0];
      if (!lot) root.querySelector('.screen').innerHTML = '<h2>Sin lotes registrados</h2><p class="empty-state muted">Crea tu primer lote para organizar tus animales.</p><button class="btn btn--legacy btn--full" data-route="lotes/crear">Crear lote</button>';
      else { const animals = d.animals.filter(a => a.lotId === lot.id || a.lot === lot.name); const values = root.querySelectorAll('.detail-row > span:last-child'); [animals.length, lot.location || 'Sin ubicación', lot.status || 'Activo'].forEach((v, i) => { if (values[i]) values[i].textContent = v; }); const rows = root.querySelectorAll('.list-row[data-route="animales/detalle"]'); rows.forEach(el => el.remove()); const h = [...root.querySelectorAll('h2')].find(el => el.textContent.includes('ANIMALES')); if (h) h.insertAdjacentHTML('afterend', animals.map(a => listRow(a.code, `${a.breed} · ${a.sex}`, 'animales/detalle')).join('') || '<p class="empty-state muted">Este lote todavía no tiene animales.</p>'); }
    }
    if (route === 'alimentacion/detalle') {
      const item = d.feedings[0]; if (!item) root.querySelector('.screen').innerHTML = '<h2>Sin registros de alimentación</h2><p class="empty-state muted">Registra una actividad de alimentación para consultar sus detalles.</p>';
      else { const vals = root.querySelectorAll('.list-group .list-row, .list-group .select-like, .list-group .field p'); const texts = [item.targetName, item.type, `${item.quantity} ${item.unit}`, fmtDate(item.date), item.time || 'Sin hora', '']; vals.forEach((el, i) => { if (texts[i] !== undefined) el.textContent = texts[i]; }); }
    }
    if (route === 'vacunacion/detalle') {
      const item = d.vaccinations[0]; if (!item) root.querySelector('.screen').innerHTML = '<h2>Sin vacunaciones registradas</h2><p class="empty-state muted">Registra una vacunación para consultar sus detalles.</p>';
      else { const vals = root.querySelectorAll('.list-row, .select-like, .field p'); [item.targetName, item.vaccine, item.dose, fmtDate(item.date), ''].forEach((v, i) => { if (vals[i]) vals[i].textContent = v; }); }
    }
    if (route === 'manejo/detalle-movimiento') {
      const item = d.movements[0]; if (!item) root.querySelector('.screen').innerHTML = '<h2>Sin movimientos registrados</h2><p class="empty-state muted">Registra un movimiento para consultar su detalle.</p>';
      else { const strong = root.querySelectorAll('.card strong'); if (strong[0]) strong[0].textContent = item.targetName; if (strong[1]) strong[1].textContent = item.origin; if (strong[2]) strong[2].textContent = item.destination; const detail = root.querySelector('.detail-row strong'); if (detail) detail.textContent = `${fmtDate(item.date)} · ${item.time || ''}`; }
    }
    if (route === 'manejo/detalle-ubicacion') {
      const lot = d.lots[0]; if (!lot) root.querySelector('.screen').innerHTML = '<h2>Sin ubicaciones</h2><p class="empty-state muted">Crea un lote y asigna una ubicación para verla aquí.</p>';
      else { const animals = d.animals.filter(a => a.lotId === lot.id || a.lot === lot.name); const heading = root.querySelector('.card strong'); if (heading) heading.textContent = lot.location || 'Sin ubicación'; const badge = root.querySelector('.badge'); if (badge) badge.textContent = `${animals.length} animales`; const list = [...root.querySelectorAll('.card')].find(el => el.querySelector('.list-row')); if (list) list.innerHTML = animals.map(a => listRow(a.code, `${a.breed} · ${a.sex}`, 'animales/detalle')).join('') || '<p class="empty-state muted">No hay animales asignados a esta ubicación.</p>'; }
    }
    if (route === 'historial/animal' && !d.animals.length) root.querySelector('.timeline')?.replaceChildren(Object.assign(document.createElement('p'), { className: 'empty-state muted', textContent: 'No hay historial porque todavía no has registrado animales ni actividades.' }));
    if (route === 'historial/lote' && !d.lots.length) root.querySelector('.screen').innerHTML = '<h2>Sin historial de lotes</h2><p class="empty-state muted">Crea un lote y registra actividades para consultar su trazabilidad.</p>';
    const reportBadge = route === 'reportes/resumen-operativo' ? root.querySelector('.badge') : null;
    if (reportBadge) reportBadge.textContent = `${d.vaccinations.filter(v => v.status !== 'Aplicada').length} ›`;
    populateFormOptions(route, d);
  }
  function populateFormOptions(route, d) {
    const replaceOptions = (selector, items, valueOf, labelOf, placeholder) => {
      const select = document.querySelector(selector); if (!select) return;
      const previous = select.value;
      select.innerHTML = `<option value="">${placeholder}</option>` + items.map(item => `<option value="${esc(valueOf(item))}">${esc(labelOf(item))}</option>`).join('');
      if (items.some(item => String(valueOf(item)) === previous)) select.value = previous;
    };
    if (route === 'animales/registrar' || route === 'animales/editar') replaceOptions('#animal-lot, #edit-animal-lot', d.lots, l => l.id, l => l.name, 'Sin lote');
    if (route === 'alimentacion/registrar') replaceOptions('#feed-lot', d.lots, l => l.id, l => l.name, 'Selecciona un lote');
    if (route === 'vacunacion/registrar') replaceOptions('#vax-animal', [...d.animals, ...d.lots], x => x.code || x.id, x => x.code || x.name, 'Selecciona animal o lote');
    if (route === 'manejo/registrar-movimiento') replaceOptions('#move-animal', [...d.animals, ...d.lots], x => x.code || x.id, x => x.code || x.name, 'Selecciona animal o lote');
  }
  function saveRecord(route, form) {
    const d = data(); const val = id => document.getElementById(id)?.value?.trim() || '';
    if (route === 'animales/registrar') {
      const code = val('animal-code').toUpperCase();
      if (d.animals.some(a => a.code.toUpperCase() === code)) throw new Error('Ya existe un animal con ese código.');
      const lot = d.lots.find(l => l.id === val('animal-lot'));
      d.animals.push({ id: `animal-${Date.now()}`, code, breed: val('animal-breed'), sex: val('animal-sex'), birth: val('animal-birth'), lotId: lot?.id || '', lot: lot?.name || '', location: lot?.location || '', status: 'Activo' });
    } else if (route === 'lotes/crear') {
      const name = val('lot-name'); if (d.lots.some(l => l.name.toLowerCase() === name.toLowerCase())) throw new Error('Ya existe un lote con ese nombre.');
      d.lots.push({ id: `lot-${Date.now()}`, name, location: val('lot-location'), description: val('lot-description'), status: 'Activo' });
    } else if (route === 'alimentacion/registrar') {
      const lot = d.lots.find(l => l.id === val('feed-lot'));
      d.feedings.push({ id: `feed-${Date.now()}`, target: 'Lote', targetName: lot?.name || 'Sin lote', type: val('feed-type'), quantity: Number(val('feed-quantity')), unit: val('feed-unit') || 'kg', date: val('feed-date') || new Date().toISOString().slice(0, 10), time: val('feed-time') });
    } else if (route === 'vacunacion/registrar') {
      const targetName = val('vax-animal'); if (!targetName) throw new Error('Registra primero un animal o un lote para asignar la vacuna.');
      d.vaccinations.push({ id: `vax-${Date.now()}`, target: 'Animal/Lote', targetName, vaccine: val('vax-name'), dose: val('vax-dose'), date: val('vax-date'), status: 'Pendiente' });
    } else if (route === 'manejo/registrar-movimiento') {
      const targetName = val('move-animal'); if (!targetName) throw new Error('Registra primero un animal o un lote para crear un movimiento.');
      d.movements.push({ id: `move-${Date.now()}`, target: 'Animal/Lote', targetName, origin: val('move-origin'), destination: val('move-destination'), date: val('move-date'), time: val('move-time') });
    } else return false;
    auth().saveData(d);
    return true;
  }

  document.addEventListener('input', event => {
    if (!event.target.matches('[data-search-input]')) return;
    const screen = event.target.closest('.screen'); const list = screen?.querySelector('[data-search-list]'); if (!list) return;
    const query = event.target.value.trim().toLocaleLowerCase('es');
    const items = [...list.querySelectorAll(':scope > .list-row, :scope > .check-line, :scope > .search-group')]; let visible = 0;
    items.forEach(item => { item.hidden = !item.textContent.toLocaleLowerCase('es').includes(query); if (!item.hidden) visible++; });
    let empty = screen.querySelector('.search-empty');
    if (!empty) { empty = document.createElement('p'); empty.className = 'search-empty muted'; empty.textContent = 'No se encontraron resultados.'; list.insertAdjacentElement('afterend', empty); }
    empty.hidden = visible !== 0;
  });
  document.addEventListener('click', event => {
    if (event.target.closest('#menu-toggle')) { const opening = !siteBar.classList.contains('menu-open'); siteBar.classList.toggle('menu-open', opening); menuToggle.setAttribute('aria-expanded', String(opening)); menuToggle.setAttribute('aria-label', opening ? 'Cerrar menú' : 'Abrir menú'); menuBackdrop.hidden = !opening; return; }
    if (event.target.closest('#menu-backdrop')) { closeMenu(); menuToggle.focus(); return; }
    const routeTarget = event.target.closest('[data-route]');
    if (routeTarget) { event.preventDefault(); app().go(routeTarget.dataset.route); return; }
    const toggle = event.target.closest('[data-toggle-group]');
    if (toggle) {
      const group = toggle.dataset.toggleGroup;
      document.querySelectorAll(`[data-toggle-group="${group}"]`).forEach(item => { item.setAttribute('aria-pressed', String(item === toggle)); item.classList.toggle('is-active', item === toggle); });
      if (group === 'signup-plan') { const draft = auth().getDraft(); draft.plan = toggle.querySelector('h2')?.textContent.trim() || 'BÁSICO'; auth().saveDraft(draft); }
    }
    const action = event.target.closest('[data-action]'); if (!action) return;
    switch (action.dataset.action) {
      case 'toast': toast(action.dataset.message || 'Acción registrada'); break;
      case 'print': window.print(); break;
      case 'share': if (navigator.share) navigator.share({ title: 'MiGranja · Reporte', url: location.href }).catch(() => {}); else toast('El reporte está listo para compartir'); break;
      case 'logout': auth().clearSession(); app().go('cuenta/sesion-cerrada', true); break;
      case 'complete-registration': try { auth().createAccount(); app().go('inicio/resumen', true); } catch (error) { toast(error.message); } break;
      case 'reset': action.closest('form')?.reset(); toast('Filtros limpiados'); break;
    }
  });
  function showFeedback(form, message) { const feedback = form.querySelector('[data-form-feedback]'); if (!feedback) { toast(message); return; } feedback.textContent = message; feedback.hidden = false; }
  document.addEventListener('submit', event => {
    const form = event.target;
    if (form.matches('[data-auth-login]')) {
      event.preventDefault(); if (!form.reportValidity()) return;
      const formData = new FormData(form); const email = String(formData.get('email') || '').trim().toLowerCase(); const password = String(formData.get('password') || '');
      const user = auth().users().find(item => item.email.toLowerCase() === email && item.password === password);
      if (!user) { showFeedback(form, 'El correo o la contraseña son incorrectos.'); return; }
      auth().saveSession(user); app().go('inicio/resumen', true); return;
    }
    if (form.matches('[data-edit-profile]')) {
      event.preventDefault(); if (!form.reportValidity()) return;
      const fd = new FormData(form); const email = String(fd.get('email')).trim().toLowerCase();
      const duplicate = auth().users().some(user => user.email === email && user.id !== auth().currentUser()?.id);
      if (duplicate) { showFeedback(form, 'Ese correo ya está asociado a otra cuenta.'); return; }
      try { auth().updateCurrentUser({ name: String(fd.get('name')).trim(), email, phone: String(fd.get('phone') || '').trim(), farm: String(fd.get('farm') || '').trim() }); app().go('cuenta/perfil'); toast('Tus datos se actualizaron correctamente.'); } catch (error) { showFeedback(form, error.message); } return;
    }
    if (!form.matches('[data-next]')) return;
    event.preventDefault(); if (!form.reportValidity()) return;
    const formData = Object.fromEntries(new FormData(form).entries()); const route = app().route; const draft = auth().getDraft();
    if (route === 'cuenta/registrar-usuario') {
      const email = String(formData.email || '').trim().toLowerCase();
      if (auth().users().some(user => user.email === email)) { showFeedback(form, 'Ya existe una cuenta con ese correo. Inicia sesión o utiliza otro correo.'); return; }
      auth().saveDraft({ ...draft, ...formData, email });
    } else if (route === 'cuenta/registrar-granja') auth().saveDraft({ ...draft, ...formData });
    else {
      try { const saved = saveRecord(route, form); if (saved) { app().go(form.dataset.next); toast(form.dataset.message || 'Registro guardado correctamente.'); return; } }
      catch (error) { showFeedback(form, error.message); return; }
    }
    const next = form.dataset.next; app().go(next).then(() => { if (form.dataset.message) toast(form.dataset.message); });
  });
  document.addEventListener('migranja:screen', event => {
    shell.querySelector('.toast')?.remove(); const route = event.detail?.route; const user = auth().currentUser();
    if (user) {
      document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = user.name || user.email);
      document.querySelectorAll('[data-user-farm]').forEach(el => el.textContent = user.farm || 'Mi granja');
      document.querySelectorAll('[data-user-role]').forEach(el => el.textContent = user.role || 'Propietario');
      document.querySelectorAll('[data-user-initials]').forEach(el => { el.textContent = (user.name || user.email).split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(); });
    }
    if (route === 'cuenta/editar-perfil' && user) {
      const form = document.querySelector('[data-edit-profile]');
      if (form) { form.elements.name.value = user.name || ''; form.elements.email.value = user.email || ''; form.elements.phone.value = user.phone || ''; form.elements.farm.value = user.farm || ''; }
    }
    if (route === 'cuenta/seleccionar-plan') {
      const plan = auth().getDraft().plan || 'BÁSICO';
      document.querySelectorAll('[data-toggle-group="signup-plan"]').forEach(item => { const selected = item.querySelector('h2')?.textContent.trim() === plan; item.setAttribute('aria-pressed', String(selected)); item.classList.toggle('is-selected', selected); item.classList.toggle('is-active', selected); });
    }
    if (user) renderDataScreens(route);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && siteBar.classList.contains('menu-open')) { closeMenu(); menuToggle.focus(); } });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) closeMenu(); });
})();
