(() => {
  const USERS_KEY = 'migranja-users';
  const SESSION_KEY = 'migranja-session';
  const DRAFT_KEY = 'migranja-registration-draft';
  const DEMO_EMAIL = 'demo@migranja.com';
  const DEMO_PASSWORD = 'MiGranja2026!';

  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const users = () => read(USERS_KEY, []);
  const session = () => {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); }
    catch { return null; }
  };
  const currentUser = () => {
    const active = session();
    return active ? users().find(user => user.id === active.userId) || null : null;
  };
  const saveSession = user => sessionStorage.setItem(SESSION_KEY, JSON.stringify({ userId: user.id }));
  const clearSession = () => sessionStorage.removeItem(SESSION_KEY);
  const getDraft = () => read(DRAFT_KEY, {});
  const saveDraft = draft => write(DRAFT_KEY, draft);
  const clearDraft = () => localStorage.removeItem(DRAFT_KEY);
  const dataKey = userId => `migranja-data-${userId}`;
  const emptyData = () => ({ animals: [], lots: [], feedings: [], vaccinations: [], movements: [] });
  const getData = (userId = currentUser()?.id) => userId ? read(dataKey(userId), emptyData()) : emptyData();
  const saveData = (data, userId = currentUser()?.id) => {
    if (!userId) throw new Error('No hay una sesión activa.');
    write(dataKey(userId), { ...emptyData(), ...data });
  };

  function seedDemoAccount() {
    const all = users();
    let demo = all.find(user => user.email.toLowerCase() === DEMO_EMAIL);
    if (!demo) {
      demo = {
        id: 'migranja-demo-account', name: 'María Fernanda López', email: DEMO_EMAIL,
        phone: '999 888 777', password: DEMO_PASSWORD, role: 'Propietaria',
        farm: 'Fundo Los Álamos', department: 'Lima', cattle: 'Ganado bovino',
        count: '20', plan: 'PROFESIONAL', isDemo: true,
        createdAt: new Date().toISOString()
      };
      all.push(demo);
      write(USERS_KEY, all);
    }
    if (!localStorage.getItem(dataKey(demo.id))) {
      const breeds = ['Angus', 'Holstein', 'Brown Swiss', 'Brahman'];
      const lots = [
        { id: 'lot-1', name: 'Lote Reproductoras', location: 'Corral 1', description: 'Hembras adultas', status: 'Activo' },
        { id: 'lot-2', name: 'Lote Engorde', location: 'Corral 2', description: 'Ganado en etapa de engorde', status: 'Activo' },
        { id: 'lot-3', name: 'Lote Crías', location: 'Corral 3', description: 'Terneros y terneras', status: 'Activo' },
        { id: 'lot-4', name: 'Lote Recría', location: 'Potrero 1', description: 'Animales jóvenes', status: 'Activo' }
      ];
      const animals = Array.from({ length: 20 }, (_, index) => {
        const number = String(index + 1).padStart(3, '0');
        const lot = lots[Math.floor(index / 5)];
        return {
          id: `animal-${number}`, code: `BOV-${number}`, breed: breeds[index % breeds.length],
          sex: index % 2 ? 'Hembra' : 'Macho', birth: `202${index % 4}-0${(index % 8) + 1}-15`,
          lotId: lot.id, lot: lot.name, location: lot.location, status: 'Activo'
        };
      });
      const today = new Date();
      const date = offset => { const d = new Date(today); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };
      const feedings = [
        { id: 'feed-1', target: 'Lote', targetName: lots[1].name, type: 'Concentrado', quantity: 120, unit: 'kg', date: date(0), time: '07:30' },
        { id: 'feed-2', target: 'Lote', targetName: lots[0].name, type: 'Pasto fresco', quantity: 85, unit: 'kg', date: date(-1), time: '08:00' },
        { id: 'feed-3', target: 'Lote', targetName: lots[2].name, type: 'Concentrado', quantity: 45, unit: 'kg', date: date(-2), time: '07:45' },
        { id: 'feed-4', target: 'Lote', targetName: lots[3].name, type: 'Pasto fresco', quantity: 60, unit: 'kg', date: date(-3), time: '08:10' },
        { id: 'feed-5', target: 'Lote', targetName: lots[1].name, type: 'Concentrado', quantity: 120, unit: 'kg', date: date(-4), time: '07:30' }
      ];
      const vaccinations = [
        { id: 'vax-1', target: 'Animal', targetName: 'BOV-001', vaccine: 'Fiebre aftosa', dose: '2 ml', date: date(-20), status: 'Aplicada' },
        { id: 'vax-2', target: 'Animal', targetName: 'BOV-006', vaccine: 'Brucelosis', dose: '2 ml', date: date(0), status: 'Pendiente' },
        { id: 'vax-3', target: 'Animal', targetName: 'BOV-011', vaccine: 'Fiebre aftosa', dose: '2 ml', date: date(3), status: 'Pendiente' },
        { id: 'vax-4', target: 'Lote', targetName: 'Lote Recría', vaccine: 'Desparasitación', dose: '5 ml', date: date(7), status: 'Pendiente' },
        { id: 'vax-5', target: 'Animal', targetName: 'BOV-018', vaccine: 'Brucelosis', dose: '2 ml', date: date(-45), status: 'Aplicada' }
      ];
      const movements = [
        { id: 'move-1', target: 'Animal', targetName: 'BOV-003', origin: 'Corral 1', destination: 'Corral 2', date: date(-1), time: '08:35' },
        { id: 'move-2', target: 'Lote', targetName: 'Lote Crías', origin: 'Corral 2', destination: 'Corral 3', date: date(-3), time: '09:10' },
        { id: 'move-3', target: 'Animal', targetName: 'BOV-014', origin: 'Potrero 1', destination: 'Corral 2', date: date(-5), time: '10:00' }
      ];
      saveData({ animals, lots, feedings, vaccinations, movements }, demo.id);
    }
  }

  function createAccount() {
    const draft = getDraft();
    if (!draft.name || !draft.email || !draft.password || !draft.farm) throw new Error('Faltan datos personales o de la granja. Vuelve al registro.');
    const all = users();
    if (all.some(user => user.email.toLowerCase() === draft.email.toLowerCase())) throw new Error('Ya existe una cuenta registrada con ese correo.');
    const user = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: draft.name.trim(), email: draft.email.trim().toLowerCase(), phone: draft.phone || '',
      password: draft.password, role: 'Propietario', farm: draft.farm.trim(),
      department: draft.department || '', cattle: draft.cattle || '',
      count: draft.count || '', plan: draft.plan || 'BÁSICO', createdAt: new Date().toISOString()
    };
    all.push(user);
    write(USERS_KEY, all);
    saveData(emptyData(), user.id); // Cada cuenta nueva comienza sin registros.
    clearDraft();
    saveSession(user);
    return user;
  }
  function updateCurrentUser(changes) {
    const active = currentUser();
    if (!active) throw new Error('No hay una sesión activa.');
    const all = users();
    const index = all.findIndex(user => user.id === active.id);
    all[index] = { ...all[index], ...changes };
    write(USERS_KEY, all);
    return all[index];
  }

  seedDemoAccount();
  window.MiGranjaAuth = {
    users, session, currentUser, saveSession, clearSession, getDraft, saveDraft,
    clearDraft, createAccount, updateCurrentUser, getData, saveData,
    demoCredentials: { email: DEMO_EMAIL, password: DEMO_PASSWORD }
  };
})();
