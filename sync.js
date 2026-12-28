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
  const INVENTORY_DOC = 'inventario';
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

  let inventoryCallbacks = null;
  let inventoryUnwatch = null;
  let inventoryToken = 0;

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
          if (callbacks && callbacks.getLocal) {
            push(flow, callbacks.getLocal(), callbacks.getImportVersion && callbacks.getImportVersion());
          }
          emit('live', 'Guardado en línea');
          return;
        }
        if (callbacks && callbacks.applyRemote) {
          callbacks.applyRemote(
            Array.isArray(data.cards) ? data.cards : [],
            data.inventoryImportVersion
          );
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

  function push(flow, cards, inventoryImportVersion) {
    if (!db || !Array.isArray(cards)) return;
    queue = { flow, cards, inventoryImportVersion };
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
      const payload = {
        cards: job.cards,
        updatedAt: serverTimestamp(),
        updatedBy: clientId
      };
      if (Number.isFinite(job.inventoryImportVersion)) {
        payload.inventoryImportVersion = job.inventoryImportVersion;
      }
      await setDoc(doc(db, COLLECTION, job.flow), payload, { merge: true });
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

  /* ------------------------------------------------------------------ */
  /* Inventario compartido (boards/inventario)                           */
  /* ------------------------------------------------------------------ */
  function stopInventoryWatch() {
    if (inventoryUnwatch) {
      inventoryUnwatch();
      inventoryUnwatch = null;
    }
  }

  function inventoryStatus(state, text) {
    if (inventoryCallbacks && inventoryCallbacks.onStatus) {
      try { inventoryCallbacks.onStatus(state, text); } catch (_) { /* ignorar */ }
    }
  }

  async function startInventory(cbs) {
    inventoryCallbacks = cbs || {};
    const token = ++inventoryToken;
    if (!config) {
      inventoryStatus('local', 'Solo este equipo');
      return;
    }
    if (!db) {
      inventoryStatus('connecting', 'Conectando con Firestore…');
      try {
        await connect();
      } catch (error) {
        console.error('Firebase no disponible:', error);
        inventoryStatus('error', 'Sin conexión a Firestore');
        if (inventoryCallbacks && inventoryCallbacks.onError) inventoryCallbacks.onError(error);
        return;
      }
    }
    if (token !== inventoryToken) return;
    stopInventoryWatch();
    const { doc, onSnapshot } = fns;
    inventoryStatus('connecting', 'Conectando con Firestore…');
    try {
      inventoryUnwatch = onSnapshot(doc(db, COLLECTION, INVENTORY_DOC), (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        if (!snap.exists()) {
          if (inventoryCallbacks && inventoryCallbacks.onMissing) inventoryCallbacks.onMissing();
          inventoryStatus('error', 'Sin inventario en Firestore');
          return;
        }
        const data = snap.data() || {};
        const updatedAt = snap.updateTime && typeof snap.updateTime.toDate === 'function'
          ? snap.updateTime.toDate().toISOString()
          : null;
        if (inventoryCallbacks && inventoryCallbacks.onData) {
          inventoryCallbacks.onData({
            meta: data.meta || {},
            licencias: Array.isArray(data.licencias) ? data.licencias : [],
            updatedAt,
            updatedBy: data.updatedBy || ''
          });
        }
        inventoryStatus('live', 'Firestore · En línea');
      }, (error) => {
        console.error('Sin conexión a Firestore (inventario):', error);
        inventoryStatus('error', 'Sin conexión · datos locales');
        if (inventoryCallbacks && inventoryCallbacks.onError) inventoryCallbacks.onError(error);
      });
    } catch (error) {
      console.error('Firestore no disponible:', error);
      inventoryStatus('error', 'Sin conexión a Firestore');
      if (inventoryCallbacks && inventoryCallbacks.onError) inventoryCallbacks.onError(error);
    }
  }

  function stopInventory() {
    inventoryToken += 1;
    stopInventoryWatch();
    inventoryCallbacks = null;
  }

  /* ------------------------------------------------------------------ */
  /* Tableros en solo lectura (usados por el inventario)                 */
  /* ------------------------------------------------------------------ */
  const boardWatchers = new Map();
  const boardTokens = new Map();

  function stopBoardWatch(flow) {
    if (flow) {
      boardTokens.set(flow, (boardTokens.get(flow) || 0) + 1);
      const unwatch = boardWatchers.get(flow);
      if (unwatch) {
        unwatch();
        boardWatchers.delete(flow);
      }
      return;
    }
    [...boardWatchers.keys()].forEach((key) => stopBoardWatch(key));
  }

  /* Suscribe las tarjetas de un tablero ("software" o "ssl") sin escribir. */
  async function watchBoard(flow, cbs) {
    const callbacks = cbs || {};
    if (!config) {
      if (callbacks.onData) callbacks.onData([]);
      return;
    }
    const token = (boardTokens.get(flow) || 0) + 1;
    boardTokens.set(flow, token);
    if (!db) {
      try {
        await connect();
      } catch (error) {
        console.error('Firebase no disponible:', error);
        if (callbacks.onError) callbacks.onError(error);
        return;
      }
    }
    if (boardTokens.get(flow) !== token) return;
    const oldUnwatch = boardWatchers.get(flow);
    if (oldUnwatch) {
      oldUnwatch();
      boardWatchers.delete(flow);
    }
    const { doc, onSnapshot } = fns;
    const unwatch = onSnapshot(doc(db, COLLECTION, flow), (snap) => {
      const data = snap.exists() ? snap.data() : null;
      if (callbacks.onData) {
        callbacks.onData(data && Array.isArray(data.cards) ? data.cards : []);
      }
    }, (error) => {
      console.error('Sin conexión a Firestore (tablero):', error);
      if (callbacks.onError) callbacks.onError(error);
    });
    boardWatchers.set(flow, unwatch);
  }

  function normKey(value) {
    return String(value == null ? '' : value)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function cleanOptional(value) {
    const text = String(value == null ? '' : value).trim();
    if (!text || text.toLowerCase() === 'sin definir') return null;
    return text;
  }

  function normToken(value) {
    return String(value == null ? '' : value)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      .split(' ').filter((t) => t.length >= 3);
  }

  /* Busca a qué key user del inventario corresponde el owner de la tarjeta. */
  function matchOwnerIndex(ownerName, owners) {
    const wanted = new Set(normToken(ownerName));
    if (!wanted.size) return -1;
    let best = -1;
    let bestScore = 0;
    let tied = false;
    owners.forEach((owner, i) => {
      const tokens = normToken(owner && owner.name);
      let score = 0;
      tokens.forEach((t) => { if (wanted.has(t)) score += 1; });
      if (score > bestScore) { best = i; bestScore = score; tied = false; }
      else if (score === bestScore && score > 0) tied = true;
    });
    return bestScore > 0 && !tied ? best : -1;
  }

  /*
   * Actualiza en Firestore (boards/inventario) la licencia vinculada a una
   * tarjeta del tablero. `patch` indica qué campos cambiaron en el tablero.
   * `previous` es la tarjeta antes de editar (null si es nueva).
   * En licencias con varios key users solo se actualiza el que corresponde a
   * la tarjeta; los demás se conservan.
   * Devuelve el id de inventario vinculado (o null si no hay coincidencia).
   */
  async function syncInventoryFromCard(card, patch, previous, flow) {
    if (!config || !card) return null;
    if (!db) await connect();
    const { doc, runTransaction, serverTimestamp } = fns;
    const ref = doc(db, COLLECTION, INVENTORY_DOC);
    const flags = patch || {};

    return runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return null;
      const data = snap.data() || {};
      const list = Array.isArray(data.licencias) ? data.licencias.slice() : [];
      if (!list.length) return null;

      let index = -1;
      if (card.inventoryId != null && String(card.inventoryId) !== '') {
        index = list.findIndex((l) => String(l.id) === String(card.inventoryId));
      }
      if (index < 0) {
        const nameKey = normKey(card.name);
        if (nameKey) {
          const certKey = flow === 'ssl' ? normKey(`Certificado SSL - ${card.name}`) : '';
          const matches = [];
          list.forEach((l, i) => {
            const invKey = normKey(l.name);
            if (invKey === nameKey || (certKey && invKey === certKey)) matches.push(i);
          });
          if (matches.length === 1) index = matches[0];
        }
      }
      if (index < 0) {
        const code = normKey(card.invCode);
        if (code) {
          const matches = [];
          list.forEach((l, i) => { if (normKey(l.inv) === code) matches.push(i); });
          if (matches.length === 1) index = matches[0];
        }
      }
      if (index < 0) return null;

      const current = list[index];
      const lic = { ...current };
      let changed = false;

      const setField = (key, value) => {
        const beforeValue = lic[key] == null ? null : lic[key];
        const afterValue = value == null ? null : value;
        if (JSON.stringify(beforeValue) === JSON.stringify(afterValue)) return;
        lic[key] = afterValue;
        changed = true;
      };

      if (flags.owners) {
        const newOwner = String(card.owner == null ? '' : card.owner).trim();
        const newArea = String(card.area == null ? '' : card.area).trim();
        const prevOwner = previous ? String(previous.owner == null ? '' : previous.owner).trim() : '';
        const prevArea = previous ? String(previous.area == null ? '' : previous.area).trim() : '';
        const ownerChanged = previous ? prevOwner !== newOwner : true;
        const areaChanged = previous ? prevArea !== newArea : true;
        const owners = Array.isArray(lic.owners)
          ? lic.owners.filter(Boolean).map((o) => ({ ...o }))
          : [];

        if (ownerChanged || areaChanged) {
          if (owners.length) {
            let idx = matchOwnerIndex(prevOwner || newOwner, owners);
            if (idx < 0) idx = 0;
            const target = { ...owners[idx] };
            if (ownerChanged) target.name = newOwner || null;
            if (areaChanged) target.area = newArea || null;
            if (!target.name && !target.area) owners.splice(idx, 1);
            else owners[idx] = target;
            setField('owners', owners);
          } else if (newOwner || newArea) {
            setField('owners', [{ name: newOwner || null, area: newArea || null }]);
          }
        }
      }
      if (flags.name) {
        let nextName = String(card.name || '').trim();
        if (flow === 'ssl' && nextName) {
          const prefix = /^(certificado\s+ssl\s*[-–—:]\s*)/i.exec(String(current.name || ''));
          if (prefix && !/^certificado\s+ssl\s*[-–—:]\s*/i.test(nextName)) nextName = prefix[1] + nextName;
        }
        setField('name', nextName || current.name);
      }
      if (flags.expiry) setField('expiry', cleanOptional(card.expiry));
      if (flags.vendor) setField('vendor', cleanOptional(card.vendor));
      if (flags.maker) setField('maker', cleanOptional(card.manufacturer));
      if (flags.inv) setField('inv', cleanOptional(card.invCode));
      if (flags.qty) {
        const q = Number(card.quantity);
        setField('qty', Number.isFinite(q) ? q : null);
      }
      if (flags.type) setField('type', cleanOptional(card.licenseType));
      if (flags.assign) setField('assign', cleanOptional(card.assignmentType));
      if (flags.crit) setField('crit', cleanOptional(card.priority));
      if (flags.stage) setField('stage', cleanOptional(card.status));
      if (flags.priceME) setField('priceME', Number(card.priceME) || 0);
      if (flags.priceMN) setField('priceMN', Number(card.priceMN) || 0);
      if (flags.activation) setField('activation', cleanOptional(card.activation));

      if (changed) {
        list[index] = lic;
        tx.update(ref, {
          licencias: list,
          updatedAt: serverTimestamp(),
          updatedBy: clientId
        });
      }
      return Number(lic.id);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Edición directa del inventario (boards/inventario) → tableros       */
  /* ------------------------------------------------------------------ */
  function cardLinkIds(card) {
    const ids = new Set();
    if (!card) return ids;
    if (card.inventoryId != null && String(card.inventoryId) !== '') ids.add(String(card.inventoryId));
    if (Array.isArray(card.inventoryIds)) {
      card.inventoryIds.forEach((v) => {
        if (v != null && String(v) !== '') ids.add(String(v));
      });
    }
    return ids;
  }

  function stripCertPrefix(name) {
    return String(name == null ? '' : name)
      .trim()
      .replace(/^certificado\s+ssl\s*[-–—:]\s*/i, '')
      .trim();
  }

  function cardNameMatches(card, flow, invName) {
    const cardKey = normKey(card && card.name);
    if (!cardKey) return false;
    const invKey = normKey(invName);
    if (!invKey) return false;
    if (invKey === cardKey) return true;
    if (flow === 'ssl' && normKey(stripCertPrefix(invName)) === cardKey) return true;
    return false;
  }

  function valueForCard(key, value) {
    if (key === 'priceME' || key === 'priceMN') return Number(value) || 0;
    if (key === 'qty') return value == null || value === '' ? 0 : Number(value);
    if (value == null) return '';
    return String(value);
  }

  /*
   * Encuentra el key user del inventario que corresponde a una tarjeta.
   * Si la licencia no tiene dueños devuelve vacío para limpiar la tarjeta;
   * si hay varios y no se puede emparejar devuelve null para no tocarla.
   */
  function ownerTargetForCard(card, oldOwners, newOwners) {
    if (!newOwners.length) return { name: '', area: '' };
    const cardOwner = String(card && card.owner != null ? card.owner : '').trim();
    if (!cardOwner) return newOwners.length === 1 ? newOwners[0] : null;
    let idx = matchOwnerIndex(cardOwner, oldOwners);
    if (idx < 0 && oldOwners.length === 1) idx = 0;
    if (idx < 0) {
      const direct = matchOwnerIndex(cardOwner, newOwners);
      return direct >= 0 ? newOwners[direct] : (newOwners.length === 1 ? newOwners[0] : null);
    }
    const oldName = oldOwners[idx] && oldOwners[idx].name;
    if (oldName) {
      const same = newOwners.findIndex((o) => normKey(o && o.name) === normKey(oldName));
      if (same >= 0) return newOwners[same];
    }
    if (newOwners.length === oldOwners.length) return newOwners[idx];
    if (newOwners.length === 1) return newOwners[0];
    return null;
  }

  /*
   * Actualiza una licencia en boards/inventario y empuja los campos
   * modificados a las tarjetas vinculadas de boards/software y boards/ssl.
   * `patch` contiene solo los campos que cambiaron; un valor undefined
   * elimina la propiedad (p. ej. quitar noRenovar / perpetua).
   * En tarjetas vinculadas a varias licencias (inventoryIds con más de un
   * id) no se envían nombre, cantidad ni precios porque son agregados.
   */
  async function updateInventoryLicense(id, patch) {
    if (!config) throw new Error('Firestore no configurado');
    if (!patch || typeof patch !== 'object') throw new Error('Datos inválidos');
    if (!db) await connect();
    const { doc, runTransaction, serverTimestamp } = fns;
    const invRef = doc(db, COLLECTION, INVENTORY_DOC);
    const boardRefs = {
      software: doc(db, COLLECTION, 'software'),
      ssl: doc(db, COLLECTION, 'ssl')
    };

    return runTransaction(db, async (tx) => {
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists()) throw new Error('No existe boards/inventario en Firestore');
      const data = invSnap.data() || {};
      const list = Array.isArray(data.licencias) ? data.licencias.slice() : [];
      const index = list.findIndex((l) => String(l.id) === String(id));
      if (index < 0) throw new Error(`La licencia #${id} ya no existe en el inventario`);

      const current = list[index] || {};
      const next = { ...current };
      const changed = [];
      Object.keys(patch).forEach((key) => {
        const value = patch[key];
        if (value === undefined) {
          if (Object.prototype.hasOwnProperty.call(next, key)) {
            delete next[key];
            changed.push(key);
          }
          return;
        }
        const before = current[key] == null ? null : current[key];
        const after = value == null ? null : value;
        if (JSON.stringify(before) === JSON.stringify(after)) return;
        next[key] = value;
        changed.push(key);
      });

      if (!changed.length) {
        return { licencia: next, changedFields: [], linkedCards: 0 };
      }

      const changedSet = new Set(changed);
      const invId = String(current.id);
      const now = new Date().toISOString();
      const swSnap = await tx.get(boardRefs.software);
      const sslSnap = await tx.get(boardRefs.ssl);
      const snaps = { software: swSnap, ssl: sslSnap };
      const updates = [];
      let linkedCards = 0;

      Object.keys(snaps).forEach((flow) => {
        const snap = snaps[flow];
        if (!snap.exists()) return;
        const bdata = snap.data() || {};
        const cards = Array.isArray(bdata.cards) ? bdata.cards : [];
        if (!cards.length) return;

        let fallbackCard = null;
        const unlinkedMatches = cards.filter((card) => {
          if (!card || typeof card !== 'object') return false;
          if (cardLinkIds(card).size) return false;
          return cardNameMatches(card, flow, current.name);
        });
        if (unlinkedMatches.length === 1) fallbackCard = unlinkedMatches[0];

        let boardChanged = false;
        const nextCards = cards.map((original) => {
          if (!original || typeof original !== 'object') return original;
          const ids = cardLinkIds(original);
          const linked = ids.has(invId) || original === fallbackCard;
          if (!linked) return original;

          const multi = ids.size > 1;
          const card = { ...original };
          let cardChanged = false;
          const setCard = (key, value) => {
            const before = card[key];
            let same;
            if (typeof value === 'number' || typeof before === 'number') {
              same = Number(before) === Number(value);
            } else {
              same = String(before == null ? '' : before).trim() === String(value == null ? '' : value).trim();
            }
            if (same) return;
            card[key] = value;
            cardChanged = true;
          };

          if (original === fallbackCard && !ids.size) {
            const numericId = Number(current.id);
            card.inventoryId = Number.isFinite(numericId) ? numericId : current.id;
            cardChanged = true;
          }

          if (changedSet.has('name') && !multi) {
            const desired = flow === 'ssl' ? stripCertPrefix(next.name) : String(next.name || '').trim();
            if (desired) setCard('name', desired);
          }
          if (changedSet.has('owners')) {
            const oldOwners = Array.isArray(current.owners) ? current.owners.filter(Boolean) : [];
            const newOwners = Array.isArray(next.owners) ? next.owners.filter(Boolean) : [];
            const target = ownerTargetForCard(original, oldOwners, newOwners);
            if (target) {
              setCard('owner', target.name || '');
              setCard('area', target.area || '');
            }
          }

          if (flow === 'ssl') {
            const map = { expiry: 'expiry', vendor: 'vendor', crit: 'priority', stage: 'status' };
            Object.keys(map).forEach((key) => {
              if (changedSet.has(key)) setCard(map[key], valueForCard(key, next[key]));
            });
          } else {
            const map = {
              expiry: 'expiry', vendor: 'vendor', maker: 'manufacturer', inv: 'invCode',
              qty: 'quantity', type: 'licenseType', assign: 'assignmentType', crit: 'priority',
              stage: 'status', priceME: 'priceME', priceMN: 'priceMN', activation: 'activation'
            };
            Object.keys(map).forEach((key) => {
              if (!changedSet.has(key)) return;
              if (multi && (key === 'qty' || key === 'priceME' || key === 'priceMN')) return;
              setCard(map[key], valueForCard(key, next[key]));
            });
          }

          if (!cardChanged) return original;
          card.updated = now;
          if (!Array.isArray(card.history)) card.history = [];
          card.history.unshift({
            stage: card.stage,
            at: now,
            text: 'Datos actualizados desde el inventario.'
          });
          if (card.history.length > 40) card.history.length = 40;
          boardChanged = true;
          linkedCards += 1;
          return card;
        });

        if (boardChanged) {
          updates.push({
            ref: boardRefs[flow],
            data: {
              cards: nextCards,
              updatedAt: serverTimestamp(),
              updatedBy: clientId
            }
          });
        }
      });

      list[index] = next;
      tx.update(invRef, {
        licencias: list,
        updatedAt: serverTimestamp(),
        updatedBy: clientId
      });
      updates.forEach((u) => tx.update(u.ref, u.data));

      return { licencia: next, changedFields: changed, linkedCards };
    });
  }

  window.LicenseSync = {
    configured: Boolean(config),
    start,
    stop,
    push,
    startInventory,
    stopInventory,
    watchBoard,
    stopBoardWatch,
    syncInventoryFromCard,
    updateInventoryLicense,
    getStatus() { return { status, text: statusText }; },
    onStatus(fn) {
      statusListeners.push(fn);
      try { fn(status, statusText); } catch (_) { /* ignorar */ }
    }
  };
})();
