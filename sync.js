'use strict';

/* ------------------------------------------------------------------ */
/* Guardado compartido (opcional)                                      */
/* ------------------------------------------------------------------ */
/* Sin configuración en sync-config.js la app funciona solo con el     */
/* navegador (localStorage). Con la configuración de Firebase, las     */
/* tarjetas se guardan en Firestore y se comparten entre computadoras. */
/* No requiere servidor propio ni acceso a la red de Chinalco.         */

(function () {
  const COLLECTION = 'boards';
  const SDK = 'https://www.gstatic.com/firebasejs/11.10.0';
  const config = window.LICENSE_SYNC_CONFIG || null;
  const clientId = 'web-' + Math.random().toString(36).slice(2, 10);

  let db = null;
  let fns = null;
  let unwatch = null;
  let callbacks = null;
  let startToken = 0;
  let queue = null;
  let timer = null;
  let connectTimer = null;
  let writing = false;
  let status = 'local';
  let statusText = 'Solo este equipo';
  const statusListeners = [];

  function emit(next, text) {
    status = next;
    statusText = text;
    statusListeners.forEach((fn) => {
      try { fn(next, text); } catch (_) { /* ignorar */ }
    });
  }

  function stopWatch() {
    if (unwatch) {
      unwatch();
      unwatch = null;
    }
    if (connectTimer) {
      clearTimeout(connectTimer);
      connectTimer = null;
    }
  }

  async function connect() {
    if (db) return true;
    const [appMod, fsMod] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-firestore.js`)
    ]);
    const app = appMod.initializeApp(config);
    db = fsMod.getFirestore(app);
    fns = fsMod;
    return true;
  }

  /* Suscribe el flujo activo. cbs = { getLocal(), applyRemote(cards) } */
  async function start(flow, cbs) {
    callbacks = cbs;
    if (!config) {
      emit('local', 'Solo este equipo');
      return;
    }

    const token = ++startToken;
    if (!db) {
      emit('connecting', 'Conectando…');
      try {
        await connect();
      } catch (error) {
        console.error('Firebase no disponible:', error);
        emit('error', 'Sin conexión · guardado local');
        return;
      }
    }
    if (token !== startToken) return;

    stopWatch();
    const { doc, onSnapshot } = fns;
    emit('connecting', 'Conectando…');

    try {
      unwatch = onSnapshot(doc(db, COLLECTION, flow), (snap) => {
        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
        if (snap.metadata.hasPendingWrites) return;
        const data = snap.exists() ? snap.data() : null;
        if (!data) {
          // Primera vez: publicar lo que ya existe en este navegador.
          if (callbacks && callbacks.getLocal) push(flow, callbacks.getLocal());
          emit('live', 'Guardado en línea');
          return;
        }
        if (callbacks && callbacks.applyRemote) {
          callbacks.applyRemote(Array.isArray(data.cards) ? data.cards : []);
        }
        emit('live', 'Guardado en línea');
      }, (error) => {
        if (connectTimer) {
          clearTimeout(connectTimer);
          connectTimer = null;
        }
        console.error('Sin conexión a Firestore:', error);
        emit('error', 'Sin conexión · guardado local');
      });
    } catch (error) {
      console.error('Firestore no disponible:', error);
      emit('error', 'Sin conexión · guardado local');
      return;
    }

    // Si la red bloquea Firestore, no dejar el aviso en "Conectando…".
    connectTimer = setTimeout(() => {
      connectTimer = null;
      if (status === 'connecting' || status === 'saving') {
        emit('error', 'Sin conexión · guardado local');
      }
    }, 12000);
  }

  function stop() {
    startToken += 1;
    stopWatch();
  }

  function push(flow, cards) {
    if (!db || !Array.isArray(cards)) return;
    queue = { flow, cards };
    if (!writing && !timer) timer = setTimeout(flush, 400);
  }

  async function flush() {
    timer = null;
    if (writing || !queue) return;
    const job = queue;
    queue = null;
    writing = true;
    emit('saving', 'Guardando…');
    try {
      const { doc, setDoc, serverTimestamp } = fns;
      await setDoc(doc(db, COLLECTION, job.flow), {
        cards: job.cards,
        updatedAt: serverTimestamp(),
        updatedBy: clientId
      }, { merge: true });
      emit('live', 'Guardado en línea');
    } catch (error) {
      // El respaldo local ya está guardado; se reintenta en el próximo cambio.
      console.error('No se pudo guardar en Firestore:', error);
      emit('error', 'Sin conexión · guardado local');
      queue = null;
    } finally {
      writing = false;
      if (queue) timer = setTimeout(flush, 150);
    }
  }

  window.LicenseSync = {
    configured: Boolean(config),
    start,
    stop,
    push,
    getStatus() { return { status, text: statusText }; },
    onStatus(fn) {
      statusListeners.push(fn);
      try { fn(status, statusText); } catch (_) { /* ignorar */ }
    }
  };
})();
