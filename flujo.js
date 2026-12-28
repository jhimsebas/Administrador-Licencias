'use strict';

/* ------------------------------------------------------------------ */
/* Etapas del flujo                                                    */
/* ------------------------------------------------------------------ */
const SOFTWARE_STAGES = [
  { id: 'inicio',                n: 'Inicio',                   d: 'Pendiente de iniciar gestión',     c: '#7d93a3' },
  { id: 'aviso',                 n: 'Correo de aviso',          d: 'Aviso enviado',                    c: '#4a7fa3' },
  { id: 'documento',             n: 'Documento firmado',        d: 'Formato firmado recibido',         c: '#4f8d86' },
  { id: 'generar_solped',        n: 'Generar Solped',           d: 'Solicitud de SOLPED generada',     c: '#8a78b2' },
  { id: 'solped',                n: 'SOLPED aprobada',          d: 'Aprobada en SAP',                  c: '#8176ad' },
  { id: 'cotizacion',            n: 'Cotización',               d: 'Recibida / en evaluación',         c: '#ae853c' },
  { id: 'oc',                    n: 'OC / OS',                  d: 'Orden de compra / servicio',       c: '#3c7c9c' },
  { id: 'conformidad',           n: 'Generar conformidad',      d: 'Conformidad elaborada',            c: '#ab6057' },
  { id: 'certificado',           n: 'Certificado de licencia',  d: 'Licencia / certificado recibido',  c: '#5f8a68' },
  { id: 'instalacion',           n: 'Confirmación de instalación', d: 'Instalación confirmada con el área', c: '#4f8a6e' },
  { id: 'conformidad_firmada',   n: 'Conformidad firmada',      d: 'Firma del supervisor TICA',        c: '#8d5148' },
  { id: 'hes',                   n: 'HES',                      d: 'Generada en SAP',                  c: '#6c8b57' },
  { id: 'factura',               n: 'Factura',                  d: 'Registrada / pagada',              c: '#2c6f5c' }
];

const SSL_STAGES = [
  { id: 'inicio',             n: 'Inicio',                               d: 'Pendiente de iniciar gestión',        c: '#7d93a3' },
  { id: 'aviso',              n: 'Correo de aviso',                      d: 'Aviso de vencimiento enviado',        c: '#4a7fa3' },
  { id: 'confirmacion',       n: 'Confirmación de renovación',           d: 'Renovación confirmada',               c: '#4f8d86' },
  { id: 'csr_deysi',          n: 'Pedir CSR a Deysi',                    d: 'CSR solicitado a Deysi',              c: '#ae853c' },
  { id: 'csr_jorge',          n: 'Mandar CSR a Jorge Escalante - VLATAM', d: 'CSR enviado a VLATAM',                c: '#8176ad' },
  { id: 'renovacion_jorge',   n: 'Renovación de certificado por Jorge',  d: 'Certificado en renovación con Jorge', c: '#3c7c9c' },
  { id: 'emision',            n: 'Emisión de certificado',               d: 'Certificado emitido',                 c: '#5f8a68' },
  { id: 'instalacion',        n: 'Instalación en servidor',              d: 'Certificado instalado',               c: '#2c6f5c' }
];

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const ACTIVE_KEY = 'chinalco-flujo-activo';
const SEED_PERIOD = { year: 2026, month: 12 };
const INVENTORY_FLOW_IMPORT_VERSION = 1;
const INVENTORY_FLOW_IMPORTS = {
  software: [
    {
      inventoryId: 343,
      name: 'ORACLE PRIMAVERA CLOUD',
      vendor: 'Cima Gestion de Proyectos Limitada',
      manufacturer: 'Sin Definir',
      owner: 'RAMIREZ RAMIREZ, RICARDO',
      area: 'Gerencia de Control de Proyectos',
      expiry: '2027-02-09',
      activation: '2026-02-10',
      priority: 'Alta',
      status: 'Activa',
      quantity: 15,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: '',
      priceMN: 0,
      priceME: 28800,
      note: 'Estado / Req. en inventario: Activa · HEES / HEE generada · Tipo de adquisición: Adquisición.',
      description: 'País del fabricante: PERU · País del proveedor: PERU.'
    },
    {
      inventoryId: 346,
      name: 'DeepL translator',
      vendor: 'Sin Definir',
      manufacturer: 'Sin Definir',
      owner: 'REN REN, QINGWEN',
      area: 'Gerencia de Oficina Lima',
      expiry: '2027-02-12',
      activation: '2026-02-13',
      priority: 'Baja',
      status: 'Activa',
      quantity: 4,
      licenseType: 'Suscripción',
      assignmentType: 'Por volumen/ Enterprise License',
      invCode: '',
      priceMN: 0,
      priceME: 689.88,
      note: 'Estado / Req. en inventario: Activa · Sin Definir · Tipo de adquisición: Renovacion sin incremento.',
      description: 'País del fabricante: PERU · País del proveedor: PERU.'
    },
    {
      inventoryId: 60,
      name: 'Datto SaaS Protection - DRUVA',
      vendor: 'CANVIA',
      manufacturer: 'DRUVA',
      owner: 'MARTINEZ MARTINEZ, WILLIAM EDGARDO',
      area: 'Gerencia de TICA',
      expiry: '2027-02-28',
      activation: '2026-03-01',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0059',
      priceMN: 0,
      priceME: 28000,
      note: 'Estado / Req. en inventario: En revisión · Con Ord Compra / Servicio · Tipo de adquisición: Renovacion sin incremento.',
      description: 'País del fabricante: PERU · País del proveedor: PERU.'
    },
    {
      inventoryId: 135,
      name: 'MINITAB',
      vendor: 'MINITAB',
      manufacturer: 'MINITAB',
      owner: 'MUÑOZ MUÑOZ, ALFONSO ARMANDO',
      area: 'Dirección de Producción',
      expiry: '2027-02-28',
      activation: '2026-02-28',
      priority: 'Alta',
      status: 'Activa',
      quantity: 56,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0112',
      priceMN: 0,
      priceME: 41563.20,
      note: 'Estado / Req. en inventario: Activa · HEES / HEE generada · Tipo de adquisición: Renovación con incremento.',
      description: 'País del fabricante: PERU · País del proveedor: ESTADOS UNIDOS.'
    },
    {
      inventoryId: 268,
      name: 'TIMining Aris',
      vendor: 'TEGNOLOGÍA E INNOVACIÓN EN MINERÍA',
      manufacturer: 'TIMining',
      owner: 'POMA POMA, MARIO ALEJANDRO',
      area: 'Gerencia de Mina',
      expiry: '2027-03-23',
      activation: '2026-03-24',
      priority: 'Alta',
      status: 'Activa',
      quantity: 10,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0063',
      priceMN: 0,
      priceME: 83378,
      note: 'Estado / Req. en inventario: Activa · Con Ord Compra / Servicio · Tipo de adquisición: Renovacion sin incremento.',
      description: 'País del fabricante: PERU · País del proveedor: CHILE.'
    },
    {
      inventoryId: 41,
      name: 'ADOBE CREATIVE CLOUD',
      vendor: 'PROFILE CONSULTING GROUP S.A.C',
      manufacturer: 'ADOBE',
      owner: 'CAVERO EGUSQUIZA CAVERO EGUSQUIZA, DIANA ARTEMISA',
      area: 'Gerencia de Comunicaciones e Imagen Institucional',
      expiry: '2027-03-26',
      activation: '2026-07-22',
      priority: 'Media',
      status: 'Activa',
      quantity: 7,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0065',
      priceMN: 0,
      priceME: 8400,
      note: 'Estado / Req. en inventario: Activa · HEES / HEE generada · Tipo de adquisición: Renovación con incremento.',
      description: 'País del fabricante: PERU · País del proveedor: PERU.'
    },
    {
      inventoryId: 7,
      name: 'Adobe PDF - ACROBAT PRO',
      vendor: 'PROFILE CONSULTING GROUP S.A.C',
      manufacturer: 'ADOBE',
      owner: 'CAVERO EGUSQUIZA CAVERO EGUSQUIZA, DIANA ARTEMISA',
      area: 'Gerencia de Comunicaciones e Imagen Institucional',
      expiry: '2027-03-26',
      activation: '2026-07-24',
      priority: 'Alta',
      status: 'Activa',
      quantity: 3,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: '',
      priceMN: 0,
      priceME: 275,
      note: 'Estado / Req. en inventario: Activa · HEES / HEE generada · Tipo de adquisición: Renovación con incremento.',
      description: 'País del fabricante: PERU · País del proveedor: PERU.'
    }
  ],
  ssl: [
    {
      inventoryId: 359,
      name: 'Certificado SSL - odjit.chinalco.com.pe',
      vendor: 'Sin Definir',
      manufacturer: 'Sin Definir',
      owner: 'MARTINEZ MARTINEZ, WILLIAM EDGARDO',
      area: 'Gerencia de TICA',
      expiry: '2027-01-31',
      activation: '2026-07-16',
      priority: 'Alta',
      status: 'Activa',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: '',
      priceMN: 0,
      priceME: 0,
      note: 'Estado / Req. en inventario: Activa · Sin Definir · Tipo de adquisición: SSL.',
      description: 'País del fabricante: PERU · País del proveedor: PERU.'
    }
  ]
};

const FLOWS = {
  software: {
    id: 'software',
    label: 'Licencias software',
    singular: 'licencia',
    plural: 'licencias',
    key: 'chinalco-flujo-licencias-v5',
    idPrefix: 'LIC',
    stages: SOFTWARE_STAGES,
    seed: seedSoftware
  },
  ssl: {
    id: 'ssl',
    label: 'Certificados SSL',
    singular: 'certificado',
    plural: 'certificados',
    key: 'chinalco-flujo-ssl-v2',
    idPrefix: 'CERT',
    stages: SSL_STAGES,
    seed: seedSsl
  }
};

function mergeInventoryFlowCards(cards, flow, now = new Date().toISOString()) {
  const imports = INVENTORY_FLOW_IMPORTS[flow] || [];
  const prefix = FLOWS[flow].idPrefix;
  const normalize = (value) => String(value == null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  let next = cards
    .map((card) => Number(String(card.id).replace(/\D/g, '')))
    .filter(Number.isFinite)
    .reduce((max, value) => Math.max(max, value), 0) + 1;
  let changed = false;

  imports.forEach((source) => {
    const sourceName = normalize(source.name);
    const sourceCode = normalize(source.invCode);
    const existing = cards.find((card) =>
      (card.inventoryId != null && String(card.inventoryId) === String(source.inventoryId))
      || (sourceCode && normalize(card.invCode) === sourceCode)
      || normalize(card.name) === sourceName
    );
    if (existing) {
      if (existing.inventoryId == null) {
        existing.inventoryId = source.inventoryId;
        changed = true;
      }
      return;
    }

    const period = source.expiry.slice(0, 7);
    cards.push({
      ...source,
      id: `${prefix}-${String(next++).padStart(3, '0')}`,
      stage: 'inicio',
      period,
      updated: now,
      history: [{ stage: 'inicio', at: now, text: 'Agregada al flujo desde el inventario.' }]
    });
    changed = true;
  });
  return changed;
}

function ensureInventoryFlowCards(state, flow) {
  if (Number(state.inventoryImportVersion) >= INVENTORY_FLOW_IMPORT_VERSION) return false;
  mergeInventoryFlowCards(state.cards, flow);
  state.inventoryImportVersion = INVENTORY_FLOW_IMPORT_VERSION;
  return true;
}

function storedFlow() {
  try {
    return localStorage.getItem(ACTIVE_KEY) === 'ssl' ? 'ssl' : 'software';
  } catch {
    return 'software';
  }
}

let activeFlow = storedFlow();
let STAGES = FLOWS[activeFlow].stages;
let dragId = null;
let dragMoved = false;
let toastTimer = null;

/* ------------------------------------------------------------------ */
/* Estado                                                              */
/* ------------------------------------------------------------------ */
function currentPeriod() {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}
function periodKey(p) {
  return `${p.year}-${String(p.month).padStart(2, '0')}`;
}

function seedSoftware() {
  const now = new Date().toISOString();
  const base = {
    stage: 'aviso',
    period: '2026-11',
    updated: now,
    note: '',
    history: [{ stage: 'aviso', at: now, text: 'Licencia registrada en esta etapa.' }]
  };
  const dec = {
    stage: 'aviso',
    period: '2026-12',
    updated: now,
    note: '',
    quantity: 1,
    priceMN: 0,
    priceME: 0,
    priority: 'Media',
    status: 'Activa',
    licenseType: '',
    assignmentType: '',
    invCode: '',
    manufacturer: '',
    version: '',
    leadTime: '',
    acquisition: '',
    activation: '',
    usage: '',
    description: '',
    history: [{ stage: 'aviso', at: now, text: 'Licencia registrada en esta etapa.' }]
  };

  const cards = [
    {
      ...base,
      id: 'LIC-001',
      name: 'GEOMOS',
      vendor: 'QSI Perú S.A.',
      manufacturer: 'Leica',
      owner: 'POMA VARGAS MARIO',
      area: 'Gerencia de Mina',
      expiry: '2026-11-07',
      acquisition: '2025-09-15',
      activation: '2025-10-01',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 1,
      licenseType: 'Perpetua con Plan de Mttos',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0053',
      priceMN: 0,
      priceME: 18180,
      leadTime: '1 Mes',
      usage: 'Con la automatización de las estaciones Totales (robóticas) se cubren mayor área de monitoreo de prismas, obteniéndose mayores lecturas en un día con la finalidad de identificar tendencias y prevenir eventos geotécnicos que puedan generar daños a las personas y/o equipos; el software aparte de automatizar los equipos genera una base de datos para la interpretación ante posibles deslizamientos en la zona donde se instalaron los prismas.',
      description: 'El software Leica GeoMoS se encuentra instalado en la PC ubicada dentro de la caseta robótica del Truck Shop, y cumple la función de controlador central del sistema de monitoreo automatizado de prismas reflectivos. Este sistema está integrado a una estación total robotizada, la cual ejecuta mediciones sin intervención manual.\n\nUbicación: WorkStation\nIT/OT: OTS\nBase de datos:\nTipo: Aplicación'
    },
    {
      ...base,
      id: 'LIC-002',
      name: 'CITRIX LICENSE',
      vendor: 'DWS LATAM S.A.C.',
      manufacturer: 'CITRIX',
      owner: 'MARTINEZ VALDIVIA WILLIAM',
      area: 'Gerencia de TICA',
      expiry: '2026-11-20',
      acquisition: '2025-11-21',
      activation: '2025-11-21',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 326,
      licenseType: 'Suscripción',
      assignmentType: 'Device',
      invCode: 'SOF-0061',
      priceMN: 0,
      priceME: 71207.08,
      leadTime: '3 Meses',
      usage: 'Se utiliza principalmente para que los colaboradores trabajen con aplicaciones corporativas (como Power BI, SAP, SQL Server) dentro de un entorno controlado, garantizando seguridad, rendimiento y administración centralizada.',
      description: 'Citrix es una plataforma que permite acceder de forma remota y segura a aplicaciones, escritorios virtuales y archivos de una organización desde cualquier dispositivo y lugar. Centraliza los programas en servidores, evitando que cada usuario los instale localmente.\n\nUbicación: Data Center Planta\nIT/OT: IT-Ofimática'
    },
    {
      ...base,
      id: 'LIC-003',
      name: 'McAfee - Trellix',
      vendor: 'BAFING',
      manufacturer: 'McAfee',
      owner: 'ROMERO PAYANO GIANCARLO',
      area: 'Gerencia de TICA',
      expiry: '2027-11-30',
      acquisition: '2025-10-20',
      activation: '2026-12-01',
      priority: 'Media',
      status: 'Activa',
      quantity: 85,
      licenseType: 'Suscripción',
      assignmentType: 'Device',
      invCode: 'SOF-0054',
      priceMN: 0,
      priceME: 4913.3,
      leadTime: '2 Meses',
      usage: 'Se utiliza para proteger servidores industriales frente a ataques o infecciones digitales, garantizando la seguridad de la red y de la información.',
      description: 'McAfee Complete EndPoint Protection Busi\nSoftware de seguridad informática que protege los dispositivos contra virus, malware, ransomware y accesos no autorizados. Ofrece funciones de análisis en tiempo real, control de amenazas, firewall y protección web para mantener la integridad y confidencialidad de los datos corporativos.\n\nUbicación: Data Center Planta\nIT/OT: IT'
    },
    {
      ...base,
      id: 'LIC-004',
      name: 'CAT ET',
      vendor: 'Ferreyros',
      manufacturer: 'Ferreyros',
      owner: 'MENDOZA AUCARURI DANTE',
      area: 'Gerencia de Electricidad',
      expiry: '2026-12-19',
      acquisition: '2025-08-15',
      activation: '2025-08-26',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 5,
      licenseType: 'Suscripción',
      assignmentType: 'Device',
      invCode: '',
      priceMN: 0,
      priceME: 7000,
      leadTime: '1 Mes',
      usage: 'Permite leer parámetros de rendimiento del motor, diagnosticar fallas del motor y configurar la configuración del motor. Cat ET se puede utilizar para realizar tareas de mantenimiento y servicio, como restablecer los parámetros del motor, los inyectores de programación y los sensores de calibración.',
      description: 'Es como un scanner para equipos Caterpillar, con este software podemos verificar parámetros eléctricos y mecánicos, y realizar calibraciones, cambiar ajustes en equipo Caterpillar.'
    },
    {
      ...dec,
      id: 'LIC-005',
      name: 'FRAKTAL - Sistema Gestión Ambiental',
      vendor: 'Sin definir',
      manufacturer: 'Sin definir',
      owner: 'ACUÑA OLARTE HEBERT',
      area: 'Servicios Ambientales',
      expiry: '2026-12-15',
      acquisition: '2025-12-03',
      activation: '2025-12-16',
      priority: 'Media',
      status: 'Activa',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Por volumen / Enterprise License',
      priceMN: 0,
      priceME: 12160,
      leadTime: '1 Mes',
      stage: 'documento',
      usage: 'Se utiliza para administrar la información ambiental de manera centralizada, facilitar la entrega oportuna de reportes a MINEM, OEFA y ANA, y apoyar la toma de decisiones inmediatas frente a alertas o desviaciones de parámetros.',
      description: 'FRAKTAL es un software de gestión ambiental que consolida, organiza y resguarda datos de monitoreo de aire, agua y suelo. Permite generar reportes automáticos, indicadores estadísticos y alertas en tiempo real, asegurando el cumplimiento de compromisos ambientales y regulatorios de manera confiable y segura.'
    },
    {
      ...dec,
      id: 'LIC-006',
      name: 'MicroSCADA SYS600',
      vendor: 'Hitachi Energy',
      manufacturer: 'Hitachi Energy',
      owner: 'CANDACHO GERI DAVID',
      area: 'Gerencia de Gestión de Activos',
      expiry: '2026-10-15',
      acquisition: '2025-10-15',
      activation: '2025-10-15',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 1,
      licenseType: 'Perpetua',
      assignmentType: 'Device',
      invCode: 'SOF-0094',
      priceMN: 0,
      priceME: 12559,
      leadTime: '3 Meses',
      stage: 'aviso',
      note: 'Key users: CANDACHO GERI DAVID (Gerencia de Gestión de Activos) y ZURITA SURICHAQUI NILTON (Gerencia de Electricidad).',
      usage: 'Extensión de licencia ICCP Server embebido + 500 I/Os para envío de señales al COES directo desde el servidor SCADA. Se incluye aplicación hacia la última versión de MicroSCADA X v10.5. Servicios de migración y pruebas funcionales del sistema migrado a la última versión MicroSCADA X v10.5.',
      description: 'Sistema de supervisión, control y adquisición de datos del Sistema Eléctrico. Es perpetua, solo se renueva el soporte 24/7.'
    },
    {
      ...dec,
      id: 'LIC-007',
      name: 'CYOLO',
      vendor: 'VILSOL LATAM EIRL',
      manufacturer: 'CYOLO',
      owner: 'PORTOCARRERO PELAEZ JORGE',
      area: 'Gerencia de TICA',
      expiry: '2026-12-21',
      acquisition: '2025-12-18',
      activation: '2025-12-22',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 100,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      priceMN: 0,
      priceME: 110000,
      leadTime: '3 Meses',
      stage: 'aviso',
      usage: 'Proporciona acceso remoto seguro a sistemas internos.\n\n100 Cyolo Pro User: habilita 100 usuarios con software y soporte.\nCyolo Pro Site: incluye gateways privados e IDACs (Identity Access Control).\nPeriodo: 1 año (21/12/2025 – 20/12/2026).',
      description: 'Cyolo es una plataforma de Zero Trust Network Access (ZTNA) que permite a los usuarios conectarse de forma segura a aplicaciones y recursos internos sin usar VPN.'
    },
    {
      ...dec,
      id: 'LIC-008',
      name: 'Adobe Sign',
      vendor: 'PROFILE CONSULTING GROUP S.A.C',
      manufacturer: 'ADOBE',
      owner: 'MARROQUIN CIEZA CARLOS',
      area: 'Gerencia de Logística y Comercial',
      expiry: '2026-12-22',
      acquisition: '2025-12-22',
      activation: '2025-12-22',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 450,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      priceMN: 0,
      priceME: 1170,
      leadTime: '2 Meses',
      stage: 'aviso',
      usage: 'Se utiliza para enviar, firmar, rastrear y archivar documentos de forma legal y segura desde cualquier dispositivo, eliminando la necesidad de firmas físicas.',
      description: 'Servicio de Adobe para la gestión de firmas electrónicas y flujos de aprobación digitales, basado en la nube.'
    },
    {
      ...dec,
      id: 'LIC-009',
      name: 'ACONEX',
      vendor: 'SISTEMAS ORACLE PERU',
      manufacturer: 'ORACLE',
      owner: 'ROSALES REYES ANA',
      area: 'Gerencia de Estrategia y Desarrollo de Proyectos',
      expiry: '2026-12-31',
      acquisition: '2025-10-10',
      activation: '2026-01-01',
      priority: 'Alta',
      status: 'Activa',
      quantity: 200,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0052',
      priceMN: 0,
      priceME: 83498,
      leadTime: '2 Meses',
      stage: 'aviso',
      usage: 'Se utiliza para centralizar la gestión de planos, contratos, RFIs, aprobaciones y comunicaciones entre todos los actores de un proyecto (contratistas, consultores, clientes), asegurando trazabilidad, control documental y eficiencia en la ejecución de obras.',
      description: 'Aconex es una solución en la nube que permite gestionar de forma centralizada las licencias y facilita la colaboración entre todos los participantes de un proyecto. Esta plataforma integra funcionalidades clave como la gestión documental, el control de comunicaciones y procesos, así como herramientas para asegurar la calidad y la seguridad del proyecto. Además, ofrece control de costos y contratos, y permite la coordinación eficiente de modelos BIM y visualización en 3D, todo desde un entorno digital accesible y seguro.'
    },
    {
      ...dec,
      id: 'LIC-010',
      name: 'ANALEX - pqL Auxilium Software',
      vendor: 'Marco Peruana S.A.',
      manufacturer: 'Sin definir',
      owner: 'ATUNCAR APESTEGUI WILLIAM',
      area: 'Gerencia de Gestión de Activos',
      expiry: '2026-12-31',
      acquisition: '2025-10-01',
      activation: '2025-10-01',
      priority: 'Media',
      status: 'En revisión',
      quantity: 1,
      licenseType: 'Perpetua',
      assignmentType: 'Device',
      version: 'V 1.2',
      priceMN: 0,
      priceME: 1790.4,
      leadTime: '1 Mes',
      stage: 'aviso',
      usage: 'Procesamiento y análisis de datos provenientes del equipo PQ.\nIntegración automática con el sistema LIMS para registro y trazabilidad de resultados.\nSoporte para la gestión de muestras y generación de reportes técnicos.',
      description: 'El software ANALEX está diseñado para el análisis de aceite en equipos de minería, específicamente para operar con el equipo PQ recientemente adquirido. Su función principal es permitir la conexión del equipo PQ con el sistema LIMS que se está implementando en conjunto con SGS, garantizando la integración de los resultados de análisis en la plataforma de gestión de laboratorio.'
    },
    {
      ...dec,
      id: 'LIC-011',
      name: 'GEOVIA WHITTLE',
      vendor: 'DASSAULT SYSTÈMES',
      manufacturer: 'DASSAULT SYSTÈMES / GEOVIA',
      owner: 'PALACIOS RODRIGUEZ RUDDY',
      area: 'Gerencia de Mina',
      expiry: '2026-12-31',
      acquisition: '2026-01-05',
      activation: '2026-01-02',
      priority: 'Alta',
      status: 'Activa',
      quantity: 2,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0080',
      priceMN: 0,
      priceME: 26348.42,
      leadTime: '1 Mes',
      stage: 'documento',
      usage: 'Planeamiento largo y mediano plazo - Optimización de planes de minado.',
      description: 'Evaluar la viabilidad financiera y la estrategia de mina óptima para un depósito, planificaciones de mina que maximicen la rentabilidad teniendo en cuenta las restricciones de una mina real.'
    },
    {
      ...dec,
      id: 'LIC-012',
      name: 'Manage Engine',
      vendor: 'CRITERIA TECHNOLOGIES PERU S.A.C',
      manufacturer: 'Sin definir',
      owner: 'PORTOCARRERO PELAEZ JORGE',
      area: 'Gerencia de TICA',
      expiry: '2026-12-31',
      acquisition: '2025-12-21',
      activation: '2026-01-01',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 0,
      licenseType: 'Suscripción',
      assignmentType: 'Por volumen / Enterprise License',
      priceMN: 0,
      priceME: 26000,
      leadTime: '2 Meses',
      stage: 'aviso',
      usage: '',
      description: 'OS 9000019060\nRENOVACIÓN DE LICENCIAS HERRAMIENTA SERVICE DESK $50,235.00\nENDPOINT CENTRAL - ADDON DE SEGURIDAD $8,335.00\nAUDIT PLUS $8,980.00\nINFRAESTRUCTURA EN NUBE 1 AÑO $9,589.17\nSOPORTE Y MANTENIMIENTO -> $11,880.00'
    },
    {
      ...dec,
      id: 'LIC-013',
      name: 'MINEPLAN',
      vendor: 'HEXAGON MINING PERU SAC',
      manufacturer: 'HEXAGON MINING',
      owner: 'BASURTO SUSANIBAR JOSE',
      area: 'Gerencia de Mina',
      expiry: '2026-12-31',
      acquisition: '2025-12-31',
      activation: '2026-01-01',
      priority: 'Alta',
      status: 'Activa',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0004',
      priceMN: 0,
      priceME: 391904,
      leadTime: '3 Meses',
      stage: 'conformidad_firmada',
      usage: 'Importación y actualización de mallas de perforación, interpretación geológica de los blast hole.',
      description: 'GEOLOGY PLUS P1841\n3D Dedicated - A1056'
    },
    {
      ...dec,
      id: 'LIC-014',
      name: 'MINESTAR Fleet / Terrain',
      vendor: 'Ferreyros',
      manufacturer: 'CAT',
      owner: '',
      area: '',
      expiry: '2026-12-31',
      acquisition: '2026-02-19',
      activation: '2026-01-01',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 0,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0005',
      priceMN: 0,
      priceME: 272424,
      leadTime: '3 Meses',
      stage: 'aviso',
      usage: 'Sistema de gestión de equipos, administra el rastreo de materiales, administración de la flota en tiempo real, visualiza el estado de las máquinas. Permite el monitoreo, el análisis del movimiento de flota, el estado de las máquinas y su productividad.\nPara el 2021 se está planeado realizar un Upgrade y esa nueva versión cambia la modalidad de licenciamiento la cual considera realizar un pago anual.\n\nCantidad de Licencias:\nMódulo: Fleet & Health - Servidor - 1, por máquina 73\nMódulo: Terrain - Servidor - 1, por máquina 19',
      description: 'Software que ayuda a administrar todos los aspectos, desde el rastreo de materiales hasta la administración sofisticada de la flota en tiempo real, los sistemas de estado de las máquinas, los sistemas de equipos autónomos. Los conjuntos de capacidades (Fleet, Terrain, Detect, Health y Command) se pueden combinar o se pueden utilizar de manera individual para proporcionar a su operación la flexibilidad y la escalabilidad necesarias para aumentar la productividad, la eficiencia y la seguridad.\nNo hay mantenimiento.\n\nUbicación: Data Center Planta\nIT/OT: OT\nTamaño:\nBase de datos:\nTipo: Aplicación'
    },
    {
      ...dec,
      id: 'LIC-015',
      name: 'SIMULIA Isight Package',
      vendor: 'TECHNOVA ENGINEERING SOCIEDAD ANONIMA',
      manufacturer: 'DASSAULT SYSTEME',
      owner: 'PALACIOS RODRIGUEZ RUDDY',
      area: 'Gerencia de Mina',
      expiry: '2026-12-31',
      acquisition: '2020-01-02',
      activation: '2026-01-02',
      priority: 'Alta',
      status: 'Activa',
      quantity: 2,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0082',
      priceMN: 0,
      priceME: 14597.58,
      leadTime: '2 Meses',
      stage: 'documento',
      usage: 'Optimización de pit shell y secuenciamiento de fases.',
      description: 'Aplicaciones de simulación realistas dentro de la plataforma 3D EXPERIENCE. Permite acelerar el proceso de evaluación del rendimiento, la fiabilidad y la seguridad de los materiales y productos antes de los prototipos físicos.'
    },
    {
      ...dec,
      id: 'LIC-016',
      name: 'SPLIT ONLINE MINA',
      vendor: 'HEXAGON MINING PERU SAC',
      manufacturer: 'HEXAGON',
      owner: 'POLO PEÑA PEDRO',
      area: 'Gerencia de Mina',
      expiry: '2026-12-31',
      acquisition: '2026-01-05',
      activation: '2026-01-01',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Device',
      invCode: 'SOF-0010',
      priceMN: 0,
      priceME: 19260,
      leadTime: '2 Meses',
      stage: 'documento',
      usage: 'Split calcula el porcentaje de finos en los frentes.',
      description: 'Herramienta para análisis granulometría de material. Análisis de datos de fragmentación y porcentaje de finos en los frentes de carguío.'
    },
    {
      ...dec,
      id: 'LIC-017',
      name: 'SPLIT ONLINE PLANTA',
      vendor: 'HEXAGON MINING PERU SAC',
      manufacturer: 'HEXAGON',
      owner: 'MARTINEZ ORDOÑEZ RENATO',
      area: 'Gerencia de TICA',
      expiry: '2026-12-31',
      acquisition: '2026-01-05',
      activation: '2026-01-01',
      priority: 'Alta',
      status: 'En revisión',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Device',
      invCode: 'SOF-0010',
      priceMN: 0,
      priceME: 19260,
      leadTime: '2 Meses',
      stage: 'documento',
      usage: 'Split calcula el porcentaje de finos en los frentes de Carguío, Chancadora y Faja 02.',
      description: 'Herramienta para análisis granulometría de material. Instalado en Pala, Chancadora y Fajas de Planta.\nAnálisis de datos de fragmentación y porcentaje de finos en los frentes de carguío.'
    },
    {
      ...base,
      id: 'LIC-018',
      name: 'REMOTE EYE',
      vendor: 'Juan Antonio Criado Redondo',
      manufacturer: 'APPLITECHGNOSIS',
      owner: 'TORRES RODRIGUEZ ALDO',
      area: 'Gerencia de TICA',
      expiry: '2026-10-15',
      acquisition: '2025-09-30',
      activation: '2025-10-16',
      priority: 'Media',
      status: 'En revisión',
      quantity: 10,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      invCode: 'SOF-0149',
      priceMN: 0,
      priceME: 4500,
      leadTime: '1 Mes',
      stage: 'aviso',
      period: '2026-10',
      usage: 'Este sistema está optimizado para utilizarse con gafas inteligentes (Smart Glasses), lo que permite al operador tener las manos libres mientras realiza tareas técnicas. También es compatible con dispositivos móviles Android e iOS\n--------------------\nPermite al experto ver en tiempo real lo que el técnico observa, facilitando la guía y supervisión en instalación, mantenimiento o reparaciones',
      description: 'Remote Eye es un software de asistencia remota que facilita la comunicación y la gestión del conocimiento entre un experto (remoto) y un operador (en sitio), especialmente diseñado para entornos industriales\nProducto: Remote eye Experts y Remote eye Smart Glasses\n--------------------\nUn software sobre smart glasses, smartphones, tablets. Android/iOS y PC/Mac para compartir información entre tus operarios y los departamentos de soporte. Ayuda efectiva a usuarios para la ejecución de tareas complejas y el mantenimiento de maquinaria e instalaciones, con información a mano y en tiempo real, y visualización y generación de registros de la intervención en remoto.'
    }
  ];

  cards.forEach((card) => {
    card.history = [{ stage: card.stage, at: now, text: 'Licencia registrada en esta etapa.' }];
  });
  mergeInventoryFlowCards(cards, 'software', now);
  return cards;
}

/* Certificados SSL reales de diciembre 2026 (origen: SAP / OTM). */
function seedSsl() {
  const period = periodKey(SEED_PERIOD);
  const now = new Date().toISOString();
  const dec = { period };
  const cards = [
    {
      ...dec,
      id: 'CERT-001',
      name: 'Certificado SSL - workplace.chinalco.com.pe',
      vendor: '',
      manufacturer: 'Sin Definir',
      owner: 'MARTINEZ VALDIVIA WILLIAM',
      area: 'Gerencia de TICA',
      expiry: '2026-12-31',
      acquisition: '2026-06-15',
      activation: '2026-06-15',
      priority: 'Media',
      status: 'Activa',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Device',
      priceMN: 0,
      priceME: 309,
      leadTime: '1 Mes',
      stage: 'aviso',
      usage: '',
      description: 'Common name: workplace.chinalco.com.pe\nProduct: Standard SSL\nOrder number: 3141497382',
      sourceLicense: '328'
    },
    {
      ...dec,
      id: 'CERT-002',
      name: 'Certificado SSL - manualoperaciones.chinalco.com.pe',
      vendor: '',
      manufacturer: 'Sin Definir',
      owner: 'ACUÑA OLARTE HEBERT',
      area: 'Servicios Ambientales',
      expiry: '2026-12-30',
      acquisition: '2025-03-26',
      activation: '2026-06-14',
      priority: 'Media',
      status: 'Activa',
      quantity: 1,
      licenseType: 'Suscripción',
      assignmentType: 'Named User License (NUL)',
      priceMN: 0,
      priceME: 309,
      leadTime: '1 Mes',
      stage: 'aviso',
      usage: 'Plataforma de Manuales de Operación TECSUP',
      description: '',
      sourceLicense: '325'
    }
  ];
  cards.forEach((card) => {
    card.history = [{ stage: card.stage, at: now, text: 'Certificado registrado en esta etapa.' }];
  });
  mergeInventoryFlowCards(cards, 'ssl', now);
  return cards;
}

function flowMeta() {
  return FLOWS[activeFlow];
}

function loadState() {
  try {
    const raw = localStorage.getItem(flowMeta().key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.cards) || !parsed.period) return null;
    return normalizeState(parsed);
  } catch {
    return null;
  }
}

/* Adapta respaldos de versiones anteriores (8 etapas) al flujo actual. */
const LEGACY_STAGE = {
  verificado: 'certificado',
  conformidad_servicio: 'conformidad',
  firma: 'conformidad_firmada',
  precio: 'csr_deysi',
  pago: 'csr_jorge'
};

const HISTORY_LIMIT = 40;

function normalizeCards(cards) {
  const valid = new Set(STAGES.map((s) => s.id));
  cards.forEach((card) => {
    if (!card || typeof card !== 'object') return;
    if (LEGACY_STAGE[card.stage]) card.stage = LEGACY_STAGE[card.stage];
    if (!valid.has(card.stage)) card.stage = STAGES[0].id;
    if (!Array.isArray(card.history)) card.history = [];
    card.history.forEach((h) => {
      if (h && LEGACY_STAGE[h.stage]) h.stage = LEGACY_STAGE[h.stage];
    });
    if (card.history.length > HISTORY_LIMIT) card.history.length = HISTORY_LIMIT;
  });
  return cards;
}

function normalizeState(parsed) {
  parsed.cards = normalizeCards(parsed.cards);
  return parsed;
}

let state = loadState() || { period: { ...SEED_PERIOD }, cards: flowMeta().seed() };
const initialInventoryImports = ensureInventoryFlowCards(state, activeFlow);
let lastPushed = JSON.stringify(state.cards);
let lastPushedImportVersion = state.inventoryImportVersion;

/* Guarda en este navegador y, si hay sincronización, envía las tarjetas. */
function saveLocalState() {
  try {
    localStorage.setItem(flowMeta().key, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
}

function save() {
  saveLocalState();
  const cardsJson = JSON.stringify(state.cards);
  if (cardsJson === lastPushed && state.inventoryImportVersion === lastPushedImportVersion) return;
  lastPushed = cardsJson;
  lastPushedImportVersion = state.inventoryImportVersion;
  if (window.LicenseSync) {
    window.LicenseSync.push(activeFlow, state.cards, state.inventoryImportVersion);
  }
}
if (initialInventoryImports) saveLocalState();

/* Cambios llegados de otra computadora: se adoptan sin reenviarlos. */
let remotePrimed = false;

function applyRemoteCards(cards, remoteImportVersion) {
  if (!Array.isArray(cards)) return;
  const first = !remotePrimed;
  remotePrimed = true;
  const clean = normalizeCards(cards);
  const remoteJson = JSON.stringify(clean);
  const remoteVersion = Number(remoteImportVersion) || 0;
  const importsNeedAdding = remoteVersion < INVENTORY_FLOW_IMPORT_VERSION;
  if (importsNeedAdding) mergeInventoryFlowCards(clean, activeFlow);
  const nextVersion = Math.max(remoteVersion, INVENTORY_FLOW_IMPORT_VERSION);
  const changed = JSON.stringify(clean) !== JSON.stringify(state.cards)
    || Number(state.inventoryImportVersion) !== nextVersion;
  lastPushed = remoteJson;
  lastPushedImportVersion = remoteVersion;
  if (!changed) return;
  state.cards = clean;
  state.inventoryImportVersion = nextVersion;
  try {
    localStorage.setItem(flowMeta().key, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
  if (importsNeedAdding) save();
  render();
  if (!first) showToast('Datos actualizados desde otro equipo');
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */
const $ = (sel) => document.querySelector(sel);

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function daysTo(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target - today) / 86400000);
}

function fmtShort(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }).replace('.', '');
}

function fmtNumeric(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function fmtLong(dateStr) {
  if (!dateStr) return 'Sin fecha';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return 'Sin fecha';
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
}

function fmtDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

function stageById(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}

function stageIndex(id) {
  const i = STAGES.findIndex((s) => s.id === id);
  return i < 0 ? 0 : i;
}

function ownerDisplay(owner) {
  if (!owner) return 'Sin owner';
  const clean = owner.trim();
  if (!clean) return 'Sin owner';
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

function titleCase(text) {
  return text.toLowerCase().replace(/(^|\s|\.)([a-záéíóúñ])/g, (m, sp, ch) => sp + ch.toUpperCase());
}

function initials(text) {
  return (text || '?')
    .replace(/,/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function showToast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ------------------------------------------------------------------ */
/* Consultas                                                           */
/* ------------------------------------------------------------------ */
function periodCards() {
  const key = periodKey(state.period);
  return state.cards.filter((c) => c.period === key);
}

function visibleCards() {
  const q = ($('#q').value || '').trim().toLowerCase();
  const owner = $('#owner-filter').value;
  return periodCards().filter((c) => {
    const haystack = [c.name, c.vendor, c.owner, c.area, c.id].join(' ').toLowerCase();
    return (!q || haystack.includes(q)) && (!owner || c.owner === owner);
  });
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */
function render() {
  $('#period-month').textContent = MONTHS[state.period.month - 1];
  $('#period-year').textContent = state.period.year;
  renderChrome();
  renderYearSelect();
  renderMonthChips();
  renderStats();
  renderOwnerFilter();
  renderBoard();
}

function renderChrome() {
  const ssl = activeFlow === 'ssl';
  $('#page-title').textContent = ssl ? 'Flujo de certificados SSL' : 'Flujo de licencias';
  $('#page-subtitle').textContent = ssl
    ? 'Del aviso de vencimiento a la instalación del certificado en el servidor.'
    : 'Arrastra cada licencia entre las etapas para saber exactamente dónde está.';
  $('#new-btn').textContent = ssl ? '＋ Nuevo certificado' : '＋ Nueva licencia';
  $('#q').placeholder = ssl
    ? 'Buscar certificado, owner, emisor o área…'
    : 'Buscar licencia, owner, proveedor o área…';
  $('#list-btn').title = ssl
    ? 'Ver los certificados del mes con su etapa, paso siguiente y vencimiento'
    : 'Ver las licencias del mes con su etapa, paso siguiente y vencimiento';
  $('#proc-btn').title = 'Ver el procedimiento de renovación de licencias';
  $('#proc-btn').style.display = ssl ? 'none' : '';
  document.querySelectorAll('.flow-tab').forEach((btn) => {
    const on = btn.dataset.flow === activeFlow;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', String(on));
  });
}

function renderYearSelect() {
  const select = $('#year-select');
  const base = new Date().getFullYear();
  const years = new Set([base - 1, base, base + 1, base + 2, state.period.year]);
  const options = [...years].sort((a, b) => a - b);
  select.innerHTML = options.map((y) => `<option value="${y}">${y}</option>`).join('');
  select.value = String(state.period.year);
}

function renderMonthChips() {
  $('#months').innerHTML = MONTHS.map((name, i) => {
    const active = state.period.month === i + 1;
    return `<button class="month-chip ${active ? 'active' : ''}" data-month="${i + 1}" role="tab" aria-selected="${active}" title="${name}">${name.slice(0, 3)}</button>`;
  }).join('');
  document.querySelectorAll('.month-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.period.month = Number(btn.dataset.month);
      save();
      render();
    });
  });
}

function renderStats() {
  const cards = periodCards();
  const total = cards.length;
  const lastStage = STAGES[STAGES.length - 1].id;
  const ssl = activeFlow === 'ssl';
  const soon = cards.filter((c) => {
    const d = daysTo(c.expiry);
    return d !== null && d >= 0 && d <= 30 && c.stage !== lastStage;
  }).length;
  const late = cards.filter((c) => {
    const d = daysTo(c.expiry);
    return d !== null && d < 0 && c.stage !== lastStage;
  }).length;
  const done = cards.filter((c) => c.stage === lastStage).length;

  $('#hero-stats').innerHTML = `
    <div class="stat"><b>${total}</b><span>${ssl ? 'Certificados del mes' : 'Licencias del mes'}</span></div>
    <div class="stat alert"><b>${soon}</b><span>Vencen ≤ 30 días</span></div>
    <div class="stat danger"><b>${late}</b><span>${ssl ? 'Vencidos sin instalar' : 'Vencidas sin cerrar'}</span></div>
    <div class="stat ok"><b>${done}</b><span>${ssl ? 'Instalados / cerrados' : 'En factura / cerradas'}</span></div>`;
}

function renderOwnerFilter() {
  const select = $('#owner-filter');
  const current = select.value;
  const owners = [...new Set(periodCards().map((c) => c.owner).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  select.innerHTML = '<option value="">Todos los owners</option>' +
    owners.map((o) => `<option value="${esc(o)}">${esc(ownerDisplay(o))}</option>`).join('');
  if (owners.includes(current)) select.value = current;
}

function cardHTML(card) {
  const stage = stageById(card.stage);
  const index = stageIndex(card.stage);
  const days = daysTo(card.expiry);
  let expClass = '';
  let expText = '';
  if (days !== null) {
    if (days < 0) { expClass = 'late'; expText = `Venció ${Math.abs(days)} d`; }
    else if (days <= 30) { expClass = 'soon'; expText = `${days} d`; }
    else { expText = fmtShort(card.expiry); }
  } else {
    expText = 'Sin fecha';
  }
  const owner = ownerDisplay(card.owner);
  const prio = (card.priority || 'Media').toLowerCase();
  const code = card.invCode || card.id;
  const qty = activeFlow !== 'ssl' && Number(card.quantity) > 0 ? ` · ${card.quantity} lic.` : '';
  const vendorFallback = activeFlow === 'ssl' ? 'Emisor por definir' : 'Proveedor por definir';
  const sslMail = activeFlow === 'ssl' ? sslStageMailConfig[card.stage] : null;
  const mailTitle = card.stage === 'inicio'
    ? 'Redactar correo de aviso'
    : (sslMail ? sslMail.tooltip : '');

  return `
    <article class="card" draggable="true" data-id="${esc(card.id)}" style="--accent:${stage.c}" tabindex="0" role="button" aria-label="${esc(card.name)}, etapa ${esc(stage.n)}. Enter para editar.">
      <div class="card-top">
        <span class="code">${esc(code)}</span>
        <span class="prio ${prio}">${esc(card.priority || 'Media')}</span>
      </div>
      <h3 title="${esc(card.name)}">${esc(card.name)}</h3>
      <div class="vendor" title="${esc(card.vendor || '')}">${esc(card.vendor || vendorFallback)}${esc(qty)}</div>
      <div class="card-meta">
        <span class="owner" title="${esc(card.owner || 'Sin owner')}">
          <i>${esc(initials(owner))}</i><span>${esc(owner)}</span>
        </span>
        <span class="exp ${expClass}" title="Vencimiento: ${esc(fmtLong(card.expiry))}">◷ ${esc(expText)}</span>
      </div>
      <div class="card-foot">
        <span class="area" title="${esc(card.area || '')}">${esc(card.area || 'Sin área')}</span>
        <span class="card-tools">
          ${card.stage === 'inicio' ? `<button type="button" class="mail-btn" data-mail="${esc(card.id)}" title="Redactar correo de aviso" aria-label="Redactar correo de aviso para ${esc(card.name)}">✉</button>` : ''}
          ${card.stage !== 'inicio' && sslMail ? `<button type="button" class="mail-btn" data-mail="${esc(card.id)}" title="${esc(mailTitle)}" aria-label="${esc(mailTitle)} para ${esc(card.name)}">✉</button>` : ''}
          ${card.stage === 'aviso' ? `<button type="button" class="team-btn" data-team="${esc(card.id)}" title="Mensaje de seguimiento para Teams" aria-label="Redactar mensaje para Teams sobre ${esc(card.name)}"><svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false"><path d="M2 2.5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6.4L3 14v-2.5H2a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button>` : ''}
          <span class="arrows">
            <button type="button" data-prev title="Etapa anterior" ${index === 0 ? 'disabled' : ''}>‹</button>
            <button type="button" data-next title="Etapa siguiente" ${index === STAGES.length - 1 ? 'disabled' : ''}>›</button>
          </span>
        </span>
      </div>
    </article>`;
}

function renderBoard() {
  const cards = visibleCards();
  const board = $('#board');

  board.innerHTML = STAGES.map((stage, index) => {
    const inStage = cards
      .filter((c) => c.stage === stage.id)
      .sort((a, b) => {
        const da = a.expiry ? new Date(a.expiry).getTime() : Infinity;
        const db = b.expiry ? new Date(b.expiry).getTime() : Infinity;
        return da - db;
      });

    return `
      <section class="column" data-stage="${stage.id}" style="--accent:${stage.c}">
        <header class="col-head">
          <span class="col-num">${index + 1}</span>
          <div class="col-title">
            <h2 title="${esc(stage.n)}">${esc(stage.n)}</h2>
            <p title="${esc(stage.d)}">${esc(stage.d)}</p>
          </div>
          <span class="col-count">${inStage.length}</span>
          <button type="button" class="col-add" data-add="${stage.id}" title="Agregar ${flowMeta().singular} en esta etapa">+</button>
        </header>
        <div class="col-body" data-drop="${stage.id}">
          ${inStage.length ? inStage.map(cardHTML).join('') : `<div class="col-empty">Arrastra ${activeFlow === 'ssl' ? 'un certificado' : 'una licencia'} aquí</div>`}
        </div>
      </section>`;
  }).join('');

  const total = periodCards().length;
  const plural = flowMeta().plural;
  $('#result-count').textContent = cards.length === total
    ? `${total} ${total === 1 ? flowMeta().singular : plural}`
    : `Mostrando ${cards.length} de ${total}`;

  bindCards();
  bindColumns();
  document.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => openDialog(null, btn.dataset.add));
  });
}

/* ------------------------------------------------------------------ */
/* Interacción: arrastrar y soltar                                     */
/* ------------------------------------------------------------------ */
function bindCards() {
  document.querySelectorAll('.card').forEach((el) => {
    el.addEventListener('dragstart', (e) => {
      dragId = el.dataset.id;
      dragMoved = true;
      el.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', el.dataset.id);
      }
    });
    el.addEventListener('dragend', () => {
      el.classList.remove('dragging');
      setTimeout(() => { dragMoved = false; }, 90);
    });
    el.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      if (dragMoved) return;
      openDialog(el.dataset.id);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (e.target.closest('button')) return;
        e.preventDefault();
        openDialog(el.dataset.id);
      }
    });

    const prev = el.querySelector('[data-prev]');
    const next = el.querySelector('[data-next]');
    const mail = el.querySelector('[data-mail]');
    if (mail) mail.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = state.cards.find((c) => c.id === el.dataset.id);
      if (!card) return;
      if (activeFlow === 'ssl' && sslStageMailConfig[card.stage]) openSslStageMailDialog(card, card.stage);
      else openMailDialog(card);
    });
    const team = el.querySelector('[data-team]');
    if (team) team.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = state.cards.find((c) => c.id === el.dataset.id);
      if (card) openTeamDialog(card);
    });
    if (prev) prev.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = state.cards.find((c) => c.id === el.dataset.id);
      if (!card) return;
      const i = stageIndex(card.stage);
      if (i > 0) moveCard(card.id, STAGES[i - 1].id);
    });
    if (next) next.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = state.cards.find((c) => c.id === el.dataset.id);
      if (!card) return;
      const i = stageIndex(card.stage);
      if (i < STAGES.length - 1) moveCard(card.id, STAGES[i + 1].id);
    });
  });
}

function bindColumns() {
  document.querySelectorAll('.column').forEach((col) => {
    const stageId = col.dataset.stage;
    col.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      col.classList.add('over');
    });
    col.addEventListener('dragleave', (e) => {
      if (!col.contains(e.relatedTarget)) col.classList.remove('over');
    });
    col.addEventListener('drop', (e) => {
      e.preventDefault();
      col.classList.remove('over');
      const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || dragId;
      if (id) moveCard(id, stageId);
      setTimeout(() => { dragMoved = false; dragId = null; }, 120);
    });
  });
}

function moveCard(id, stageId) {
  const card = state.cards.find((c) => c.id === id);
  if (!card || card.stage === stageId) return;
  const from = stageById(card.stage);
  card.stage = stageId;
  card.updated = new Date().toISOString();
  if (!card.history) card.history = [];
  card.history.unshift({
    stage: stageId,
    at: card.updated,
    text: `Movida de "${from.n}" a "${stageById(stageId).n}".`
  });
  save();
  render();
  showToast(`${card.name} → ${stageById(stageId).n}`);
}

/* ------------------------------------------------------------------ */
/* Diálogo de alta / edición                                           */
/* ------------------------------------------------------------------ */
function fichaFields(card, isEdit) {
  return `
        <details class="ficha">
          <summary>Ficha de la licencia <span>(fabricante, código, cantidad, precios, fechas)</span></summary>
          <div class="ficha-body">
            <div class="row2">
              <div class="field">
                <label for="f-manufacturer">Fabricante</label>
                <input id="f-manufacturer" name="manufacturer" maxlength="120" value="${isEdit ? esc(card.manufacturer || '') : ''}" />
              </div>
              <div class="field">
                <label for="f-inv">Código de inventario</label>
                <input id="f-inv" name="invCode" maxlength="20" value="${isEdit ? esc(card.invCode || '') : ''}" placeholder="SOF-0000" />
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label for="f-qty">Cantidad</label>
                <input id="f-qty" name="quantity" type="number" min="0" step="1" value="${isEdit ? Number(card.quantity) || 0 : 1}" />
              </div>
              <div class="field">
                <label for="f-version">Versión</label>
                <input id="f-version" name="version" maxlength="60" value="${isEdit ? esc(card.version || '') : ''}" placeholder="Ej. V 1.2" />
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label for="f-ltype">Tipo de licencia</label>
                <input id="f-ltype" name="licenseType" maxlength="120" value="${isEdit ? esc(card.licenseType || '') : ''}" placeholder="Suscripción / Perpetua" />
              </div>
              <div class="field">
                <label for="f-assign">Tipo de asignación</label>
                <input id="f-assign" name="assignmentType" maxlength="120" value="${isEdit ? esc(card.assignmentType || '') : ''}" placeholder="Named User License (NUL) / Device" />
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label for="f-status">Estado de la licencia</label>
                <select id="f-status" name="status">
                  ${['Activa', 'En revisión', 'De baja', 'Inactiva x Renovación', 'Vencida'].map((s) => `<option ${s === (isEdit ? card.status : 'Activa') ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="f-lead">Antelación</label>
                <input id="f-lead" name="leadTime" maxlength="40" value="${isEdit ? esc(card.leadTime || '') : ''}" placeholder="1 Mes" />
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label for="f-acq">Fecha de adquisición</label>
                <input id="f-acq" name="acquisition" type="date" value="${isEdit ? esc(card.acquisition || '') : ''}" />
              </div>
              <div class="field">
                <label for="f-act">Fecha de activación</label>
                <input id="f-act" name="activation" type="date" value="${isEdit ? esc(card.activation || '') : ''}" />
              </div>
            </div>
            <div class="row2">
              <div class="field">
                <label for="f-pmn">Precio MN</label>
                <input id="f-pmn" name="priceMN" type="number" step="0.01" min="0" value="${isEdit ? Number(card.priceMN) || 0 : 0}" />
              </div>
              <div class="field">
                <label for="f-pme">Precio ME</label>
                <input id="f-pme" name="priceME" type="number" step="0.01" min="0" value="${isEdit ? Number(card.priceME) || 0 : 0}" />
              </div>
            </div>
            <div class="field">
              <label for="f-usage">Uso</label>
              <textarea id="f-usage" name="usage" rows="2">${isEdit ? esc(card.usage || '') : ''}</textarea>
            </div>
            <div class="field">
              <label for="f-description">Descripción</label>
              <textarea id="f-description" name="description" rows="3">${isEdit ? esc(card.description || '') : ''}</textarea>
            </div>
          </div>
        </details>`;
}

function openDialog(cardId, presetStage) {
  const card = cardId ? state.cards.find((c) => c.id === cardId) : null;
  const isEdit = Boolean(card);
  const ssl = activeFlow === 'ssl';
  const noun = ssl ? 'certificado' : 'licencia';
  let selectedStage = card ? card.stage : (presetStage || STAGES[0].id);
  const periodValue = card ? card.period : periodKey(state.period);

  const priority = card ? (card.priority || 'Media') : 'Media';

  const html = `
    <div class="dialog-head">
      <div>
        <div class="dlg-eyebrow">${isEdit ? `EDITAR ${ssl ? 'CERTIFICADO' : 'LICENCIA'}` : `NUEVO ${ssl ? 'CERTIFICADO' : 'LICENCIA'}`}</div>
        <h2 id="dlg-title">${isEdit ? esc(card.name) : 'Registrar en el flujo'}</h2>
        <p>${isEdit ? `${esc(card.invCode || card.id)} · ${esc(card.vendor || (ssl ? 'Emisor por definir' : 'Proveedor por definir'))}` : 'Completa los datos y elige la etapa actual.'}</p>
      </div>
      <button type="button" class="x" data-close aria-label="Cerrar">×</button>
    </div>
    <form id="card-form">
      <div class="dlg-body">
        <div class="field">
          <label for="f-name">${ssl ? 'Dominio / nombre del certificado *' : 'Nombre de la licencia / software *'}</label>
          <input id="f-name" name="name" required maxlength="120" value="${isEdit ? esc(card.name) : ''}" placeholder="${ssl ? 'Ej. *.chinalco.com.pe' : 'Ej. MinePlan 3D'}" />
        </div>
        <div class="row2">
          <div class="field">
            <label for="f-vendor">${ssl ? 'Emisor / proveedor' : 'Proveedor'}</label>
            <input id="f-vendor" name="vendor" maxlength="120" value="${isEdit ? esc(card.vendor || '') : ''}" placeholder="${ssl ? 'Ej. DigiCert' : 'Ej. Seequent'}" />
          </div>
          <div class="field">
            <label for="f-area">Área</label>
            <input id="f-area" name="area" maxlength="120" value="${isEdit ? esc(card.area || '') : ''}" placeholder="Ej. Geología" />
          </div>
        </div>
        <div class="row2">
          <div class="field">
            <label for="f-owner">${ssl ? 'Responsable / owner' : 'Owner / Key user'}</label>
            <input id="f-owner" name="owner" maxlength="120" value="${isEdit ? esc(card.owner || '') : ''}" placeholder="Apellidos, nombres" />
          </div>
          <div class="field">
            <label for="f-expiry">${ssl ? 'Vencimiento del certificado' : 'Fecha de vencimiento'}</label>
            <input id="f-expiry" name="expiry" type="date" value="${isEdit ? esc(card.expiry || '') : ''}" />
          </div>
        </div>
        <div class="row2">
          <div class="field">
            <label for="f-period">Periodo de gestión</label>
            <input id="f-period" name="period" type="month" required value="${esc(periodValue)}" />
          </div>
          <div class="field">
            <label for="f-priority">Criticidad</label>
            <select id="f-priority" name="priority">
              ${['Alta', 'Media', 'Baja'].map((p) => `<option ${p === priority ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label>Etapa actual</label>
          <div class="stage-grid" id="stage-grid">
            ${STAGES.map((s, i) => `
              <button type="button" class="stage-opt ${s.id === selectedStage ? 'sel' : ''}" data-stage="${s.id}" style="--accent:${s.c}">
                <span class="sn">${i}</span><span>${esc(s.n)}</span>
              </button>`).join('')}
          </div>
        </div>
        ${ssl ? '' : fichaFields(card, isEdit)}
        <div class="field">
          <label for="f-note">Nota / próxima acción</label>
          <textarea id="f-note" name="note" rows="2" placeholder="Ej. cotización recibida, pendiente enviar a contratos…">${isEdit ? esc(card.note || '') : ''}</textarea>
        </div>
        ${isEdit && card.history && card.history.length ? `
          <div class="history">
            <h4>Últimos movimientos</h4>
            ${card.history.slice(0, 5).map((h) => `
              <div class="h-item">
                <span></span>
                <div><p>${esc(h.text)}</p><small>${esc(fmtDateTime(h.at))}</small></div>
              </div>`).join('')}
          </div>` : ''}
      </div>
      <div class="dlg-foot">
        ${isEdit ? '<button type="button" class="btn danger-ghost" data-delete>Eliminar</button>' : '<span></span>'}
        <div class="right">
          <button type="button" class="btn ghost" data-close>Cancelar</button>
          <button type="submit" class="btn primary">${isEdit ? 'Guardar cambios' : `Registrar ${noun}`}</button>
        </div>
      </div>
    </form>`;

  const dialog = $('#dialog');
  dialog.classList.remove('wide');
  dialog.innerHTML = html;
  $('#scrim').classList.remove('hidden');

  dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeDialog));

  dialog.querySelectorAll('#stage-grid .stage-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedStage = btn.dataset.stage;
      dialog.querySelectorAll('#stage-grid .stage-opt').forEach((b) => b.classList.toggle('sel', b === btn));
    });
  });

  const form = $('#card-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    if (!name) {
      $('#f-name').focus();
      return;
    }

    const now = new Date().toISOString();
    const previous = card ? { ...card } : null;
    const target = card || {
      id: nextId(),
      history: [],
      updated: now
    };
    if (!Array.isArray(target.history)) target.history = [];

    target.name = name;
    target.vendor = String(data.get('vendor') || '').trim();
    target.area = String(data.get('area') || '').trim();
    target.owner = String(data.get('owner') || '').trim();
    target.expiry = String(data.get('expiry') || '');
    target.period = String(data.get('period') || periodKey(state.period));
    target.priority = String(data.get('priority') || 'Media');
    target.note = String(data.get('note') || '').trim();
    if (!ssl) {
      target.manufacturer = String(data.get('manufacturer') || '').trim();
      target.invCode = String(data.get('invCode') || '').trim();
      const qty = Number(data.get('quantity'));
      target.quantity = Number.isFinite(qty) && qty >= 0 ? qty : 0;
      target.licenseType = String(data.get('licenseType') || '').trim();
      target.version = String(data.get('version') || '').trim();
      target.status = String(data.get('status') || 'Activa');
      target.leadTime = String(data.get('leadTime') || '').trim();
      target.acquisition = String(data.get('acquisition') || '');
      target.activation = String(data.get('activation') || '');
      target.priceMN = Number(data.get('priceMN')) || 0;
      target.priceME = Number(data.get('priceME')) || 0;
      target.assignmentType = String(data.get('assignmentType') || '').trim();
      target.usage = String(data.get('usage') || '').trim();
      target.description = String(data.get('description') || '').trim();
    } else if (!isEdit) {
      // Los certificados SSL solo usan los campos básicos; conservan valores
      // por defecto para que el resto de la ficha no quede indefinido.
      target.manufacturer = '';
      target.invCode = '';
      target.quantity = 1;
      target.licenseType = '';
      target.version = '';
      target.status = 'Activa';
      target.leadTime = '';
      target.acquisition = '';
      target.activation = '';
      target.priceMN = 0;
      target.priceME = 0;
      target.assignmentType = '';
      target.usage = '';
      target.description = '';
    }
    const newStage = selectedStage;
    target.stage = newStage;
    target.updated = now;

    if (!isEdit) {
      target.history.unshift({ stage: newStage, at: now, text: `${ssl ? 'Certificado' : 'Licencia'} registrada en "${stageById(newStage).n}".` });
      state.cards.push(target);
    } else if (previous.stage !== newStage) {
      target.history.unshift({
        stage: newStage,
        at: now,
        text: `Movida de "${stageById(previous.stage).n}" a "${stageById(newStage).n}".`
      });
    } else if (hasChanges(previous, target)) {
      target.history.unshift({ stage: newStage, at: now, text: `Datos del ${noun} actualizados.` });
    }

    save();
    closeDialog();
    render();
    showToast(isEdit ? 'Cambios guardados' : (ssl ? 'Certificado registrado en el flujo' : 'Licencia registrada en el flujo'));

    // Las tarjetas del tablero están vinculadas con el inventario compartido
    // en Firestore (boards/inventario), tanto licencias como certificados SSL:
    // solo se envían los campos que realmente cambiaron en el tablero.
    const flowAtSave = activeFlow;
    if (window.LicenseSync && window.LicenseSync.syncInventoryFromCard) {
      const patch = inventoryPatchFor(previous, target, !isEdit, flowAtSave);
      if (patch && (isEdit ? Object.keys(patch).length > 0 : true)) {
        window.LicenseSync.syncInventoryFromCard(target, patch, previous, flowAtSave).then((invId) => {
          if (invId == null) return;
          if (String(target.inventoryId == null ? '' : target.inventoryId) !== String(invId)) {
            target.inventoryId = invId;
            if (activeFlow === flowAtSave && state.cards.includes(target)) save();
          }
          if (activeFlow === flowAtSave) {
            showToast(isEdit
              ? 'Cambios guardados · Inventario actualizado'
              : `${ssl ? 'Certificado' : 'Licencia'} registrada · Inventario actualizado`);
          }
        }).catch((error) => {
          console.error('No se pudo actualizar el inventario:', error);
        });
      }
    }

    if (target.period !== periodKey(state.period)) {
      const [year, month] = target.period.split('-');
      showToast(`Guardada en ${MONTHS[Number(month) - 1]} ${year}`);
    }
  });

  const deleteBtn = dialog.querySelector('[data-delete]');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
      if (!confirm(`¿Eliminar "${card.name}" del flujo? Esta acción no se puede deshacer.`)) return;
      state.cards = state.cards.filter((c) => c.id !== card.id);
      save();
      closeDialog();
      render();
      showToast(`${ssl ? 'Certificado' : 'Licencia'} eliminada`);
    });
  }

  setTimeout(() => { const first = $('#f-name'); if (first && !isEdit) first.focus(); }, 30);
}

function hasChanges(before, after) {
  const keys = ['name', 'vendor', 'area', 'owner', 'expiry', 'period', 'priority', 'note',
    'manufacturer', 'invCode', 'quantity', 'licenseType', 'version', 'status', 'leadTime',
    'acquisition', 'activation', 'priceMN', 'priceME', 'assignmentType', 'usage', 'description'];
  return keys.some((k) => String(before[k] == null ? '' : before[k]) !== String(after[k] == null ? '' : after[k]));
}

/*
 * Campos del tablero que se replican al inventario compartido.
 * En una edición solo se envían los que cambiaron; en una tarjeta nueva
 * solo se replica el key user / área para no pisar datos de la vista SQL.
 */
function inventoryPatchFor(previous, target, isNew, flow) {
  const flowId = flow || activeFlow;
  if (flowId !== 'software' && flowId !== 'ssl') return null;
  const patch = {};
  if (isNew) {
    if (target.owner || target.area) patch.owners = true;
    return patch;
  }
  const map = {
    owner: 'owners',
    area: 'owners',
    name: 'name',
    expiry: 'expiry',
    vendor: 'vendor',
    manufacturer: 'maker',
    invCode: 'inv',
    quantity: 'qty',
    licenseType: 'type',
    assignmentType: 'assign',
    priority: 'crit',
    status: 'stage',
    priceME: 'priceME',
    priceMN: 'priceMN',
    activation: 'activation'
  };
  Object.keys(map).forEach((key) => {
    const before = previous ? previous[key] : undefined;
    const after = target[key];
    if (String(before == null ? '' : before) !== String(after == null ? '' : after)) {
      patch[map[key]] = true;
    }
  });
  return Object.keys(patch).length ? patch : null;
}

function nextId() {
  const numbers = state.cards
    .map((c) => Number(String(c.id).replace(/\D/g, '')))
    .filter((n) => Number.isFinite(n));
  const next = numbers.length ? Math.max(...numbers) + 1 : 1;
  return `${flowMeta().idPrefix}-${String(next).padStart(3, '0')}`;
}

function closeDialog() {
  $('#scrim').classList.add('hidden');
  const dialog = $('#dialog');
  dialog.classList.remove('wide');
  dialog.innerHTML = '';
}

/* ------------------------------------------------------------------ */
/* Listado por etapa                                                   */
/* ------------------------------------------------------------------ */
function openStageList() {
  const ssl = activeFlow === 'ssl';
  const plural = flowMeta().plural;
  const singular = flowMeta().singular;
  const cards = periodCards().slice().sort((a, b) =>
    stageIndex(a.stage) - stageIndex(b.stage) || a.name.localeCompare(b.name, 'es'));
  const monthLabel = `${MONTHS[state.period.month - 1]} ${state.period.year}`;

  const rows = cards.map((card) => {
    const i = stageIndex(card.stage);
    const stage = STAGES[i];
    const next = STAGES[i + 1];
    const days = daysTo(card.expiry);
    const exp = card.expiry
      ? `<span class="sl-exp ${days !== null && days < 0 ? 'late' : ''}">· ${days !== null && days < 0 ? 'Venció' : 'Vence'} ${esc(fmtNumeric(card.expiry))}</span>`
      : '<span class="sl-exp">· Sin vencimiento</span>';
    return `
      <li>
        <p class="sl-name" title="${esc(card.name)}">${esc(card.name)}</p>
        <p class="sl-flow"><b>${esc(stage.n)}</b> <em>(${next ? `paso siguiente: ${esc(next.n)}` : 'proceso cerrado'})</em> ${exp}</p>
      </li>`;
  }).join('');

  const dialog = $('#dialog');
  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <div class="dlg-eyebrow">LISTADO POR ETAPA</div>
        <h2 id="dlg-title">${ssl ? 'Listado de certificados SSL' : 'Listado de licencias'}</h2>
        <p>${esc(monthLabel)} · ${cards.length} ${cards.length === 1 ? singular : plural}</p>
      </div>
      <button type="button" class="x" data-close aria-label="Cerrar">×</button>
    </div>
    <div class="list-body">
      ${cards.length
        ? `<h3 class="sl-month">${esc(monthLabel)}</h3><ul class="stage-list">${rows}</ul>`
        : `<div class="list-empty">No hay ${plural} en este mes.</div>`}
    </div>
    <div class="dlg-foot">
      <span class="list-foot">“Paso siguiente” indica la etapa que toca gestionar.</span>
      <div class="right"><button type="button" class="btn ghost" data-close>Cerrar</button></div>
    </div>`;
  dialog.classList.add('wide');
  $('#scrim').classList.remove('hidden');
  dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeDialog));
}

/* ------------------------------------------------------------------ */
/* Correo de aviso para certificados SSL                               */
/* ------------------------------------------------------------------ */
function certTitle(card) {
  const name = String(card.name || '').trim();
  return name.replace(/^certificado\s+ssl\s*[-–—:]\s*/i, '').trim() || name;
}

function firstName(owner) {
  const text = String(owner || '').trim();
  if (!text) return '';
  const parts = text.split(/\s+/).filter(Boolean);
  // "Alexander Espinoza Yuca" → Alexander;  "ACUÑA OLARTE HEBERT" → Hebert
  const allCaps = text === text.toLocaleUpperCase('es');
  const raw = allCaps ? parts[parts.length - 1] : parts[0];
  const lower = raw.toLocaleLowerCase('es');
  return lower.charAt(0).toLocaleUpperCase('es') + lower.slice(1);
}

const MAIL_FONT = "font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; color: #000;";

function sslMailSubject(card) {
  return `Aviso de próximo vencimiento y gestión de renovación de certificado - ${certTitle(card)}`;
}

function sslMailBodyHtml(card) {
  const nombre = firstName(card.owner);
  const saludo = nombre ? `Estimado ${nombre},` : 'Estimado equipo,';
  const vence = card.expiry ? fmtNumeric(card.expiry) : '(fecha por definir)';
  const certificado = certTitle(card);
  return `<div style="${MAIL_FONT}">
<p style="margin: 0 0 12px;"><strong>${esc(saludo)}</strong></p>
<p style="margin: 0 0 12px;">Le notificamos que el certificado digital <strong>${esc(certificado)}</strong> asignado a su servicio/plataforma se encuentra próximo a vencer el <strong>${esc(vence)}</strong></p>
<p style="margin: 0 0 8px;">Con la finalidad de evitar la caída de servicios, errores de seguridad en las aplicaciones o interrupciones operativas, necesitamos confirmar si se procederá con su renovación:</p>
<ul style="margin: 0 0 12px; padding-left: 22px;">
<li style="margin-bottom: 8px;"><strong>En caso de SÍ requerir la renovación:</strong> Por favor responder a este correo confirmando la continuidad del certificado e indicando si se mantienen las mismas características técnicas (tipo de certificado, vigencia de 1 año).</li>
<li style="margin-bottom: 8px;"><strong>En caso de NO requerir la renovación:</strong> Le solicitamos responder confirmando que el servicio ya no se encuentra operativo o que no requiere el certificado, a fin de darlo de baja y actualizar nuestro inventario de activos.</li>
</ul>
<p style="margin: 0 0 12px;">Quedamos a la espera de su pronta confirmación para proceder según corresponda.</p>
<p style="margin: 0 0 4px;"><strong>Saludos cordiales,</strong></p>
<p style="margin: 0;"><strong>Administrador de Licencias Chinalco</strong></p>
</div>`;
}

/* ---------------------- Licencias de software ---------------------- */
function licGreetingName(owner) {
  const text = String(owner || '').trim();
  if (!text) return '';
  if (text.includes(',')) {
    // "APELLIDOS, NOMBRES"
    const [surnames, names] = text.split(',');
    const given = names.trim().split(/\s+/)[0] || '';
    const surname = surnames.trim().split(/\s+/)[0] || '';
    return titleCase([given, surname].filter(Boolean).join(' '));
  }
  const parts = text.split(/\s+/).filter(Boolean);
  // "ROSALES REYES ANA" → Ana Rosales;  "Ana Rosales" → Ana Rosales
  const allCaps = text === text.toLocaleUpperCase('es');
  const given = allCaps ? parts[parts.length - 1] : parts[0];
  const surname = allCaps ? parts[0] : (parts[1] || '');
  return titleCase([given, surname].filter(Boolean).join(' '));
}

function licSaludo(card) {
  const nombre = licGreetingName(card.owner);
  if (!nombre) return 'Estimado equipo,';
  const female = /a$/i.test(nombre.split(/\s+/)[0]);
  return `${female ? 'Estimada' : 'Estimado'} ${nombre},`;
}

function licMailSubject(card) {
  return `Aviso de próximo vencimiento y gestión de renovación de licencia – ${String(card.name || '').trim()}`;
}

function licMailBodyHtml(card) {
  const saludo = licSaludo(card);
  const vence = card.expiry ? fmtNumeric(card.expiry) : '(fecha por definir)';
  const software = String(card.name || '').trim();
  return `<div style="${MAIL_FONT}">
<p style="margin: 0 0 12px;"><strong>${esc(saludo)}</strong></p>
<p style="margin: 0 0 12px;">Le notificamos que la licencia de software <strong>${esc(software)}</strong> asignada a su área se encuentra próxima a vencer el <strong>${esc(vence)}</strong>.</p>
<p style="margin: 0 0 12px;">Con la finalidad de evitar la interrupción del servicio o costes adicionales por reactivación tardía, el proceso de renovación debe iniciarse con anticipación.</p>
<p style="margin: 0 0 6px;"><strong>En caso de requerir la renovación:</strong></p>
<p style="margin: 0 0 12px;">Por favor complete el archivo adjunto (Formato de Sustento de Necesidad de Licencias). Es indispensable que el documento nos sea devuelto debidamente rellenado y cuente con las firmas respectivas de "Usuario Solicitante" y "Gerencia Solicitante".</p>
<p style="margin: 0 0 12px;">Tenga en cuenta que la gestión administrativa (cotización, renovación, emisión de Orden de Servicio y HES) toma aproximadamente 30 días, por lo que le solicitamos enviar su requerimiento a la mayor brevedad.</p>
<p style="margin: 0 0 6px;"><strong>En caso de NO requerir la renovación:</strong></p>
<p style="margin: 0 0 12px;">Le solicitamos responder a este correo confirmando que no se renovará el software, a fin de proceder con el desaprovisionamiento y actualizar la bitácora de licencias.</p>
<p style="margin: 0 0 12px;">Quedamos a la espera de su respuesta.</p>
<p style="margin: 0 0 4px;"><strong>Saludos,</strong></p>
<p style="margin: 0;"><strong>Administrador de Licencias Chinalco</strong></p>
</div>`;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (_) {
    /* usar el respaldo */
  }
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.top = '0';
    temp.style.left = '-9999px';
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    temp.setSelectionRange(0, temp.value.length);
    const ok = document.execCommand('copy');
    temp.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

async function copyRich(html, text) {
  try {
    if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' })
      })]);
      return true;
    }
  } catch (_) {
    /* usar el respaldo */
  }
  try {
    const holder = document.createElement('div');
    holder.contentEditable = 'true';
    holder.innerHTML = html;
    holder.style.position = 'fixed';
    holder.style.top = '0';
    holder.style.left = '-9999px';
    document.body.appendChild(holder);
    const range = document.createRange();
    range.selectNodeContents(holder);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand('copy');
    sel.removeAllRanges();
    holder.remove();
    return ok;
  } catch (_) {
    return false;
  }
}

function openMailComposer(opts) {
  const dialog = $('#dialog');
  const toField = opts.to != null ? `
      <div class="field">
        <label for="mail-to">Para</label>
        <div class="mail-subject-row">
          <input id="mail-to" type="text" value="${esc(opts.to)}" autocomplete="off" />
          <button type="button" class="btn ghost" id="mail-copy-to">Copiar</button>
        </div>
      </div>` : '';
  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <div class="dlg-eyebrow">${esc(opts.eyebrow)}</div>
        <h2 id="dlg-title">${esc(opts.title)}</h2>
        <p>${esc(opts.subtitle)}</p>
      </div>
      <button type="button" class="x" data-close aria-label="Cerrar">×</button>
    </div>
    <div class="dlg-body">
      ${toField}
      <div class="field">
        <label for="mail-subject">Asunto</label>
        <div class="mail-subject-row">
          <input id="mail-subject" type="text" value="${esc(opts.subject)}" autocomplete="off" />
          <button type="button" class="btn ghost" id="mail-copy-subject">Copiar</button>
        </div>
      </div>
      <div class="field">
        <label for="mail-body">Texto del correo</label>
        <div id="mail-body" class="mail-preview" contenteditable="true" spellcheck="false" role="textbox" aria-multiline="true" aria-label="Texto del correo">${opts.bodyHtml}</div>
      </div>
    </div>
    <div class="dlg-foot">
      <span class="list-foot">${esc(opts.hint || 'Puedes editar el asunto y el texto antes de copiarlos.')}</span>
      <div class="right">
        <button type="button" class="btn ghost" data-close>Cerrar</button>
        <button type="button" class="btn primary" id="mail-copy">Copiar texto</button>
      </div>
    </div>`;
  dialog.classList.add('wide');
  $('#scrim').classList.remove('hidden');
  dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeDialog));

  const toInput = dialog.querySelector('#mail-to');
  const copyTo = dialog.querySelector('#mail-copy-to');
  if (toInput && copyTo) {
    copyTo.addEventListener('click', async () => {
      const ok = await copyText(toInput.value);
      showToast(ok ? 'Destinatario copiado' : 'No se pudo copiar; selecciona el destinatario y usa Ctrl+C');
    });
  }
  const subjectInput = dialog.querySelector('#mail-subject');
  const body = dialog.querySelector('#mail-body');
  dialog.querySelector('#mail-copy-subject').addEventListener('click', async () => {
    const ok = await copyText(subjectInput.value);
    showToast(ok ? 'Asunto copiado' : 'No se pudo copiar; selecciona el asunto y usa Ctrl+C');
  });
  dialog.querySelector('#mail-copy').addEventListener('click', async () => {
    const ok = await copyRich(body.innerHTML, body.innerText);
    showToast(ok ? 'Texto copiado' : 'No se pudo copiar; selecciona el texto y usa Ctrl+C');
  });
}

function openMailDialog(card) {
  const isSsl = activeFlow === 'ssl';
  const subject = isSsl ? sslMailSubject(card) : licMailSubject(card);
  const bodyHtml = isSsl ? sslMailBodyHtml(card) : licMailBodyHtml(card);
  const label = isSsl ? certTitle(card) : String(card.name || '').trim();
  const owner = card.owner ? (isSsl ? ownerDisplay(card.owner) : licGreetingName(card.owner)) : 'Sin owner';
  openMailComposer({
    eyebrow: 'CORREO DE AVISO',
    title: 'Redactar correo de aviso',
    subtitle: `${label} · ${owner}`,
    subject,
    bodyHtml,
    hint: 'Puedes editar el asunto y el texto antes de copiarlos.'
  });
}

/* ------------------------------------------------------------------ */
/* Mensajes de etapas del flujo de certificados SSL                    */
/* ------------------------------------------------------------------ */
const sslStageMailConfig = {
  csr_deysi: {
    tooltip: 'Redactar solicitud de CSR a Deysi',
    eyebrow: 'SOLICITUD DE CSR',
    heading: 'Pedir CSR a Deysi',
    to: 'Deysi',
    subject: 'Solicitud de CSR de certificados SSL próximos a vencer',
    group: true,
    hint: 'La lista se genera con los certificados que están en la etapa «Pedir CSR a Deysi». Puedes editar el destinatario, el asunto y el texto antes de copiarlos.'
  },
  csr_jorge: {
    tooltip: 'Redactar envío de CSR a Jorge Escalante (VLATAM)',
    eyebrow: 'ENVÍO DE CSR A VLATAM',
    heading: 'Mandar CSR a Jorge Escalante - VLATAM',
    to: 'jorge@v-latam.com',
    subject: (domain) => `Envío de CSR para renovación de certificado - ${domain}`,
    group: false,
    hint: 'Puedes editar el destinatario, el asunto y el texto antes de copiarlos.'
  },
  emision: {
    tooltip: 'Redactar actualización de certificados a Deysi',
    eyebrow: 'ACTUALIZACIÓN DE CERTIFICADOS',
    heading: 'Emisión de certificado',
    to: 'Deysi',
    subject: 'Actualización de certificados SSL',
    group: true,
    hint: 'La lista se genera con los certificados que están en la etapa «Emisión de certificado». Puedes editar el destinatario, el asunto y el texto antes de copiarlos.'
  }
};

function sslCardDomains(card) {
  return certTitle(card)
    .split(/[\s,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function sslStageDomains(stageId, fallbackCard) {
  const cards = state.cards.filter((c) => c && c.stage === stageId);
  if (fallbackCard && !cards.some((c) => c.id === fallbackCard.id)) cards.push(fallbackCard);
  const sortKey = (card) => {
    const first = sslCardDomains(card)[0] || certTitle(card);
    return first.replace(/^www\./i, '').toLowerCase();
  };
  cards.sort((a, b) => {
    const ea = a.expiry || '9999-12-31';
    const eb = b.expiry || '9999-12-31';
    return ea.localeCompare(eb) ||
      sortKey(a).localeCompare(sortKey(b), 'es') ||
      certTitle(a).localeCompare(certTitle(b), 'es');
  });
  const seen = new Set();
  const domains = [];
  cards.forEach((card) => {
    sslCardDomains(card).forEach((domain) => {
      const key = domain.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      domains.push(domain);
    });
  });
  return domains;
}

function sslDomainListHtml(domains) {
  return `<ul style="margin: 0 0 12px; padding-left: 22px;">${domains.map((domain) =>
    `<li style="margin-bottom: 6px;">${esc(domain)}</li>`).join('')}</ul>`;
}

function sslCsrDeysiBodyHtml(domains) {
  return `<div style="${MAIL_FONT}">
<p style="margin: 0 0 12px;"><strong>Estimada Deysi,</strong></p>
<p style="margin: 0 0 8px;">Por favor tu apoyo en proporcionarnos el CSR de los certificados que están próximos a vencer de:</p>
${sslDomainListHtml(domains)}
<p style="margin: 0 0 4px;"><strong>Saludos,</strong></p>
<p style="margin: 0;"><strong>Administrador de Licencias Chinalco.</strong></p>
</div>`;
}

function sslCsrJorgeBodyHtml(domain) {
  return `<div style="${MAIL_FONT}">
<p style="margin: 0 0 12px;"><strong>Estimado Jorge,</strong></p>
<p style="margin: 0 0 12px;">Tu apoyo con la gestión de dicho certificado, <strong>${esc(domain)}</strong>.</p>
<p style="margin: 0 0 4px;"><strong>Saludos,</strong></p>
<p style="margin: 0;"><strong>Administrador de Licencias Chinalco</strong></p>
</div>`;
}

function sslEmisionBodyHtml(domains) {
  return `<div style="${MAIL_FONT}">
<p style="margin: 0 0 12px;"><strong>Estimada Deysi,</strong></p>
<p style="margin: 0 0 8px;">Tu apoyo con la actualización de los certificados,</p>
${sslDomainListHtml(domains)}
<p style="margin: 0 0 12px;">Adjunto certificado.</p>
<p style="margin: 0 0 4px;"><strong>Saludos,</strong></p>
<p style="margin: 0;"><strong>Administrador de Licencias Chinalco.</strong></p>
</div>`;
}

function openSslStageMailDialog(card, stageId) {
  const config = sslStageMailConfig[stageId];
  if (!config) {
    openMailDialog(card);
    return;
  }
  let subject = config.subject;
  let bodyHtml;
  let subtitle;
  if (config.group) {
    const domains = sslStageDomains(stageId, card);
    const count = domains.length;
    subtitle = `${count} certificado${count === 1 ? '' : 's'} en la etapa «${stageById(stageId).n}»`;
    bodyHtml = stageId === 'csr_deysi'
      ? sslCsrDeysiBodyHtml(domains)
      : sslEmisionBodyHtml(domains);
  } else {
    const domain = sslCardDomains(card).join(', ') || certTitle(card);
    subject = config.subject(domain);
    bodyHtml = sslCsrJorgeBodyHtml(domain);
    subtitle = `Certificado: ${domain}`;
  }
  openMailComposer({
    eyebrow: config.eyebrow,
    title: config.heading,
    subtitle,
    to: config.to,
    subject,
    bodyHtml,
    hint: config.hint
  });
}

/* ------------------------------------------------------------------ */
/* Mensaje de seguimiento para Teams                                   */
/* ------------------------------------------------------------------ */
function teamTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'buenos días';
  if (h < 19) return 'buenas tardes';
  return 'buenas noches';
}

function teamFirstName(card, isSsl) {
  if (isSsl) return firstName(card.owner);
  const text = String(card.owner || '').trim();
  if (!text) return '';
  if (text.includes(',')) {
    const [, names] = text.split(',');
    const given = names.trim().split(/\s+/)[0] || '';
    return titleCase(given);
  }
  const parts = text.split(/\s+/).filter(Boolean);
  const allCaps = text === text.toLocaleUpperCase('es');
  return titleCase((allCaps ? parts[parts.length - 1] : parts[0]) || '');
}

function teamMessage(card, isSsl) {
  const nombre = teamFirstName(card, isSsl);
  const saludo = `${nombre ? `Hola ${nombre}` : 'Hola equipo'}, ${teamTimeGreeting()},`;
  const vence = card.expiry ? ` (vence el ${fmtNumeric(card.expiry)})` : '';
  if (isSsl) {
    return `${saludo}

Hace un tiempo te enviamos un correo sobre el próximo vencimiento del certificado SSL ${certTitle(card)}${vence}.

Por favor, confírmanos si se renovará y si se mantienen las mismas características técnicas del certificado. En caso de no renovación, agradecemos confirmarlo respondiendo al correo.

Gracias.`;
  }
  return `${saludo}

Hace un tiempo te enviamos un correo sobre el próximo vencimiento de la licencia de software ${String(card.name || '').trim()}${vence}.

Por favor, confírmanos si se renovará completando y firmando el Formato de Sustento de Necesidad de Licencias. En caso de no renovación, agradecemos confirmarlo respondiendo al correo.

Gracias.`;
}

function openTeamDialog(card) {
  const isSsl = activeFlow === 'ssl';
  const message = teamMessage(card, isSsl);
  const label = isSsl ? certTitle(card) : String(card.name || '').trim();
  const owner = card.owner ? (isSsl ? ownerDisplay(card.owner) : licGreetingName(card.owner)) : 'Sin owner';
  const dialog = $('#dialog');
  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <div class="dlg-eyebrow">MENSAJE PARA TEAMS</div>
        <h2 id="dlg-title">Seguimiento por Teams</h2>
        <p>${esc(label)} · ${esc(owner)}</p>
      </div>
      <button type="button" class="x" data-close aria-label="Cerrar">×</button>
    </div>
    <div class="dlg-body">
      <div class="field">
        <label for="team-text">Mensaje</label>
        <textarea id="team-text" class="team-text" rows="8">${esc(message)}</textarea>
      </div>
    </div>
    <div class="dlg-foot">
      <span class="list-foot">Puedes editar el mensaje antes de copiarlo.</span>
      <div class="right">
        <button type="button" class="btn ghost" data-close>Cerrar</button>
        <button type="button" class="btn primary" id="team-copy">Copiar mensaje</button>
      </div>
    </div>`;
  dialog.classList.add('wide');
  $('#scrim').classList.remove('hidden');
  dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeDialog));
  const area = dialog.querySelector('#team-text');
  area.focus();
  dialog.querySelector('#team-copy').addEventListener('click', async () => {
    const ok = await copyText(area.value);
    showToast(ok ? 'Mensaje copiado' : 'No se pudo copiar; selecciona el mensaje y usa Ctrl+C');
    if (ok) area.focus();
  });
}

/* ------------------------------------------------------------------ */
/* Procedimiento de renovación de licencias de software                */
/* ------------------------------------------------------------------ */
const PROCEDURE_TITLE = 'Renovación de licencias de software';

const PROCEDURE_TEXT = `PROCEDIMIENTO DE RENOVACIÓN DE LICENCIAS DE SOFTWARE

1. Filtrar las licencias próximas a vencer.
   Filtrar las licencias cuya expiración se encuentre dentro de los próximos 60 días. La gestión de la renovación se debe iniciar con al menos 30 días de anticipación.

2. Enviar el aviso de próximo vencimiento al key user.
   Enviar el correo de aviso al key user indicando el nombre del software y la fecha de vencimiento, y adjuntando el Formato de Sustento de Necesidad de Licencias.

3. Recibir el documento firmado y autorizado.
   El key user devuelve el Formato de Sustento firmado y autorizado por el Usuario Solicitante y la Gerencia Solicitante.

4. Solicitar la generación de la SOLPED.
   Comunicar a Alejandra Arias Bustamante para la generación de la SOLPED, adjuntando el documento firmado.

5. Generar la SOLPED y avisar a Sammy Rodríguez.
   Alejandra Arias Bustamante genera la SOLPED en SAP y, una vez aprobada, avisa a Sammy Rodríguez para la continuidad de la cotización.

6. Realizar la cotización y generar la OC.
   Sammy Rodríguez realiza la cotización con el proveedor y se genera la Orden de Compra (OC).

7. Generar conformidad de servicio.
   a. Por medio de un email, coordinar con el proveedor la emisión de la nueva licencia para el periodo, que será adjuntada como evidencia.
   b. Enviar la conformidad a Proyectos TICA, adjuntando la evidencia, para generar la HES.

8. Generar la HES (Hoja de Entrega de Servicios).
   a. Asegurar que el proveedor acuse recibo de confirmación.

9. Presentación de factura de proveedor.
   a. Registro de factura y sustentos en el Portal de Gestión de Pagos Proveedores (MCP).

10. Pago de factura.
    Realizar el seguimiento del pago hasta confirmar la cancelación de la factura y dar por concluida la renovación de la licencia.`;

function openProcedureDialog() {
  const dialog = $('#dialog');
  dialog.innerHTML = `
    <div class="dialog-head">
      <div>
        <div class="dlg-eyebrow">PROCEDIMIENTO</div>
        <h2 id="dlg-title">${esc(PROCEDURE_TITLE)}</h2>
        <p>Documento de texto · listo para copiar y pegar en Word</p>
      </div>
      <button type="button" class="x" data-close aria-label="Cerrar">×</button>
    </div>
    <div class="proc-scroll">
      <div class="proc-sheet" id="proc-sheet">${esc(PROCEDURE_TEXT)}</div>
    </div>
    <div class="dlg-foot">
      <span class="list-foot">Copia el texto y pégalo en un documento de Word.</span>
      <div class="right">
        <button type="button" class="btn ghost" data-close>Cerrar</button>
        <button type="button" class="btn primary" id="proc-copy">Copiar texto</button>
      </div>
    </div>`;
  dialog.classList.add('wide');
  $('#scrim').classList.remove('hidden');
  dialog.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', closeDialog));
  dialog.querySelector('#proc-copy').addEventListener('click', async () => {
    const ok = await copyText(PROCEDURE_TEXT);
    showToast(ok ? 'Procedimiento copiado' : 'No se pudo copiar; selecciona el texto y usa Ctrl+C');
  });
}

/* ------------------------------------------------------------------ */
/* Periodo                                                             */
/* ------------------------------------------------------------------ */
function shiftMonth(delta) {
  let month = state.period.month + delta;
  let year = state.period.year;
  if (month < 1) { month = 12; year -= 1; }
  if (month > 12) { month = 1; year += 1; }
  state.period = { year, month };
  save();
  render();
}

/* ------------------------------------------------------------------ */
/* Exportar / importar                                                 */
/* ------------------------------------------------------------------ */
function exportData() {
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2)],
    { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `flujo-${activeFlow === 'ssl' ? 'certificados-ssl' : 'licencias'}-${today}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Respaldo descargado');
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      const cards = Array.isArray(parsed) ? parsed : parsed.cards;
      if (!Array.isArray(cards)) throw new Error('formato');
      if (!confirm(`Se reemplazarán las ${state.cards.length} ${flowMeta().plural} actuales por ${cards.length}. ¿Continuar?`)) return;
      state.cards = cards;
      if (parsed.period && parsed.period.year && parsed.period.month) state.period = parsed.period;
      normalizeState(state);
      save();
      render();
      showToast('Respaldo importado');
    } catch {
      alert('El archivo no tiene un formato válido de respaldo.');
    }
  };
  reader.readAsText(file);
}

/* ------------------------------------------------------------------ */
/* Cambio de flujo                                                     */
/* ------------------------------------------------------------------ */
function switchFlow(id) {
  if (!FLOWS[id] || id === activeFlow) return;
  activeFlow = id;
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    /* almacenamiento no disponible */
  }
  STAGES = FLOWS[id].stages;
  state = loadState() || { period: { ...SEED_PERIOD }, cards: FLOWS[id].seed() };
  ensureInventoryFlowCards(state, id);
  lastPushed = JSON.stringify(state.cards);
  lastPushedImportVersion = state.inventoryImportVersion;
  remotePrimed = false;
  saveLocalState();
  $('#q').value = '';
  $('#owner-filter').innerHTML = '<option value="">Todos los owners</option>';
  render();
  if (puedeSincronizar()) startSync();
}

/* ------------------------------------------------------------------ */
/* Eventos                                                             */
/* ------------------------------------------------------------------ */
document.querySelectorAll('.flow-tab').forEach((btn) => {
  btn.addEventListener('click', () => switchFlow(btn.dataset.flow));
});
$('#prev-month').addEventListener('click', () => shiftMonth(-1));
$('#next-month').addEventListener('click', () => shiftMonth(1));
$('#today-btn').addEventListener('click', () => {
  state.period = currentPeriod();
  save();
  render();
});
$('#year-select').addEventListener('change', (e) => {
  state.period.year = Number(e.target.value);
  save();
  render();
});
$('#q').addEventListener('input', renderBoard);
$('#owner-filter').addEventListener('change', renderBoard);
$('#new-btn').addEventListener('click', () => openDialog(null));
$('#list-btn').addEventListener('click', openStageList);
$('#proc-btn').addEventListener('click', () => openProcedureDialog());
$('#export-btn').addEventListener('click', exportData);
$('#import-input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) importData(file);
  e.target.value = '';
});
$('#reset-demo').addEventListener('click', () => {
  if (!confirm('Se reemplazarán los datos actuales por el ejemplo inicial. ¿Continuar?')) return;
  state = { period: { ...SEED_PERIOD }, cards: flowMeta().seed() };
  save();
  render();
  showToast(activeFlow === 'ssl' ? 'Certificados restablecidos' : 'Datos de ejemplo restaurados');
});
$('#scrim').addEventListener('click', (e) => {
  if (e.target === $('#scrim')) closeDialog();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDialog();
});

/* ------------------------------------------------------------------ */
/* Estado del guardado                                                 */
/* ------------------------------------------------------------------ */
const SYNC_UI = {
  local:      ['local',      'Solo este equipo',   'Los datos se guardan en este navegador.'],
  connecting: ['connecting', 'Conectando…',        'Conectando con el almacenamiento compartido…'],
  saving:     ['saving',     'Guardando…',         'Guardando los cambios en línea…'],
  live:       ['live',       'Guardado en línea',  'Los datos se comparten con todo el equipo.'],
  error:      ['error',      'Modo local',         'Sin conexión: los cambios quedan en este navegador.']
};

function renderSyncStatus(state, text) {
  const pill = $('#sync-state');
  const hint = $('#hint-store');
  const row = SYNC_UI[state] || SYNC_UI.local;
  if (pill) {
    pill.dataset.state = state;
    const label = pill.querySelector('span');
    if (label) label.textContent = text || row[1];
    pill.title = text || row[1];
  }
  if (hint) hint.textContent = row[2];
}

function startSync() {
  if (!window.LicenseSync) return;
  window.LicenseSync.start(activeFlow, {
    getLocal: () => state.cards,
    getImportVersion: () => state.inventoryImportVersion,
    applyRemote: applyRemoteCards
  });
}

if (window.LicenseSync) window.LicenseSync.onStatus(renderSyncStatus);
render();

function puedeSincronizar() {
  return !window.Acceso || window.Acceso.estaAutorizado();
}

if (puedeSincronizar()) startSync();
document.addEventListener('acceso:ok', startSync);
