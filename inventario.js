'use strict';

/* ------------------------------------------------------------------ */
/* Inventario de licencias · datos compartidos en Firestore           */
/* Fuente: Firestore (boards/inventario) vía LicenseSync (sync.js)    */
/* ------------------------------------------------------------------ */
(function () {
  const CACHE_KEY = 'chinalco-inventario-v1';
  let META = {};
  let RAW = [];
  let TOTAL_REGISTROS = 0;
  let ITEMS = [];
  let hasData = false;
  let initialRendered = false;
  let remoteLoaded = false;
  let suppressInventoryToastUntil = 0;
  const BOARD_FLOWS = ['software', 'ssl'];
  let BOARD_CARDS = { software: [], ssl: [] };
  let BOARD_STATUS = { software: 'loading', ssl: 'loading' };
  let FLOW_BY_INV = new Map();

  const TODAY = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const SEM = {
    vencida: { label: 'Vencidas', short: 'Vencidas', color: '#c14b43', desc: 'Fecha de vencimiento anterior a hoy' },
    '30': { label: 'Por vencer ≤ 30 días', short: '≤ 30 días', color: '#d98a1f', desc: 'Vencen en los próximos 30 días' },
    '90': { label: 'Por vencer 31–90 días', short: '31–90 días', color: '#3b86ad', desc: 'Vencen entre 31 y 90 días' },
    vigente: { label: 'Vigentes > 90 días', short: 'Vigentes', color: '#1b7d61', desc: 'Vencen en más de 90 días' },
    sinfecha: { label: 'Sin fecha / perpetua', short: 'Sin fecha', color: '#8a9bab', desc: 'Sin fecha válida o licencia perpetua' },
    baja: { label: 'De baja', short: 'De baja', color: '#b3c1cc', desc: 'Licencia dada de baja' }
  };
  const SEM_ORDER = ['vencida', '30', '90', 'vigente', 'sinfecha', 'baja'];

  const STAGE_ORDER = ['Activa', 'En revisión', 'Inactiva x Renovación', 'Vencida', 'De baja'];
  const STAGE_CLASS = {
    'Activa': 'st-activa',
    'En revisión': 'st-revision',
    'Inactiva x Renovación': 'st-renovacion',
    'Vencida': 'st-vencida',
    'De baja': 'st-baja'
  };
  const CRIT_ORDER = ['Alta', 'Media', 'Baja'];

  const FLOW_NAMES = {
    software: 'Licencias software',
    ssl: 'Certificados SSL'
  };

  const FLOW_STAGES = {
    software: {
      order: ['inicio', 'aviso', 'documento', 'generar_solped', 'solped', 'cotizacion', 'oc',
        'conformidad', 'certificado', 'instalacion', 'conformidad_firmada', 'hes', 'factura'],
      meta: {
        inicio: { n: 'Inicio', c: '#7d93a3' },
        aviso: { n: 'Correo de aviso', c: '#4a7fa3' },
        documento: { n: 'Documento firmado', c: '#4f8d86' },
        generar_solped: { n: 'Generar Solped', c: '#8a78b2' },
        solped: { n: 'SOLPED aprobada', c: '#8176ad' },
        cotizacion: { n: 'Cotización', c: '#ae853c' },
        oc: { n: 'OC / OS', c: '#3c7c9c' },
        conformidad: { n: 'Generar conformidad', c: '#ab6057' },
        certificado: { n: 'Certificado de licencia', c: '#5f8a68' },
        instalacion: { n: 'Confirmación de instalación', c: '#4f8a6e' },
        conformidad_firmada: { n: 'Conformidad firmada', c: '#8d5148' },
        hes: { n: 'HES', c: '#6c8b57' },
        factura: { n: 'Factura', c: '#2c6f5c' }
      }
    },
    ssl: {
      order: ['inicio', 'aviso', 'confirmacion', 'csr_deysi', 'csr_jorge', 'renovacion_jorge', 'emision', 'instalacion'],
      meta: {
        inicio: { n: 'Inicio', c: '#7d93a3' },
        aviso: { n: 'Correo de aviso', c: '#4a7fa3' },
        confirmacion: { n: 'Confirmación de renovación', c: '#4f8d86' },
        csr_deysi: { n: 'Pedir CSR a Deysi', c: '#ae853c' },
        csr_jorge: { n: 'Mandar CSR a Jorge Escalante - VLATAM', c: '#8176ad' },
        renovacion_jorge: { n: 'Renovación de certificado por Jorge', c: '#3c7c9c' },
        emision: { n: 'Emisión de certificado', c: '#5f8a68' },
        instalacion: { n: 'Instalación en servidor', c: '#2c6f5c' }
      }
    }
  };

  // Etapas de versiones anteriores del flujo SSL que aún pueden existir en
  // respaldos o en Firestore antes de que el tablero los normalice.
  const FLOW_STAGE_ALIASES = {
    ssl: { precio: 'csr_deysi', pago: 'csr_jorge' }
  };

  function flowStageId(flow, stageId) {
    const aliases = FLOW_STAGE_ALIASES[flow];
    return (aliases && aliases[stageId]) || stageId;
  }

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */
  const $ = (sel, root) => (root || document).querySelector(sel);

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function norm(value) {
    return String(value == null ? '' : value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function titleCase(text) {
    return String(text || '').toLowerCase().replace(/(^|\s|\.)([a-záéíóúüñ])/g, (m, sp, ch) => sp + ch.toUpperCase());
  }

  /* "APELLIDOS APELLIDOS, NOMBRES" -> "Nombres Apellido" */
  function ownerDisplay(owner) {
    if (!owner) return '';
    const clean = String(owner).trim();
    if (!clean) return '';
    if (clean.includes(',')) {
      const parts = clean.split(',');
      const first = parts[0].trim();
      const second = parts.slice(1).join(',').trim();
      const name = second.split(/\s+/).filter(Boolean).slice(0, 2).join(' ');
      const surname = first.split(/\s+/).filter(Boolean)[0] || '';
      const label = [name, surname].filter(Boolean).join(' ');
      return label ? titleCase(label) : titleCase(clean);
    }
    return titleCase(clean);
  }

  function initials(text) {
    return String(text || '?')
      .replace(/,/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  }

  function parseDate(str) {
    if (!str) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(str));
    if (!m) return null;
    const y = Number(m[1]);
    // 1900, 2050, 2099, 2100 son placeholders de la BD.
    if (y < 2000 || y > 2045) return null;
    const d = new Date(y, Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  function diffDays(date) {
    return Math.round((date.getTime() - TODAY.getTime()) / 86400000);
  }

  function fmtDate(str) {
    const d = parseDate(str);
    if (!d) return '';
    return `${String(d.getDate()).padStart(2, '0')} ${MESES_CORTOS[d.getMonth()]} ${d.getFullYear()}`;
  }

  function fmtDateLong(str) {
    const d = parseDate(str);
    if (!d) return '';
    return `${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;
  }

  function fmtCorte() {
    const c = String(META.corte || '');
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(c);
    if (!m) return c || '—';
    return `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` · ${m[4]}:${m[5]}` : ''}`;
  }

  const nf2 = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nfInt = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 });
  const nfMax2 = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });

  function fmtUSD(n) { return `US$ ${nf2.format(Number(n) || 0)}`; }
  function fmtMN(n) { return `S/ ${nf2.format(Number(n) || 0)}`; }
  function fmtInt(n) { return nfInt.format(Number(n) || 0); }

  function fmtCompactUSD(n) {
    const v = Number(n) || 0;
    if (v >= 1e6) return `US$ ${(v / 1e6).toFixed(2)} M`;
    if (v >= 1e3) return `US$ ${(v / 1e3).toFixed(1)} k`;
    return fmtUSD(v);
  }

  /* ------------------------------------------------------------------ */
  /* Modelo                                                              */
  /* ------------------------------------------------------------------ */
  /* Una licencia de tipo "Perpetua" no tiene vencimiento aunque la BD
     traiga una fecha real. También se puede marcar de forma explícita con
     noRenovar: true (o perpetua: true) en el documento de Firestore. */
  function esPerpetua(raw) {
    if (!raw) return false;
    if (raw.noRenovar === true || raw.perpetua === true) return true;
    return norm(raw.type).trim() === 'perpetua';
  }

  function catSem(raw) {
    if (raw.stage === 'De baja') return 'baja';
    if (esPerpetua(raw)) return 'sinfecha';
    const d = parseDate(raw.expiry);
    if (!d) return 'sinfecha';
    const days = diffDays(d);
    if (days < 0) return 'vencida';
    if (days <= 30) return '30';
    if (days <= 90) return '90';
    return 'vigente';
  }

  function buildItems(rawList) {
    return rawList.map((raw) => {
    const perpetual = esPerpetua(raw);
    const expDate = perpetual ? null : parseDate(raw.expiry);
    const actDate = parseDate(raw.activation);
    const owners = Array.isArray(raw.owners) ? raw.owners.filter(Boolean) : [];
    const ownerNames = owners.map((o) => o.name).filter(Boolean);
    const areas = [...new Set(owners.map((o) => o.area).filter(Boolean))];
    const ownerDisplayList = ownerNames.map(ownerDisplay);
    const sem = catSem(raw);
    const req = raw.req || 'Sin Definir';
    const text = norm([
      raw.name, raw.vendor, raw.maker, raw.inv, raw.id, raw.dev, req, raw.stage,
      raw.type, raw.acq, raw.assign, raw.vendorCountry, raw.makerCountry,
      ...ownerNames, ...areas
    ].join(' '));
    return {
      ...raw,
      req,
      _sem: sem,
      _days: expDate ? diffDays(expDate) : null,
      _expDate: expDate,
      _perpetua: perpetual,
      _actDate: actDate,
      _owners: owners,
      _ownerNames: ownerNames,
      _ownerDisplayList: ownerDisplayList,
      _areas: areas,
      _text: text
    };
    });
  }

  const state = {
    query: '',
    status: '',
    req: '',
    crit: '',
    area: '',
    type: '',
    sem: '',
    dateFrom: '',
    dateTo: '',
    sortKey: 'expiry',
    sortDir: 'asc',
    page: 1,
    pageSize: 50
  };

  const DEFAULT_DIR = {
    name: 'asc', stage: 'asc', flow: 'asc', owner: 'asc', vendor: 'asc', crit: 'asc',
    qty: 'desc', priceME: 'desc', activation: 'asc', expiry: 'asc'
  };

  const STAGE_SORT = { 'Activa': 0, 'En revisión': 1, 'Inactiva x Renovación': 2, 'Vencida': 3, 'De baja': 4 };
  const CRIT_SORT = { 'Alta': 0, 'Media': 1, 'Baja': 2 };
  const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

  function countMap(items, fn) {
    const m = new Map();
    items.forEach((it) => {
      const k = fn(it);
      if (k == null) return;
      m.set(k, (m.get(k) || 0) + 1);
    });
    return m;
  }

  /* ------------------------------------------------------------------ */
  /* Vínculo con los flujos por etapas (boards/software y boards/ssl)    */
  /* ------------------------------------------------------------------ */
  function flowName(flow) {
    return FLOW_NAMES[flow] || FLOW_NAMES.software;
  }

  function flowKeysForCard(card) {
    const keys = [];
    const add = (value) => {
      if (value == null) return;
      const key = String(value).trim();
      if (key) keys.push(key);
    };
    add(card && card.inventoryId);
    if (card && Array.isArray(card.inventoryIds)) card.inventoryIds.forEach(add);
    return [...new Set(keys)];
  }

  function rebuildFlowMap() {
    const map = new Map();
    BOARD_FLOWS.forEach((flow) => {
      (BOARD_CARDS[flow] || []).forEach((card) => {
        if (!card || typeof card !== 'object') return;
        const entry = card._flow === flow ? card : { ...card, _flow: flow };
        flowKeysForCard(entry).forEach((key) => {
          if (!map.has(key)) map.set(key, []);
          map.get(key).push(entry);
        });
      });
    });
    FLOW_BY_INV = map;
  }

  function flowCardsFor(it) {
    return FLOW_BY_INV.get(String(it.id)) || [];
  }

  function flowStageMeta(card) {
    const flow = card && card._flow === 'ssl' ? 'ssl' : 'software';
    const defs = FLOW_STAGES[flow] || FLOW_STAGES.software;
    const id = flowStageId(flow, card && card.stage);
    return (defs.meta && defs.meta[id]) || { n: String(id || 'Sin etapa'), c: '#7d93a3' };
  }

  function flowBoardState() {
    const states = BOARD_FLOWS.map((flow) => BOARD_STATUS[flow] || 'loading');
    if (states.some((s) => s === 'loading')) return 'loading';
    if (states.every((s) => s === 'error')) return 'error';
    if (states.some((s) => s === 'error')) return 'partial';
    return 'ready';
  }

  function flowSummary(it) {
    const cards = flowCardsFor(it);
    if (cards.length) {
      return {
        cards,
        label: 'Sí',
        state: 'yes',
        stages: cards.map((c) => flowStageMeta(c).n).join(' · '),
        flows: [...new Set(cards.map((c) => flowName(c._flow)))].join(' · ')
      };
    }
    const boardState = flowBoardState();
    if (boardState === 'loading') {
      return { cards: [], label: 'Consultando…', state: 'loading' };
    }
    if (boardState !== 'ready') {
      return { cards: [], label: 'Sin conexión', state: 'error' };
    }
    return { cards, label: 'No', state: 'no' };
  }

  function flowDetailText(cards) {
    return cards.map((c) => {
      const stage = flowStageMeta(c).n;
      return `${flowName(c._flow)} · ${c.name || 'Tarjeta'} · ${stage}${c.period ? ` · ${c.period}` : ''}`;
    }).join(' · ');
  }

  function hasActiveFilters() {
    return Boolean(state.query.trim() || state.status || state.req || state.crit ||
      state.area || state.type || state.sem || state.dateFrom || state.dateTo);
  }

  function filteredSorted() {
    const q = norm(state.query.trim());
    const list = ITEMS.filter((it) => {
      if (state.status && it.stage !== state.status) return false;
      if (state.req && it.req !== state.req) return false;
      if (state.crit && (it.crit || '') !== state.crit) return false;
      if (state.type && (it.type || '') !== state.type) return false;
      if (state.area) {
        if (state.area === '__none__') { if (it._areas.length) return false; }
        else if (!it._areas.includes(state.area)) return false;
      }
      if (state.sem && it._sem !== state.sem) return false;
      if (state.dateFrom || state.dateTo) {
        if (!it._expDate) return false;
        const exp = String(it.expiry || '').slice(0, 10);
        if (state.dateFrom && exp < state.dateFrom) return false;
        if (state.dateTo && exp > state.dateTo) return false;
      }
      if (q && !it._text.includes(q)) return false;
      return true;
    });

    const key = state.sortKey;
    const dir = state.sortDir === 'desc' ? -1 : 1;

    const val = (it) => {
      switch (key) {
        case 'stage': return STAGE_SORT[it.stage] != null ? STAGE_SORT[it.stage] : null;
        case 'flow': {
          const cards = flowCardsFor(it);
          if (!cards.length) return null;
          const card = cards[0];
          const flow = card._flow === 'ssl' ? 'ssl' : 'software';
          const defs = FLOW_STAGES[flow] || FLOW_STAGES.software;
          const idx = defs.order.indexOf(flowStageId(flow, card.stage));
          const flowRank = flow === 'ssl' ? 1 : 0;
          return flowRank * 100 + (idx < 0 ? 99 : idx);
        }
        case 'owner': return it._ownerDisplayList[0] || null;
        case 'vendor': return it.vendor && it.vendor !== 'Sin definir' ? it.vendor : null;
        case 'crit': return CRIT_SORT[it.crit] != null ? CRIT_SORT[it.crit] : null;
        case 'qty': return it.qty == null ? null : Number(it.qty);
        case 'priceME': return Number(it.priceME) || 0;
        case 'activation': return it._actDate ? it._actDate.getTime() : null;
        case 'expiry': return it._expDate ? it._expDate.getTime() : null;
        default: return it.name && it.name !== '(Sin nombre)' ? it.name : null;
      }
    };

    list.sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      // Las fechas vacías o placeholder siempre van al final.
      if (va == null && vb != null) return 1;
      if (va != null && vb == null) return -1;
      if (va == null && vb == null) return collator.compare(a.name || '', b.name || '');
      let r;
      if (typeof va === 'number' && typeof vb === 'number') r = va - vb;
      else r = collator.compare(String(va), String(vb));
      if (r === 0) r = collator.compare(a.name || '', b.name || '');
      return r * dir;
    });
    return list;
  }

  /* ------------------------------------------------------------------ */
  /* Toast y portapapeles                                                */
  /* ------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(text) {
    const el = $('#inv-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* probar respaldo */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Cabecera y KPIs                                                     */
  /* ------------------------------------------------------------------ */
  function renderHero() {
    const view = META.fuente ? META.fuente.replace(/^BD_TICALicencia\./, '') : 'dbo.vwLILicenciasRegistradas';
    const viewEl = $('#inv-src-view');
    if (viewEl) viewEl.textContent = view;
    const cutoffEl = $('#inv-cutoff');
    if (cutoffEl) cutoffEl.textContent = fmtCorte();
    const chipsEl = $('#inv-hero-chips');
    if (!chipsEl) return;

    const multi = ITEMS.filter((it) => it._ownerDisplayList.length > 1).length;
    chipsEl.innerHTML = `
      <span class="inv-chip"><i class="dot"></i><b>${fmtInt(ITEMS.length)}</b> licencias únicas</span>
      <span class="inv-chip"><b>${fmtInt(TOTAL_REGISTROS)}</b> registros en la vista</span>
      <span class="inv-chip"><b>${fmtInt(multi)}</b> con varios key users</span>
      <span class="inv-chip">Corte <b>${esc(fmtCorte())}</b></span>`;
  }

  function renderKPIs() {
    const total = ITEMS.length;
    const bySem = countMap(ITEMS, (it) => it._sem);
    const activas = ITEMS.filter((it) => it.stage === 'Activa').length;
    const multi = ITEMS.filter((it) => it._ownerDisplayList.length > 1).length;

    const alerts = {};
    ['30', '90', 'vencida'].forEach((k) => {
      const sub = ITEMS.filter((it) => it._sem === k);
      const sinAccion = sub.filter((it) => it.req === 'Sin Definir').length;
      alerts[k] = { n: sub.length, sinAccion, proceso: sub.length - sinAccion };
    });

    const sumME = ITEMS.reduce((s, it) => s + (Number(it.priceME) || 0), 0);
    const sumMN = ITEMS.reduce((s, it) => s + (Number(it.priceMN) || 0), 0);
    const conPrecio = ITEMS.filter((it) => Number(it.priceME) > 0 || Number(it.priceMN) > 0).length;

    const kpis = [
      {
        key: 'total', label: 'Total licencias', value: fmtInt(total),
        sub: `${fmtInt(TOTAL_REGISTROS)} registros · ${fmtInt(multi)} con varios key users`,
        color: '#1c7099', active: false, clickable: true
      },
      {
        key: 'activas', label: 'Activas', value: fmtInt(activas),
        sub: `${total ? Math.round((activas / total) * 100) : 0}% del total`,
        color: '#1b7d61', active: state.status === 'Activa' && !state.sem, clickable: true
      },
      {
        key: '30', label: 'Por vencer ≤ 30 días', value: fmtInt(alerts['30'].n),
        sub: `${fmtInt(alerts['30'].sinAccion)} sin acción · ${fmtInt(alerts['30'].proceso)} en proceso`,
        color: '#d98a1f', active: state.sem === '30', clickable: true
      },
      {
        key: '90', label: 'Por vencer 31–90 días', value: fmtInt(alerts['90'].n),
        sub: `${fmtInt(alerts['90'].sinAccion)} sin acción · ${fmtInt(alerts['90'].proceso)} en proceso`,
        color: '#3b86ad', active: state.sem === '90', clickable: true
      },
      {
        key: 'vencida', label: 'Vencidas', value: fmtInt(alerts.vencida.n),
        sub: `${fmtInt(alerts.vencida.sinAccion)} sin acción · ${fmtInt(alerts.vencida.proceso)} en proceso`,
        color: '#c14b43', active: state.sem === 'vencida', clickable: true
      },
      {
        key: 'money', label: 'Precio ME registrado', value: fmtCompactUSD(sumME),
        sub: `MN: ${fmtMN(sumMN)} · ${fmtInt(conPrecio)} con precio`,
        color: '#0f766e', active: false, clickable: false
      }
    ];

    $('#inv-kpis').innerHTML = kpis.map((k) => {
      const inner = `
        <span class="inv-kpi-label">${esc(k.label)}</span>
        <span class="inv-kpi-value">${esc(k.value)}</span>
        <span class="inv-kpi-sub">${esc(k.sub)}</span>
        ${k.clickable ? '<span class="inv-kpi-go">Ver listado →</span>' : ''}`;
      const cls = `inv-kpi${k.active ? ' active' : ''}`;
      const style = `style="--kpi:${k.color}"`;
      return k.clickable
        ? `<button type="button" class="${cls}" ${style} data-kpi="${esc(k.key)}">${inner}</button>`
        : `<div class="${cls} is-static" ${style}>${inner}</div>`;
    }).join('');

    return bySem;
  }

  /* ------------------------------------------------------------------ */
  /* Filtros rápidos y selects                                           */
  /* ------------------------------------------------------------------ */
  function renderQuick(bySem) {
    const total = ITEMS.length;
    const chips = [{ key: '', label: 'Todas', count: total, color: '#1c7099' }]
      .concat(SEM_ORDER.map((k) => ({ key: k, label: SEM[k].short, count: bySem.get(k) || 0, color: SEM[k].color })));

    $('#inv-quick').innerHTML = chips.map((c) => {
      const on = state.sem === c.key;
      return `<button type="button" class="inv-pill${on ? ' active' : ''}" data-quick="${esc(c.key)}" aria-pressed="${on}">
        <i class="swatch" style="background:${c.color}"></i>${esc(c.label)}<b>${fmtInt(c.count)}</b></button>`;
    }).join('');
  }

  function setOptions(select, html) {
    if (!select) return;
    select.innerHTML = html;
  }

  function option(value, label, count) {
    return `<option value="${esc(value)}">${esc(label)}${count == null ? '' : ` (${fmtInt(count)})`}</option>`;
  }

  function populateSelects() {
    // Estado de licencia
    const stageCounts = countMap(ITEMS, (it) => it.stage);
    const stageKeys = STAGE_ORDER.filter((s) => stageCounts.has(s))
      .concat([...stageCounts.keys()].filter((s) => !STAGE_ORDER.includes(s)));
    setOptions($('#inv-status'),
      '<option value="">Todos los estados</option>' +
      stageKeys.map((s) => option(s, s || 'Sin estado', stageCounts.get(s))).join(''));

    // Etapa del requerimiento
    const reqCounts = [...countMap(ITEMS, (it) => it.req).entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
    setOptions($('#inv-req'),
      '<option value="">Toda etapa del requerimiento</option>' +
      reqCounts.map(([r, n]) => option(r, r, n)).join(''));

    // Criticidad
    const critCounts = countMap(ITEMS, (it) => it.crit);
    const critKeys = CRIT_ORDER.filter((c) => critCounts.has(c))
      .concat([...critCounts.keys()].filter((c) => c && !CRIT_ORDER.includes(c)));
    setOptions($('#inv-crit'),
      '<option value="">Toda criticidad</option>' +
      critKeys.map((c) => option(c, c, critCounts.get(c))).join(''));

    // Tipo de licencia
    const typeCounts = [...countMap(ITEMS, (it) => it.type).entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
    setOptions($('#inv-type'),
      '<option value="">Todos los tipos de licencia</option>' +
      typeCounts.map(([t, n]) => option(t, t, n)).join(''));

    // Áreas
    const areaMap = new Map();
    ITEMS.forEach((it) => it._areas.forEach((a) => areaMap.set(a, (areaMap.get(a) || 0) + 1)));
    const noArea = ITEMS.filter((it) => it._areas.length === 0).length;
    const areaKeys = [...areaMap.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'));
    setOptions($('#inv-area'),
      '<option value="">Todas las áreas</option>' +
      areaKeys.map(([a, n]) => option(a, a, n)).join('') +
      (noArea ? option('__none__', 'Sin área asignada', noArea) : ''));

    // Si una actualización en vivo deja sin opciones un filtro activo, limpiarlo.
    ['status', 'req', 'crit', 'type'].forEach((key) => {
      const sel = $('#inv-' + key);
      if (sel && state[key] && ![...sel.options].some((o) => o.value === state[key])) state[key] = '';
    });
    const areaSel = $('#inv-area');
    if (areaSel && state.area && ![...areaSel.options].some((o) => o.value === state.area)) state.area = '';
    applyStateToControls();
  }

  function applyStateToControls() {
    const q = $('#inv-q');
    if (q && q.value !== state.query) q.value = state.query;
    $('#inv-status').value = state.status;
    $('#inv-req').value = state.req;
    $('#inv-crit').value = state.crit;
    $('#inv-area').value = state.area;
    $('#inv-type').value = state.type;
    const from = $('#inv-date-from');
    if (from && from.value !== state.dateFrom) from.value = state.dateFrom;
    const to = $('#inv-date-to');
    if (to && to.value !== state.dateTo) to.value = state.dateTo;
  }

  /* ------------------------------------------------------------------ */
  /* Gráficos                                                            */
  /* ------------------------------------------------------------------ */
  function renderDonut(bySem) {
    const total = ITEMS.length || 1;
    const r = 46;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const segments = SEM_ORDER.map((key) => {
      const n = bySem.get(key) || 0;
      if (!n) return '';
      const frac = n / ITEMS.length;
      const len = Math.max(c * frac - 1.6, 0.6);
      const pct = ((n / ITEMS.length) * 100).toFixed(1);
      const seg = `<circle class="donut-seg${state.sem === key ? ' active' : ''}" data-sem="${key}" cx="60" cy="60" r="${r}" fill="none" stroke="${SEM[key].color}" stroke-width="17" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 60 60)"><title>${esc(SEM[key].label)}: ${n} (${pct}%)</title></circle>`;
      offset += c * frac;
      return seg;
    }).join('');

    const legend = SEM_ORDER.map((key) => {
      const n = bySem.get(key) || 0;
      const pct = ITEMS.length ? ((n / ITEMS.length) * 100).toFixed(1) : '0.0';
      return `<button type="button" class="legend-item${state.sem === key ? ' active' : ''}" data-sem="${key}" title="${esc(SEM[key].desc)} · clic para filtrar">
        <i style="background:${SEM[key].color}"></i>
        <span>${esc(SEM[key].label)}</span>
        <b>${fmtInt(n)}</b>
        <small>${pct}%</small>
      </button>`;
    }).join('');

    $('#inv-donut').innerHTML = `
      <div class="donut-wrap">
        <div class="donut-box">
          <svg viewBox="0 0 120 120" class="donut" role="img" aria-label="Distribución de licencias por semáforo">
            <circle cx="60" cy="60" r="${r}" fill="none" stroke="#edf2f6" stroke-width="17"></circle>
            ${segments}
          </svg>
          <div class="donut-center"><b>${fmtInt(ITEMS.length)}</b><span>licencias</span></div>
        </div>
        <div class="donut-legend">${legend}</div>
      </div>`;
  }

  function renderMonths() {
    const start = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1);
    const months = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      months.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        count: 0
      });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    let sinFecha = 0;
    let baja = 0;
    ITEMS.forEach((it) => {
      if (it._sem === 'baja') { baja += 1; return; }
      if (!it._expDate) { sinFecha += 1; return; }
      const k = `${it._expDate.getFullYear()}-${String(it._expDate.getMonth() + 1).padStart(2, '0')}`;
      const m = map.get(k);
      if (m) m.count += 1;
    });
    const max = Math.max(1, ...months.map((m) => m.count));

    const cols = months.map((m, i) => {
      const h = m.count ? Math.max(6, Math.round((m.count / max) * 100)) : 0;
      const full = `${MESES[m.month]} ${m.year}`;
      return `<div class="month-col${i === 0 ? ' current' : ''}" title="${esc(full)}: ${m.count} ${m.count === 1 ? 'licencia vence' : 'licencias vencen'}">
        <span class="month-val${m.count ? '' : ' zero'}">${m.count}</span>
        <div class="month-track"><div class="month-bar${m.count ? '' : ' zero'}" style="height:${h}%"></div></div>
        <span class="month-lbl">${MESES_CORTOS[m.month]}<b>${String(m.year).slice(2)}</b></span>
      </div>`;
    }).join('');

    $('#inv-months').innerHTML = `
      <div class="months-chart">${cols}</div>
      <p class="chart-note">${fmtInt(sinFecha)} sin fecha válida y ${fmtInt(baja)} “De baja” no se grafican aquí.</p>`;
  }

  function renderReqBars() {
    const entries = [...countMap(ITEMS, (it) => it.req).entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
    const max = Math.max(1, ...entries.map((e) => e[1]));
    const palette = ['#3b86ad', '#4f8d86', '#5f8a68', '#7a86b8', '#ae853c', '#ab6057'];
    let colorIdx = 0;
    const rows = entries.map(([req, n]) => {
      const color = req === 'Sin Definir' ? '#94a5b3' : palette[colorIdx++ % palette.length];
      const pct = Math.max(2, Math.round((n / max) * 100));
      const active = state.req === req;
      return `<button type="button" class="hbar-row${active ? ' active' : ''}" data-reqbar="${esc(req)}" title="${esc(req)}: ${fmtInt(n)} licencias · clic para filtrar">
        <span class="hbar-label">${esc(req)}</span>
        <span class="hbar-track"><span class="hbar-fill" style="width:${pct}%;background:${color}"></span></span>
        <span class="hbar-val">${fmtInt(n)}</span>
      </button>`;
    }).join('');
    $('#inv-req-bars').innerHTML = `<div class="hbar-list">${rows}</div>`;
  }

  function renderAreaBars() {
    const map = new Map();
    ITEMS.forEach((it) => it._areas.forEach((a) => map.set(a, (map.get(a) || 0) + 1)));
    const noArea = ITEMS.filter((it) => it._areas.length === 0).length;
    const entries = [...map.entries()].map(([area, n]) => ({ key: area, label: area, count: n }));
    entries.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));

    const top = entries.slice(0, 8);
    const rest = entries.slice(8);
    const restCount = rest.reduce((s, e) => s + e.count, 0);
    const max = Math.max(1, ...entries.map((e) => e.count));
    const palette = ['#1c7099', '#2f7ea6', '#4a92b6', '#5fa2c2', '#7ab2cc'];

    const rowHtml = (e, color, clickable) => {
      const pct = Math.max(2, Math.round((e.count / max) * 100));
      const cls = `hbar-row${!clickable ? ' is-static' : ''}${state.area === e.key && clickable ? ' active' : ''}`;
      const tag = clickable ? 'button' : 'div';
      const attr = clickable
        ? ` type="button" data-areabar="${esc(e.key)}" title="${esc(e.label)}: ${fmtInt(e.count)} licencias · clic para filtrar"`
        : ' title="Áreas fuera del top 8"';
      return `<${tag} class="${cls}"${attr}>
        <span class="hbar-label">${esc(e.label)}</span>
        <span class="hbar-track"><span class="hbar-fill" style="width:${pct}%;background:${color}"></span></span>
        <span class="hbar-val">${fmtInt(e.count)}</span>
      </${tag}>`;
    };

    let html = top.map((e, i) => rowHtml(e, palette[Math.min(i, palette.length - 1)], true)).join('');
    if (restCount) html += rowHtml({ key: '__rest__', label: `Otras áreas (${rest.length})`, count: restCount }, '#b3c1cc', false);
    const note = noArea
      ? `<p class="chart-note">${fmtInt(noArea)} licencias no tienen área asignada (filtrables en el listado).</p>`
      : '';
    $('#inv-area-bars').innerHTML = `<div class="hbar-list">${html}</div>${note}`;
  }

  /* ------------------------------------------------------------------ */
  /* Tabla                                                               */
  /* ------------------------------------------------------------------ */
  function stageClass(stage) {
    return STAGE_CLASS[stage] || 'st-otro';
  }

  function critClass(crit) {
    return crit === 'Alta' ? 'crit-alta' : crit === 'Media' ? 'crit-media' : crit === 'Baja' ? 'crit-baja' : 'crit-otro';
  }

  function expiresCell(it) {
    if (!it._expDate) {
      const rawTitle = it.expiry ? ` title="Valor en BD: ${esc(it.expiry)}"` : '';
      const label = it._perpetua ? 'Perpetua' : 'Sin fecha';
      return `<div class="date muted"${rawTitle}>${label}</div><span class="exp-tag muted">Sin vencimiento</span>`;
    }
    const date = `<div class="date">${esc(fmtDate(it.expiry))}</div>`;
    if (it._sem === 'baja') return date;
    const d = it._days;
    if (it._sem === 'vencida') {
      return `${date}<span class="exp-tag late">Venció hace ${fmtInt(Math.abs(d))} d</span>`;
    }
    if (it._sem === '30') {
      return `${date}<span class="exp-tag soon">${d === 0 ? 'Vence hoy' : `En ${fmtInt(d)} d`}</span>`;
    }
    if (it._sem === '90') {
      return `${date}<span class="exp-tag mid">En ${fmtInt(d)} d</span>`;
    }
    return `${date}<span class="exp-tag ok">Vigente</span>`;
  }

  function flowCell(it) {
    const cards = flowCardsFor(it);
    if (!cards.length) {
      const boardState = flowBoardState();
      if (boardState === 'loading') {
        return '<span class="flow-no muted">…</span><div class="cell-sub">Consultando flujos</div>';
      }
      if (boardState !== 'ready') {
        return '<span class="flow-no muted" title="No se pudieron leer los tableros boards/software y boards/ssl">—</span><div class="cell-sub">Sin conexión</div>';
      }
      return '<span class="flow-no">No</span><div class="cell-sub">Fuera del flujo</div>';
    }
    const stage = flowStageMeta(cards[0]);
    const detail = flowDetailText(cards);
    const more = cards.length > 1 ? ` +${cards.length - 1}` : '';
    return `<span class="flow-yes" title="${esc(detail)}">Sí${more}</span>
      <div class="cell-sub cell-ellipsis" title="${esc(detail)}"><span class="flow-stage" style="--fc:${stage.c}">${esc(stage.n)}</span></div>`;
  }

  function rowHTML(it) {
    const name = it.name || '(Sin nombre)';
    const vendor = it.vendor || 'Sin definir';
    const maker = it.maker || '';
    const owners = it._ownerDisplayList;
    const ownerMain = owners[0] || 'Sin key user';
    const extra = owners.length > 1
      ? `<span class="multi-badge" title="${esc(owners.slice(1).join(', '))}">+${owners.length - 1}</span>` : '';
    const areas = it._areas;
    const areaMain = areas.length
      ? (areas.length > 1 ? `${areas[0]} +${areas.length - 1}` : areas[0])
      : 'Sin área';
    const ownerTitle = it._owners.length
      ? it._owners.map((o) => `${o.name ? ownerDisplay(o.name) : 'Sin key user'}${o.area ? ` (${o.area})` : ''}`).join(' · ')
      : 'Sin key user asignado';
    const subVendor = maker && maker !== vendor ? `Fab. ${maker}` : (it.vendorCountry || '—');
    const priceME = Number(it.priceME) || 0;
    const priceMN = Number(it.priceMN) || 0;
    const priceHtml = priceME > 0
      ? `<b class="price">${esc(fmtUSD(priceME))}</b>${priceMN > 0 ? `<div class="cell-sub">${esc(fmtMN(priceMN))}</div>` : ''}`
      : (priceMN > 0 ? `<span class="muted">—</span><div class="cell-sub">${esc(fmtMN(priceMN))}</div>` : '<span class="muted">—</span>');

    return `<tr data-id="${esc(it.id)}" tabindex="0" aria-label="${esc(name)}, ${esc(it.stage || 'sin estado')}, vence ${esc(it._expDate ? fmtDate(it.expiry) : 'sin fecha')}. Enter para ver la ficha.">
      <td class="col-name">
        <div class="cell-strong cell-ellipsis" title="${esc(name)}">${esc(name)}</div>
        <div class="cell-sub cell-ellipsis" title="${esc([it.inv, it.type, it.dev].filter(Boolean).join(' · '))}">
          <span class="mono">${esc(it.inv || 'Sin código')}</span>${it.type ? ` · ${esc(it.type)}` : ''}
        </div>
      </td>
      <td class="col-stage">
        <span class="pill ${stageClass(it.stage)}">${esc(it.stage || '—')}</span>
        <div class="cell-sub cell-ellipsis" title="${esc(it.req)}">${esc(it.req)}</div>
      </td>
      <td class="col-flow">${flowCell(it)}</td>
      <td class="col-owner">
        <div class="cell-strong cell-ellipsis" title="${esc(ownerTitle)}">${esc(ownerMain)}${extra}</div>
        <div class="cell-sub cell-ellipsis" title="${esc(areas.join(' · ') || 'Sin área asignada')}">${esc(areaMain)}</div>
      </td>
      <td class="col-vendor">
        <div class="cell-strong cell-ellipsis" title="${esc(vendor)}">${esc(vendor)}</div>
        <div class="cell-sub cell-ellipsis" title="${esc(maker || '')}">${esc(subVendor)}</div>
      </td>
      <td><span class="pill ${critClass(it.crit)}">${esc(it.crit || '—')}</span></td>
      <td class="num">${it.qty == null ? '<span class="muted">—</span>' : esc(fmtInt(it.qty))}</td>
      <td class="num">${priceHtml}</td>
      <td class="col-date">${it._actDate ? `<span class="date">${esc(fmtDate(it.activation))}</span>` : '<span class="muted">—</span>'}</td>
      <td class="col-exp">${expiresCell(it)}</td>
    </tr>`;
  }

  function updateSortUI() {
    document.querySelectorAll('#inv-table .inv-sort').forEach((btn) => {
      const active = btn.dataset.sort === state.sortKey;
      const icon = btn.querySelector('i');
      if (icon) icon.textContent = active ? (state.sortDir === 'asc' ? '↑' : '↓') : '↕';
      btn.classList.toggle('active', active);
      const th = btn.closest('th');
      if (th) th.setAttribute('aria-sort', active ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
    });
  }

  function renderTableOnly() {
    const list = filteredSorted();
    const total = list.length;
    const size = state.pageSize === 'all' ? Math.max(1, total) : (Number(state.pageSize) || 50);
    const totalPages = Math.max(1, Math.ceil(total / size));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;

    const from = total ? (state.page - 1) * size + 1 : 0;
    const to = Math.min(total, state.page * size);
    const pageItems = total ? list.slice(from - 1, to) : [];

    const tbody = $('#inv-rows');
    const table = $('#inv-table');
    const empty = $('#inv-empty');
    tbody.innerHTML = pageItems.map(rowHTML).join('');
    table.classList.toggle('hidden', total === 0);
    empty.classList.toggle('hidden', total !== 0);

    updateSortUI();

    const anyBoardReady = BOARD_FLOWS.some((flow) => BOARD_STATUS[flow] === 'ready');
    const linkedFlow = anyBoardReady ? ITEMS.filter((it) => flowCardsFor(it).length).length : 0;
    const flowText = anyBoardReady ? ` · ${fmtInt(linkedFlow)} en flujo por etapas` : '';
    const base = `${fmtInt(ITEMS.length)} licencias consolidadas · ${fmtInt(TOTAL_REGISTROS)} registros en la vista${flowText}`;
    $('#inv-listing-sub').textContent = hasActiveFilters() ? `${base} · ${fmtInt(total)} coinciden con los filtros` : base;

    $('#inv-range').textContent = total
      ? `Mostrando ${fmtInt(from)}–${fmtInt(to)} de ${fmtInt(total)} licencias`
      : 'Sin resultados';
    $('#inv-pageinfo').textContent = `Página ${fmtInt(state.page)} de ${fmtInt(totalPages)}`;
    const prev = $('#inv-prev');
    const next = $('#inv-next');
    prev.disabled = state.page <= 1;
    next.disabled = state.page >= totalPages;
    $('#inv-clear').disabled = !hasActiveFilters();
  }

  function renderSummary() {
    const bySem = renderKPIs();
    renderQuick(bySem);
    renderDonut(bySem);
    renderMonths();
    renderReqBars();
    renderAreaBars();
  }

  /* ------------------------------------------------------------------ */
  /* Acciones de filtro                                                  */
  /* ------------------------------------------------------------------ */
  function clearFiltersState() {
    state.query = '';
    state.status = '';
    state.req = '';
    state.crit = '';
    state.area = '';
    state.type = '';
    state.sem = '';
    state.dateFrom = '';
    state.dateTo = '';
    state.page = 1;
  }

  function scrollToListing() {
    const el = $('#inv-listing');
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function resetAll(scroll) {
    clearFiltersState();
    applyStateToControls();
    renderSummary();
    renderTableOnly();
    if (scroll) scrollToListing();
  }

  function setOnly(partial, scroll) {
    clearFiltersState();
    Object.assign(state, partial);
    applyStateToControls();
    renderSummary();
    renderTableOnly();
    if (scroll) scrollToListing();
  }

  /* ------------------------------------------------------------------ */
  /* Exportar CSV                                                        */
  /* ------------------------------------------------------------------ */
  function csvCell(value) {
    const s = String(value == null ? '' : value);
    return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportCSV() {
    const list = filteredSorted();
    const head = [
      'ID', 'Software', 'Estado licencia', 'Etapa requerimiento', 'En flujo por etapas', 'Flujo del tablero', 'Etapa del flujo', 'Tarjeta del flujo', 'Criticidad',
      'Tipo desarrollo', 'Tipo licencia', 'Tipo adquisición', 'Tipo asignación',
      'Proveedor', 'País proveedor', 'Fabricante', 'País fabricante', 'Código inventario',
      'Key users', 'Áreas', 'Cantidad', 'Precio ME (US$)', 'Precio MN (S/)',
      'Fecha activación', 'Fecha vencimiento', 'Estado vencimiento', 'Días restantes', 'Registros en la vista'
    ];
    const rows = list.map((it) => {
      const flow = flowSummary(it);
      const stages = flow.cards.map((c) => flowStageMeta(c).n).join(' | ');
      const cardNames = flow.cards.map((c) => `${c.name || 'Tarjeta'}${c.period ? ` (${c.period})` : ''}`).join(' | ');
      return [
        it.id, it.name, it.stage, it.req,
        flow.state === 'yes' ? 'Sí' : flow.state === 'no' ? 'No' : '',
        flow.flows || '', stages, cardNames,
        it.crit, it.dev, it.type, it.acq, it.assign,
        it.vendor, it.vendorCountry, it.maker, it.makerCountry, it.inv,
        it._owners.map((o) => `${o.name || 'Sin key user'}${o.area ? ` (${o.area})` : ''}`).join(' | '),
        it._areas.join(' | '),
        it.qty == null ? '' : it.qty,
        Number(it.priceME) || 0,
        Number(it.priceMN) || 0,
        it.activation || '',
        it._expDate ? it.expiry : '',
        SEM[it._sem].label,
        it._days == null ? '' : it._days,
        it.records || 1
      ];
    });

    const csv = '\ufeff' + [head, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const datePart = String(META.corte || new Date().toISOString()).slice(0, 10);
    a.href = url;
    a.download = `inventario-licencias-${datePart}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`CSV exportado · ${fmtInt(list.length)} licencias`);
  }

  /* ------------------------------------------------------------------ */
  /* Ficha de detalle (lectura y edición)                                */
  /* ------------------------------------------------------------------ */
  function detailItem(label, value, extra, wide) {
    return `<div class="inv-detail-item${wide ? ' wide' : ''}">
      <small>${esc(label)}</small>
      <b>${value == null || value === '' ? '—' : value}</b>
      ${extra ? `<span class="inv-raw">${extra}</span>` : ''}
    </div>`;
  }

  function daysText(it) {
    if (it._days == null) return it._perpetua ? 'No requiere renovación' : 'Sin fecha válida';
    if (it._days < 0) return `Venció hace ${fmtInt(Math.abs(it._days))} días`;
    if (it._days === 0) return 'Vence hoy';
    return `Faltan ${fmtInt(it._days)} días`;
  }

  function fichaText(it) {
    const owners = it._owners.length
      ? it._owners.map((o) => `${o.name ? ownerDisplay(o.name) : 'Sin key user'}${o.area ? ` — ${o.area}` : ''}`).join('; ')
      : 'Sin key user asignado';
    const flow = flowSummary(it);
    const flowText = flow.state === 'yes'
      ? `Sí · ${flow.stages}${flow.cards.length ? ` (${flowDetailText(flow.cards)})` : ''}`
      : flow.state === 'no' ? 'No está en el flujo por etapas' : flow.label;
    return [
      `${it.name} (licencia #${it.id})`,
      `Estado: ${it.stage || '—'} · Requerimiento: ${it.req || '—'} · Semáforo: ${SEM[it._sem].label}`,
      `Flujo por etapas: ${flowText}`,
      `Key users: ${owners}`,
      `Proveedor: ${it.vendor || '—'} · Fabricante: ${it.maker || '—'}`,
      `Tipo: ${[it.type, it.assign, it.dev].filter(Boolean).join(' · ') || '—'}`,
      `Criticidad: ${it.crit || '—'} · Cantidad: ${it.qty == null ? '—' : fmtInt(it.qty)}`,
      `Precio ME: ${fmtUSD(it.priceME)}${Number(it.priceMN) > 0 ? ` · Precio MN: ${fmtMN(it.priceMN)}` : ''}`,
      `Activación: ${it._actDate ? fmtDateLong(it.activation) : '—'} · Vencimiento: ${it._expDate ? fmtDateLong(it.expiry) : 'Sin fecha / perpetua'} (${daysText(it)})`,
      `Código de inventario: ${it.inv || '—'}`
    ].join('\n');
  }

  let openDetailId = null;
  let detailMode = 'view';
  let detailBaseline = null;
  let detailSaving = false;

  function dateFieldValue(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value == null ? '' : value).trim());
    if (!m || Number(m[1]) < 1000) return '';
    return `${m[1]}-${m[2]}-${m[3]}`;
  }

  function uniqueValues(values) {
    const set = new Set();
    values.forEach((value) => {
      const text = String(value == null ? '' : value).trim();
      if (text) set.add(text);
    });
    return [...set].sort((a, b) => a.localeCompare(b, 'es'));
  }

  function datalistHtml(id, values) {
    return `<datalist id="${id}">${uniqueValues(values).map((v) => `<option value="${esc(v)}"></option>`).join('')}</datalist>`;
  }

  function editDatalistsHtml() {
    const pick = (key) => RAW.map((l) => (l ? l[key] : ''));
    const owners = [];
    const areas = [];
    RAW.forEach((l) => {
      if (!l || !Array.isArray(l.owners)) return;
      l.owners.forEach((o) => {
        if (!o) return;
        if (o.name) owners.push(o.name);
        if (o.area) areas.push(o.area);
      });
    });
    return [
      datalistHtml('inv-dl-req', pick('req')),
      datalistHtml('inv-dl-type', pick('type')),
      datalistHtml('inv-dl-acq', pick('acq')),
      datalistHtml('inv-dl-assign', pick('assign')),
      datalistHtml('inv-dl-dev', pick('dev')),
      datalistHtml('inv-dl-vendor', pick('vendor')),
      datalistHtml('inv-dl-vcountry', pick('vendorCountry')),
      datalistHtml('inv-dl-maker', pick('maker')),
      datalistHtml('inv-dl-mcountry', pick('makerCountry')),
      datalistHtml('inv-dl-owner', owners),
      datalistHtml('inv-dl-area', areas)
    ].join('');
  }

  function formStateFromItem(it) {
    return {
      name: String(it.name || '').trim(),
      stage: it.stage || 'Activa',
      req: String(it.req || '').trim(),
      crit: String(it.crit || '').trim(),
      type: String(it.type || '').trim(),
      acq: String(it.acq || '').trim(),
      assign: String(it.assign || '').trim(),
      dev: String(it.dev || '').trim(),
      inv: String(it.inv || '').trim(),
      qty: it.qty == null || it.qty === '' ? '' : String(it.qty),
      priceME: Number(it.priceME) || 0,
      priceMN: Number(it.priceMN) || 0,
      activation: dateFieldValue(it.activation),
      expiry: dateFieldValue(it.expiry),
      vendor: String(it.vendor || '').trim(),
      vendorCountry: String(it.vendorCountry || '').trim(),
      maker: String(it.maker || '').trim(),
      makerCountry: String(it.makerCountry || '').trim(),
      noRenovar: it.noRenovar === true || it.perpetua === true,
      owners: (it._owners || []).map((o) => ({
        name: String(o.name == null ? '' : o.name).trim(),
        area: String(o.area == null ? '' : o.area).trim()
      }))
    };
  }

  function canonicalFormState(raw) {
    const textOrNull = (value) => {
      const text = String(value == null ? '' : value).trim();
      return text || null;
    };
    const parsePrice = (value) => {
      const text = String(value == null ? '' : value).trim();
      return text === '' ? 0 : Number(text);
    };
    const qtyText = String(raw.qty == null ? '' : raw.qty).trim();
    return {
      name: String(raw.name == null ? '' : raw.name).trim(),
      stage: textOrNull(raw.stage) || 'Activa',
      req: textOrNull(raw.req),
      crit: textOrNull(raw.crit),
      type: textOrNull(raw.type),
      acq: textOrNull(raw.acq),
      assign: textOrNull(raw.assign),
      dev: textOrNull(raw.dev),
      inv: textOrNull(raw.inv),
      qty: qtyText === '' ? null : Number(qtyText),
      priceME: parsePrice(raw.priceME),
      priceMN: parsePrice(raw.priceMN),
      activation: textOrNull(raw.activation),
      expiry: textOrNull(raw.expiry),
      vendor: textOrNull(raw.vendor),
      vendorCountry: textOrNull(raw.vendorCountry),
      maker: textOrNull(raw.maker),
      makerCountry: textOrNull(raw.makerCountry),
      noRenovar: raw.noRenovar === true,
      owners: (Array.isArray(raw.owners) ? raw.owners : [])
        .map((o) => ({
          name: textOrNull(o && o.name),
          area: textOrNull(o && o.area)
        }))
        .filter((o) => o.name || o.area)
    };
  }

  const DETAIL_FIELD_KEYS = [
    'name', 'stage', 'req', 'crit', 'type', 'acq', 'assign', 'dev', 'inv',
    'qty', 'priceME', 'priceMN', 'activation', 'expiry',
    'vendor', 'vendorCountry', 'maker', 'makerCountry', 'owners'
  ];

  function diffDetailPatch(base, draft) {
    const patch = {};
    DETAIL_FIELD_KEYS.forEach((key) => {
      if (JSON.stringify(base[key]) !== JSON.stringify(draft[key])) patch[key] = draft[key];
    });
    if (base.noRenovar !== draft.noRenovar) {
      if (draft.noRenovar) {
        patch.noRenovar = true;
        patch.perpetua = undefined;
      } else {
        patch.noRenovar = undefined;
        patch.perpetua = undefined;
      }
    }
    return patch;
  }

  function ownerEditRowHtml(owner) {
    const o = owner || {};
    return `<div class="inv-owner-edit" data-owner-row>
      <input type="text" data-owner-name list="inv-dl-owner" maxlength="120" value="${esc(o.name || '')}" placeholder="Apellidos y nombres" aria-label="Key user" />
      <input type="text" data-owner-area list="inv-dl-area" maxlength="120" value="${esc(o.area || '')}" placeholder="Área" aria-label="Área" />
      <button type="button" class="inv-owner-del" data-owner-del aria-label="Quitar key user" title="Quitar key user">×</button>
    </div>`;
  }

  function renderViewDetailHtml(it) {
    const owners = it._owners;
    const expValue = it._expDate
      ? esc(fmtDateLong(it.expiry))
      : (it._perpetua ? 'Perpetua / sin vencimiento' : 'Sin fecha / perpetua');
    const expExtra = !it._expDate && it.expiry ? `Valor en BD: ${esc(it.expiry)}` : '';
    const actValue = it._actDate ? esc(fmtDateLong(it.activation)) : '—';
    const actExtra = !it._actDate && it.activation ? `Valor en BD: ${esc(it.activation)}` : '';
    const flow = flowSummary(it);
    const flowTag = flow.state === 'yes'
      ? `<span class="inv-flow-tag is-in">En flujo · ${esc(flow.stages)}</span>`
      : `<span class="inv-flow-tag">${flow.state === 'no' ? 'Fuera del flujo por etapas' : esc(flow.label)}</span>`;
    const flowValue = flow.state === 'yes'
      ? `Sí · ${esc(flow.stages)}`
      : (flow.state === 'no' ? 'No' : esc(flow.label));
    const flowExtra = flow.state === 'yes' ? esc(flowDetailText(flow.cards)) : '';

    const ownersHtml = owners.length
      ? `<div class="inv-owner-list">${owners.map((o) => `
          <div class="inv-owner-row">
            <i>${esc(initials(o.name || '?'))}</i>
            <div>
              <b>${esc(o.name ? ownerDisplay(o.name) : 'Sin key user')}</b>
              <small>${esc(o.area || 'Sin área asignada')}</small>
            </div>
          </div>`).join('')}</div>`
      : '<div class="inv-no-owner">Sin key user asignado en la vista.</div>';

    return `
      <div class="dialog-head">
        <div>
          <div class="dlg-eyebrow">LICENCIA #${esc(it.id)}${it.inv ? ` · ${esc(it.inv)}` : ''}</div>
          <h2 id="inv-dlg-title">${esc(it.name)}</h2>
          <p>${esc([it.type, it.assign].filter(Boolean).join(' · ') || 'Ficha del inventario')}</p>
        </div>
        <button type="button" class="x" data-close aria-label="Cerrar">×</button>
      </div>
      <div class="dlg-body">
        <div class="inv-detail-tags">
          <span class="pill ${stageClass(it.stage)}">${esc(it.stage || '—')}</span>
          <span class="pill ${critClass(it.crit)}">Criticidad ${esc(it.crit || '—')}</span>
          <span class="inv-sem-tag" style="--sw:${SEM[it._sem].color}"><i></i>${esc(SEM[it._sem].label)}</span>
          ${flowTag}
          ${it.records > 1 ? `<span class="inv-rec-tag">${esc(it.records)} registros en la vista</span>` : ''}
        </div>

        <div class="inv-detail-grid">
          ${detailItem('Flujo por etapas', flowValue, flowExtra, true)}
          ${detailItem('Etapa del requerimiento', esc(it.req || '—'))}
          ${detailItem('Semáforo', esc(SEM[it._sem].label))}
          ${detailItem('Días restantes', esc(daysText(it)))}
          ${detailItem('Cantidad de licencias', it.qty == null ? '—' : esc(fmtInt(it.qty)))}
          ${detailItem('Precio ME', esc(fmtUSD(it.priceME)))}
          ${detailItem('Precio MN', esc(fmtMN(it.priceMN)))}
          ${detailItem('Tipo de licencia', esc(it.type || '—'))}
          ${detailItem('Tipo de adquisición', esc(it.acq || '—'))}
          ${detailItem('Tipo de asignación', esc(it.assign || '—'))}
          ${detailItem('Tipo de desarrollo', esc(it.dev || '—'))}
          ${detailItem('Código de inventario', esc(it.inv || '—'))}
          ${detailItem('Criticidad', esc(it.crit || '—'))}
          ${detailItem('Proveedor', esc(it.vendor || '—'), it.vendorCountry ? `País: ${esc(it.vendorCountry)}` : '', true)}
          ${detailItem('Fabricante', esc(it.maker || '—'), it.makerCountry ? `País: ${esc(it.makerCountry)}` : '')}
          ${detailItem('Fecha de activación', actValue, actExtra)}
          ${detailItem('Fecha de vencimiento', expValue, expExtra)}
        </div>

        <h4 class="inv-detail-h">Key users / áreas</h4>
        ${ownersHtml}
      </div>
      <div class="dlg-foot">
        <span class="list-foot">Firestore · boards/inventario · edición en línea</span>
        <div class="right">
          <button type="button" class="btn ghost" data-close>Cerrar</button>
          <button type="button" class="btn ghost" id="inv-copy">Copiar ficha</button>
          <button type="button" class="btn primary" id="inv-edit" title="Editar esta licencia en Firestore">✎ Editar</button>
        </div>
      </div>`;
  }

  function renderEditDetailHtml(it, d) {
    const stageOpts = STAGE_ORDER.concat(d.stage && !STAGE_ORDER.includes(d.stage) ? [d.stage] : []);
    const critOpts = CRIT_ORDER.concat(d.crit && !CRIT_ORDER.includes(d.crit) ? [d.crit] : []);
    const ownerRows = d.owners.map(ownerEditRowHtml).join('');
    const ownersEmpty = d.owners.length === 0;
    return `
      <div class="dialog-head">
        <div>
          <div class="dlg-eyebrow">EDITANDO · LICENCIA #${esc(it.id)}${it.inv ? ` · ${esc(it.inv)}` : ''}</div>
          <h2 id="inv-dlg-title">${esc(it.name)}</h2>
          <p>Modifica los datos y guarda en Firestore</p>
        </div>
        <button type="button" class="x" data-close aria-label="Cerrar">×</button>
      </div>
      <form id="inv-edit-form" class="inv-form" novalidate>
        <div class="dlg-body">
          <div class="inv-edit-note">
            Los cambios se guardan en <b>Firestore</b> (<b>boards/inventario</b>) y se replican a las tarjetas vinculadas del flujo por etapas.
          </div>
          <div id="inv-form-error" class="inv-form-error hidden" role="alert"></div>
          <div class="field">
            <label for="inv-f-name">Nombre de la licencia / software *</label>
            <input id="inv-f-name" name="name" maxlength="120" value="${esc(d.name)}" placeholder="Ej. MinePlan 3D" />
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-stage">Estado de la licencia</label>
              <select id="inv-f-stage" name="stage">
                ${stageOpts.map((s) => `<option value="${esc(s)}"${s === d.stage ? ' selected' : ''}>${esc(s || 'Sin estado')}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="inv-f-req">Etapa del requerimiento</label>
              <input id="inv-f-req" name="req" list="inv-dl-req" maxlength="120" value="${esc(d.req)}" placeholder="Ej. Sin Definir" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-crit">Criticidad</label>
              <select id="inv-f-crit" name="crit">
                <option value=""${d.crit ? '' : ' selected'}>Sin definir</option>
                ${critOpts.map((c) => `<option value="${esc(c)}"${c === d.crit ? ' selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="inv-f-type">Tipo de licencia</label>
              <input id="inv-f-type" name="type" list="inv-dl-type" maxlength="120" value="${esc(d.type)}" placeholder="Suscripción / Perpetua" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-acq">Tipo de adquisición</label>
              <input id="inv-f-acq" name="acq" list="inv-dl-acq" maxlength="120" value="${esc(d.acq)}" />
            </div>
            <div class="field">
              <label for="inv-f-assign">Tipo de asignación</label>
              <input id="inv-f-assign" name="assign" list="inv-dl-assign" maxlength="120" value="${esc(d.assign)}" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-dev">Tipo de desarrollo</label>
              <input id="inv-f-dev" name="dev" list="inv-dl-dev" maxlength="120" value="${esc(d.dev)}" />
            </div>
            <div class="field">
              <label for="inv-f-inv">Código de inventario</label>
              <input id="inv-f-inv" name="inv" maxlength="40" value="${esc(d.inv)}" placeholder="SOF-0000" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-qty">Cantidad de licencias</label>
              <input id="inv-f-qty" name="qty" type="number" min="0" step="1" value="${esc(d.qty)}" placeholder="—" />
            </div>
            <div class="field">
              <label for="inv-f-priceME">Precio ME (US$)</label>
              <input id="inv-f-priceME" name="priceME" type="number" min="0" step="0.01" value="${esc(d.priceME)}" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-priceMN">Precio MN (S/)</label>
              <input id="inv-f-priceMN" name="priceMN" type="number" min="0" step="0.01" value="${esc(d.priceMN)}" />
            </div>
            <div class="field">
              <label for="inv-f-vendor">Proveedor</label>
              <input id="inv-f-vendor" name="vendor" list="inv-dl-vendor" maxlength="120" value="${esc(d.vendor)}" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-vcountry">País del proveedor</label>
              <input id="inv-f-vcountry" name="vendorCountry" list="inv-dl-vcountry" maxlength="80" value="${esc(d.vendorCountry)}" />
            </div>
            <div class="field">
              <label for="inv-f-maker">Fabricante</label>
              <input id="inv-f-maker" name="maker" list="inv-dl-maker" maxlength="120" value="${esc(d.maker)}" />
            </div>
          </div>
          <div class="row2">
            <div class="field">
              <label for="inv-f-mcountry">País del fabricante</label>
              <input id="inv-f-mcountry" name="makerCountry" list="inv-dl-mcountry" maxlength="80" value="${esc(d.makerCountry)}" />
            </div>
            <div class="field">
              <label for="inv-f-activation">Fecha de activación</label>
              <input id="inv-f-activation" name="activation" type="date" value="${esc(d.activation)}" />
            </div>
          </div>
          <div class="field">
            <label for="inv-f-expiry">Fecha de vencimiento</label>
            <input id="inv-f-expiry" name="expiry" type="date" value="${esc(d.expiry)}" />
          </div>
          <label class="inv-check" for="inv-f-norenovar">
            <input id="inv-f-norenovar" name="noRenovar" type="checkbox"${d.noRenovar ? ' checked' : ''} />
            <span>
              <b>No requiere renovación</b> (licencia perpetua / sin vencimiento)
              <small>Si está marcado, la fecha de vencimiento no se usa en alertas ni KPIs. El tipo «Perpetua» también se considera sin vencimiento.</small>
            </span>
          </label>

          <h4 class="inv-detail-h">Key users / áreas</h4>
          <div id="inv-owner-edit" class="inv-owner-edit-list">${ownerRows}</div>
          <p id="inv-owner-empty" class="inv-no-owner${ownersEmpty ? '' : ' hidden'}">Sin key user asignado. Puedes agregar uno.</p>
          <button type="button" class="btn ghost inv-owner-add" id="inv-owner-add">+ Agregar key user</button>
          <p class="inv-form-hint">Cada fila es un key user con su área. Si la licencia tiene tarjetas vinculadas en el flujo, se mantiene sincronizado el responsable correspondiente.</p>
        </div>
        <div class="dlg-foot">
          <span class="list-foot">Editando · Firestore · boards/inventario</span>
          <div class="right">
            <button type="button" class="btn ghost" data-cancel-edit>Cancelar</button>
            <button type="submit" class="btn primary" id="inv-save">Guardar cambios</button>
          </div>
        </div>
      </form>
      ${editDatalistsHtml()}`;
  }

  function collectEditForm() {
    const form = $('#inv-edit-form');
    if (!form) return null;
    const value = (name) => {
      const el = form.querySelector(`[name="${name}"]`);
      return el ? String(el.value == null ? '' : el.value).trim() : '';
    };
    const check = form.querySelector('[name="noRenovar"]');
    const owners = [...form.querySelectorAll('[data-owner-row]')].map((row) => {
      const nameEl = row.querySelector('[data-owner-name]');
      const areaEl = row.querySelector('[data-owner-area]');
      return {
        name: nameEl ? String(nameEl.value || '').trim() : '',
        area: areaEl ? String(areaEl.value || '').trim() : ''
      };
    });
    return {
      name: value('name'), stage: value('stage'), req: value('req'), crit: value('crit'),
      type: value('type'), acq: value('acq'), assign: value('assign'), dev: value('dev'),
      inv: value('inv'), qty: value('qty'), priceME: value('priceME'), priceMN: value('priceMN'),
      activation: value('activation'), expiry: value('expiry'),
      vendor: value('vendor'), vendorCountry: value('vendorCountry'),
      maker: value('maker'), makerCountry: value('makerCountry'),
      noRenovar: Boolean(check && check.checked),
      owners
    };
  }

  function validateDetailForm(raw, canonical) {
    if (!raw.name) return { message: 'El nombre de la licencia es obligatorio.', focus: '#inv-f-name' };
    const qtyText = String(raw.qty == null ? '' : raw.qty).trim();
    if (qtyText !== '' && (!Number.isFinite(canonical.qty) || !Number.isInteger(canonical.qty) || canonical.qty < 0)) {
      return { message: 'La cantidad debe ser un número entero mayor o igual a 0.', focus: '#inv-f-qty' };
    }
    if (!Number.isFinite(canonical.priceME) || canonical.priceME < 0) {
      return { message: 'El precio ME debe ser un número mayor o igual a 0.', focus: '#inv-f-priceME' };
    }
    if (!Number.isFinite(canonical.priceMN) || canonical.priceMN < 0) {
      return { message: 'El precio MN debe ser un número mayor o igual a 0.', focus: '#inv-f-priceMN' };
    }
    if (raw.activation && !/^\d{4}-\d{2}-\d{2}$/.test(raw.activation)) {
      return { message: 'La fecha de activación no es válida.', focus: '#inv-f-activation' };
    }
    if (raw.expiry && !/^\d{4}-\d{2}-\d{2}$/.test(raw.expiry)) {
      return { message: 'La fecha de vencimiento no es válida.', focus: '#inv-f-expiry' };
    }
    const badOwner = raw.owners.findIndex((o) => !o.name && o.area);
    if (badOwner >= 0) {
      const rows = document.querySelectorAll('#inv-owner-edit [data-owner-row]');
      const input = rows[badOwner] && rows[badOwner].querySelector('[data-owner-name]');
      if (input) input.focus();
      return { message: 'Completa el nombre del key user o quita la fila con solo área.' };
    }
    return null;
  }

  function isDetailDirty() {
    if (detailMode !== 'edit' || !detailBaseline) return false;
    const raw = collectEditForm();
    if (!raw) return false;
    const draft = canonicalFormState(raw);
    return Object.keys(diffDetailPatch(detailBaseline, draft)).length > 0;
  }

  function setFormError(message) {
    const box = $('#inv-form-error');
    if (!box) return;
    if (!message) {
      box.textContent = '';
      box.classList.add('hidden');
      return;
    }
    box.textContent = message;
    box.classList.remove('hidden');
    if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest' });
  }

  async function saveDetailForm() {
    if (detailSaving || !openDetailId) return;
    const raw = collectEditForm();
    if (!raw) return;
    const draft = canonicalFormState(raw);
    setFormError('');
    const invalid = validateDetailForm(raw, draft);
    if (invalid) {
      setFormError(invalid.message);
      const target = invalid.focus ? document.querySelector(invalid.focus) : null;
      if (target) target.focus();
      return;
    }
    if (!detailBaseline) detailBaseline = draft;
    const patch = diffDetailPatch(detailBaseline, draft);
    if (!Object.keys(patch).length) {
      showToast('Sin cambios');
      openDetail(openDetailId, { mode: 'view' });
      return;
    }

    const saveBtn = $('#inv-save');
    detailSaving = true;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Guardando…';
    }
    // El snapshot local de Firestore puede llegar antes de que resuelva la
    // transacción; silenciar su aviso desde ahora para no duplicar el toast.
    suppressInventoryToastUntil = Date.now() + 5000;
    try {
      if (!window.LicenseSync || !window.LicenseSync.updateInventoryLicense) {
        throw new Error('La conexión con Firestore no está disponible');
      }
      const result = await window.LicenseSync.updateInventoryLicense(openDetailId, patch);
      if (!result || !result.changedFields || !result.changedFields.length) {
        suppressInventoryToastUntil = 0;
        detailSaving = false;
        showToast('Sin cambios');
        openDetail(openDetailId, { mode: 'view', force: true });
        return;
      }
      const updated = result && result.licencia ? result.licencia : null;
      if (updated) {
        RAW = RAW.map((l) => (String(l.id) === String(updated.id) ? updated : l));
      }
      const linked = result && Number(result.linkedCards) > 0
        ? ` · ${result.linkedCards} tarjeta${result.linkedCards === 1 ? '' : 's'} del flujo actualizada${result.linkedCards === 1 ? '' : 's'}`
        : '';
      detailSaving = false;
      detailMode = 'view';
      detailBaseline = null;
      if (updated) applyData({ meta: META, licencias: RAW }, { silent: true });
      else openDetail(openDetailId, { mode: 'view', force: true });
      showToast(`Licencia actualizada${linked}`);
    } catch (error) {
      suppressInventoryToastUntil = 0;
      console.error('No se pudo actualizar la licencia:', error);
      detailSaving = false;
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = 'Guardar cambios';
      }
      const reason = error && error.message ? error.message : 'Error inesperado';
      setFormError(`No se pudo guardar: ${reason}`);
      showToast('No se pudo guardar en Firestore');
    }
  }

  function requestCloseDetail() {
    if (detailSaving) return;
    if (detailMode === 'edit' && isDetailDirty()) {
      if (!window.confirm('Hay cambios sin guardar. ¿Descartar los cambios?')) return;
    }
    closeDetail();
  }

  function requestCancelEdit() {
    if (!openDetailId || detailSaving) return;
    if (isDetailDirty() && !window.confirm('Hay cambios sin guardar. ¿Descartar los cambios?')) return;
    openDetail(openDetailId, { mode: 'view' });
  }

  function bindDetailView(it) {
    const dialog = $('#inv-dialog');
    dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', requestCloseDetail));
    const copyBtn = dialog.querySelector('#inv-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const ok = await copyText(fichaText(it));
        showToast(ok ? 'Ficha copiada' : 'No se pudo copiar la ficha');
      });
    }
    const editBtn = dialog.querySelector('#inv-edit');
    if (editBtn) editBtn.addEventListener('click', () => openDetail(it.id, { mode: 'edit' }));
  }

  function bindDetailEdit() {
    const dialog = $('#inv-dialog');
    const form = dialog.querySelector('#inv-edit-form');
    if (!form) return;
    dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', requestCloseDetail));
    const cancel = dialog.querySelector('[data-cancel-edit]');
    if (cancel) cancel.addEventListener('click', requestCancelEdit);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      saveDetailForm();
    });
    const addBtn = dialog.querySelector('#inv-owner-add');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const list = dialog.querySelector('#inv-owner-edit');
        const empty = dialog.querySelector('#inv-owner-empty');
        if (!list) return;
        list.insertAdjacentHTML('beforeend', ownerEditRowHtml(null));
        if (empty) empty.classList.add('hidden');
        const rows = list.querySelectorAll('[data-owner-row]');
        const last = rows[rows.length - 1];
        const input = last && last.querySelector('[data-owner-name]');
        if (input) input.focus();
      });
    }
    const list = dialog.querySelector('#inv-owner-edit');
    if (list) {
      list.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-owner-del]');
        if (!btn) return;
        const row = btn.closest('[data-owner-row]');
        if (row) row.remove();
        const empty = dialog.querySelector('#inv-owner-empty');
        if (empty) empty.classList.toggle('hidden', list.querySelectorAll('[data-owner-row]').length > 0);
      });
    }
  }

  function openDetail(id, opts) {
    opts = opts || {};
    const it = ITEMS.find((x) => String(x.id) === String(id));
    if (!it) return;
    const idStr = String(it.id);
    const sameId = openDetailId === idStr;
    const modeRequested = opts.mode === 'edit' || opts.mode === 'view';
    if (modeRequested) detailMode = opts.mode;
    else if (!sameId) detailMode = 'view';
    // Mientras se edita, no pisar el formulario con actualizaciones en vivo.
    if (sameId && detailMode === 'edit' && !opts.force && !modeRequested) return;

    openDetailId = idStr;
    detailSaving = false;
    const dialog = $('#inv-dialog');
    if (detailMode === 'edit') {
      const state = formStateFromItem(it);
      detailBaseline = canonicalFormState(state);
      dialog.innerHTML = renderEditDetailHtml(it, state);
      bindDetailEdit();
    } else {
      detailBaseline = null;
      dialog.innerHTML = renderViewDetailHtml(it);
      bindDetailView(it);
    }
    $('#inv-scrim').classList.remove('hidden');
    const focusTarget = detailMode === 'edit'
      ? dialog.querySelector('#inv-f-name')
      : dialog.querySelector('.x');
    if (focusTarget) setTimeout(() => focusTarget.focus(), 30);
  }

  function closeDetail() {
    const scrim = $('#inv-scrim');
    const dialog = $('#inv-dialog');
    openDetailId = null;
    detailMode = 'view';
    detailBaseline = null;
    detailSaving = false;
    if (!scrim || scrim.classList.contains('hidden')) return;
    scrim.classList.add('hidden');
    if (dialog) dialog.innerHTML = '';
  }

  /* ------------------------------------------------------------------ */
  /* Eventos                                                             */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    // Búsqueda
    $('#inv-q').addEventListener('input', (e) => {
      state.query = e.target.value;
      state.page = 1;
      renderTableOnly();
    });

    // Selects de filtro
    $('#inv-status').addEventListener('change', (e) => {
      state.status = e.target.value; state.page = 1;
      renderSummary(); renderTableOnly();
    });
    $('#inv-req').addEventListener('change', (e) => {
      state.req = e.target.value; state.page = 1;
      renderSummary(); renderTableOnly();
    });
    $('#inv-crit').addEventListener('change', (e) => {
      state.crit = e.target.value; state.page = 1;
      renderSummary(); renderTableOnly();
    });
    $('#inv-area').addEventListener('change', (e) => {
      state.area = e.target.value; state.page = 1;
      renderSummary(); renderTableOnly();
    });
    $('#inv-type').addEventListener('change', (e) => {
      state.type = e.target.value; state.page = 1;
      renderSummary(); renderTableOnly();
    });
    $('#inv-date-from').addEventListener('change', (e) => {
      state.dateFrom = e.target.value; state.page = 1;
      renderTableOnly();
    });
    $('#inv-date-to').addEventListener('change', (e) => {
      state.dateTo = e.target.value; state.page = 1;
      renderTableOnly();
    });

    // Limpiar filtros
    $('#inv-clear').addEventListener('click', () => resetAll(false));
    $('#inv-empty-clear').addEventListener('click', () => resetAll(false));

    // KPIs (delegado)
    $('#inv-kpis').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-kpi]');
      if (!btn) return;
      const key = btn.dataset.kpi;
      if (key === 'total') resetAll(true);
      else if (key === 'activas') setOnly({ status: 'Activa' }, true);
      else if (SEM[key]) setOnly({ sem: key }, true);
    });

    // Pills rápidos por semáforo
    $('#inv-quick').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quick]');
      if (!btn) return;
      state.sem = btn.dataset.quick || '';
      state.page = 1;
      renderSummary();
      renderTableOnly();
    });

    // Donut y leyenda
    $('#inv-donut').addEventListener('click', (e) => {
      const el = e.target.closest('[data-sem]');
      if (!el || !SEM[el.dataset.sem]) return;
      setOnly({ sem: el.dataset.sem }, true);
    });

    // Barras de requerimiento
    $('#inv-req-bars').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-reqbar]');
      if (!btn) return;
      setOnly({ req: btn.dataset.reqbar }, true);
    });

    // Barras de áreas
    $('#inv-area-bars').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-areabar]');
      if (!btn) return;
      setOnly({ area: btn.dataset.areabar }, true);
    });

    // Ordenar columnas
    $('#inv-table thead').addEventListener('click', (e) => {
      const btn = e.target.closest('.inv-sort');
      if (!btn) return;
      const key = btn.dataset.sort;
      if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = key; state.sortDir = DEFAULT_DIR[key] || 'asc'; }
      state.page = 1;
      renderTableOnly();
    });

    // Abrir ficha desde la tabla
    const tbody = $('#inv-rows');
    tbody.addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-id]');
      if (tr) openDetail(tr.dataset.id);
    });
    tbody.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const tr = e.target.closest('tr[data-id]');
      if (!tr) return;
      e.preventDefault();
      openDetail(tr.dataset.id);
    });

    // Paginación
    $('#inv-pagesize').addEventListener('change', (e) => {
      state.pageSize = e.target.value === 'all' ? 'all' : Number(e.target.value);
      state.page = 1;
      renderTableOnly();
    });
    $('#inv-prev').addEventListener('click', () => {
      if (state.page > 1) { state.page -= 1; renderTableOnly(); }
    });
    $('#inv-next').addEventListener('click', () => {
      state.page += 1;
      renderTableOnly();
    });

    // Exportar
    $('#inv-export').addEventListener('click', exportCSV);

    // Cerrar ficha
    $('#inv-scrim').addEventListener('click', (e) => {
      if (e.target === $('#inv-scrim')) requestCloseDetail();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const scrim = $('#inv-scrim');
      if (!scrim || scrim.classList.contains('hidden')) return;
      if (detailMode === 'edit') requestCancelEdit();
      else closeDetail();
    });
  }

  /* ------------------------------------------------------------------ */
  /* Carga desde Firestore (boards/inventario)                           */
  /* ------------------------------------------------------------------ */
  function setSyncStatus(stateName, text) {
    const box = $('#inv-sync-state');
    const label = $('#inv-sync-text');
    if (label) label.textContent = text || '';
    if (box) {
      box.dataset.state = stateName || '';
      box.classList.toggle('is-error', stateName === 'error');
      box.classList.toggle('is-live', stateName === 'live');
    }
  }

  function showState(title, sub, opts) {
    const box = $('#inv-state');
    if (!box) return;
    box.classList.remove('hidden');
    const titleEl = $('#inv-state-title');
    const subEl = $('#inv-state-sub');
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = sub;
    const retry = $('#inv-retry');
    if (retry) retry.classList.toggle('hidden', !(opts && opts.retry));
    const spinner = box.querySelector('.spinner');
    if (spinner) spinner.classList.toggle('hidden', Boolean(opts && opts.error));
  }

  function showContent() {
    ['#inv-kpis', '#inv-charts', '#inv-listing'].forEach((sel) => {
      const el = $(sel);
      if (el) el.classList.remove('hidden');
    });
    const box = $('#inv-state');
    if (box) box.classList.add('hidden');
  }

  function saveCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        meta: data.meta || {},
        licencias: data.licencias || []
      }));
    } catch (_) { /* almacenamiento no disponible */ }
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.licencias)) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function applyData(data, opts) {
    opts = opts || {};
    if (!data || !Array.isArray(data.licencias)) return;
    META = data.meta || {};
    RAW = data.licencias;
    TOTAL_REGISTROS = Number(META.registros) || RAW.reduce((s, l) => s + (Number(l.records) || 1), 0);
    ITEMS = buildItems(RAW);
    hasData = true;
    renderHero();
    populateSelects();
    showContent();
    renderSummary();
    renderTableOnly();
    const scrim = $('#inv-scrim');
    if (openDetailId != null && scrim && !scrim.classList.contains('hidden')) {
      if (detailMode === 'edit') {
        // Si la licencia desapareció del inventario, cerrar la ficha.
        if (!ITEMS.some((x) => String(x.id) === openDetailId)) closeDetail();
      } else {
        openDetail(openDetailId);
      }
    }
    if (initialRendered && !opts.silent) showToast('Inventario actualizado desde Firestore');
    initialRendered = true;
    if (opts.cache !== false) saveCache(data);
  }

  function refreshFlowUI() {
    if (!hasData) return;
    renderTableOnly();
    const scrim = $('#inv-scrim');
    if (openDetailId != null && scrim && !scrim.classList.contains('hidden') && detailMode !== 'edit') {
      openDetail(openDetailId);
    }
  }

  function startBoardWatch() {
    if (!window.LicenseSync || !window.LicenseSync.watchBoard) return;
    BOARD_FLOWS.forEach((flow) => {
      BOARD_STATUS[flow] = 'loading';
      window.LicenseSync.watchBoard(flow, {
        onData(cards) {
          BOARD_CARDS[flow] = Array.isArray(cards) ? cards : [];
          BOARD_STATUS[flow] = 'ready';
          rebuildFlowMap();
          refreshFlowUI();
        },
        onError() {
          BOARD_CARDS[flow] = [];
          BOARD_STATUS[flow] = 'error';
          rebuildFlowMap();
          refreshFlowUI();
        }
      });
    });
  }

  function startConnection() {
    if (!window.LicenseSync || !window.LicenseSync.configured) {
      setSyncStatus('local', 'Firestore no configurado · datos locales');
      BOARD_FLOWS.forEach((flow) => { BOARD_STATUS[flow] = 'error'; });
      if (!hasData) {
        showState('Firestore no configurado', 'Revisa sync-config.js para conectar el inventario compartido.', { error: true, retry: false });
      }
      return;
    }
    if (!hasData) showState('Cargando inventario…', 'Conectando con Firestore (boards/inventario)', { retry: false });
    setSyncStatus('connecting', 'Conectando con Firestore…');
    startBoardWatch();
    window.LicenseSync.startInventory({
      onData(data) {
        const first = !remoteLoaded;
        remoteLoaded = true;
        const silent = first || Date.now() < suppressInventoryToastUntil;
        if (silent) suppressInventoryToastUntil = 0;
        applyData(data, { silent });
        setSyncStatus('live', 'Firestore · En línea');
      },
      onStatus(state, text) {
        if (state === 'live') setSyncStatus('live', 'Firestore · En línea');
        else if (state === 'connecting') setSyncStatus('connecting', 'Conectando con Firestore…');
        else if (state === 'error') setSyncStatus('error', hasData ? 'Sin conexión · datos locales' : 'Sin conexión a Firestore');
        else setSyncStatus(state, text || '');
      },
      onMissing() {
        if (hasData) return;
        showState('No hay inventario en Firestore', 'No existe el documento boards/inventario. La carga inicial está pendiente.', { error: true, retry: true });
      },
      onError() {
        if (!hasData) {
          showState('No se pudo conectar con Firestore', 'Revisa tu conexión a internet y vuelve a intentarlo.', { error: true, retry: true });
        }
      }
    });
  }

  function initInventory() {
    bindEvents();
    const retry = $('#inv-retry');
    if (retry) retry.addEventListener('click', startConnection);

    const cached = readCache();
    if (cached) {
      applyData(cached, { silent: true, cache: false });
      setSyncStatus('connecting', 'Conectando con Firestore…');
    } else {
      showState('Cargando inventario…', 'Conectando con Firestore (boards/inventario)', { retry: false });
    }
    startConnection();
  }

  initInventory();
})();
