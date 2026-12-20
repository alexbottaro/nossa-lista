// Camada de dados: Firebase (Auth + Firestore) ou modo demonstração local.
// Todas as coleções ficam em households/{HOUSEHOLD_ID}/{colecao}.

const SDK_VERSION = '13.4.0';
const SDK = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;

export async function createStore(config, householdId, { forceDemo = false } = {}) {
  if (forceDemo || !config || !config.apiKey) return createDemoStore();
  return createFirebaseStore(config, householdId);
}

async function createFirebaseStore(config, hid) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);

  const app = initializeApp(config);
  const auth = A.getAuth(app);
  auth.languageCode = 'pt-BR';

  let db;
  try {
    // Cache local persistente: o app funciona offline e sincroniza depois.
    db = F.initializeFirestore(app, {
      localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
    });
  } catch (e) {
    console.warn('Cache persistente indisponível, usando padrão.', e);
    db = F.getFirestore(app);
  }

  const col = (name) => F.collection(db, 'households', hid, name);
  const ref = (name, id) => F.doc(db, 'households', hid, name, id);

  // Conclui um login com Google iniciado por redirecionamento (fallback do popup).
  A.getRedirectResult(auth).catch((e) => console.warn('redirect', e?.code));

  return {
    mode: 'firebase',
    onAuth(cb) {
      return A.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL } : null));
    },
    async signInGoogle() {
      const provider = new A.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      try {
        return await A.signInWithPopup(auth, provider);
      } catch (e) {
        // Navegador bloqueou o popup: tenta por redirecionamento.
        if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment') {
          return A.signInWithRedirect(auth, provider);
        }
        throw e;
      }
    },
    signIn: (email, password) => A.signInWithEmailAndPassword(auth, email, password),
    signOut: () => A.signOut(auth),
    resetPassword: (email) => A.sendPasswordResetEmail(auth, email),
    newId: (name) => F.doc(col(name)).id,
    watch(name, cb, onError) {
      return F.onSnapshot(
        col(name),
        (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })), { fromCache: snap.metadata.fromCache }),
        onError,
      );
    },
    set: (name, id, data) => F.setDoc(ref(name, id), data),
    update: (name, id, patch) => F.updateDoc(ref(name, id), patch),
    remove: (name, id) => F.deleteDoc(ref(name, id)),
    async get(name, id) {
      const s = await F.getDoc(ref(name, id));
      return s.exists() ? { id: s.id, ...s.data() } : null;
    },
    batch(ops) {
      const b = F.writeBatch(db);
      for (const op of ops) {
        if (op.type === 'set') b.set(ref(op.coll, op.id), op.data);
        else if (op.type === 'update') b.update(ref(op.coll, op.id), op.data);
        else if (op.type === 'delete') b.delete(ref(op.coll, op.id));
      }
      return b.commit();
    },
  };
}

// ---------------------------------------------------------------------
// Modo demonstração: tudo no localStorage deste aparelho.
// ---------------------------------------------------------------------
function createDemoStore() {
  const KEY = 'nl-demo-db';
  const RKEY = 'nl-demo-receipt:';
  const COLLS = ['categories', 'items', 'purchases', 'lists'];
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { db = {}; }
  for (const c of COLLS) db[c] = db[c] || {};
  const listeners = {};

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn(e); } };
  const snapshot = (name) => Object.entries(db[name] || {}).map(([id, v]) => ({ id, ...v }));
  const notify = (name) => (listeners[name] || []).forEach((cb) => cb(snapshot(name), { fromCache: false }));
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  const apply = (op) => {
    if (op.coll === 'receipts') {
      if (op.type === 'delete') localStorage.removeItem(RKEY + op.id);
      else localStorage.setItem(RKEY + op.id, JSON.stringify(op.data));
      return;
    }
    const c = (db[op.coll] = db[op.coll] || {});
    if (op.type === 'set') c[op.id] = { ...op.data };
    else if (op.type === 'update') {
      if (!c[op.id]) throw Object.assign(new Error('Documento não encontrado'), { code: 'not-found' });
      c[op.id] = { ...c[op.id], ...op.data };
    } else if (op.type === 'delete') delete c[op.id];
  };
  const run = (ops) => {
    try { ops.forEach(apply); } catch (e) { return Promise.reject(e); }
    save();
    new Set(ops.map((o) => o.coll)).forEach(notify);
    return Promise.resolve();
  };

  return {
    mode: 'demo',
    onAuth(cb) { setTimeout(() => cb({ uid: 'demo', email: 'modo demonstração' }), 0); return () => {}; },
    signIn: () => Promise.resolve(),
    signInGoogle: () => Promise.resolve(),
    signOut: () => Promise.resolve(),
    resetPassword: () => Promise.resolve(),
    newId: () => rid(),
    watch(name, cb) {
      (listeners[name] = listeners[name] || []).push(cb);
      setTimeout(() => cb(snapshot(name), { fromCache: false }), 0);
      return () => { listeners[name] = listeners[name].filter((x) => x !== cb); };
    },
    set: (coll, id, data) => run([{ type: 'set', coll, id, data }]),
    update: (coll, id, data) => run([{ type: 'update', coll, id, data }]),
    remove: (coll, id) => run([{ type: 'delete', coll, id }]),
    async get(coll, id) {
      if (coll === 'receipts') {
        const raw = localStorage.getItem(RKEY + id);
        return raw ? { id, ...JSON.parse(raw) } : null;
      }
      const v = db[coll]?.[id];
      return v ? { id, ...v } : null;
    },
    batch: (ops) => run(ops),
  };
}
