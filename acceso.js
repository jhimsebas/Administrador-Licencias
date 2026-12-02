'use strict';

/* ------------------------------------------------------------------ */
/* Acceso a la aplicación                                              */
/* ------------------------------------------------------------------ */
/* Cambia "codigo" por el que quieras usar. Todos ingresan el mismo    */
/* código, sin contraseña.                                             */
/*                                                                     */
/* Importante: es una barrera de entrada, no seguridad real. El código */
/* está en este archivo (público) y la base de datos sigue siendo      */
/* accesible para quien conozca el proyecto. Para protección real se   */
/* necesita Firebase Authentication (correo y contraseña).             */
window.ACCESO_TICA = {
  codigo: 'TICA2026',
  nombre: 'Administrador',
  permitirRecordar: true
};

(function () {
  const cfg = window.ACCESO_TICA || {};
  const KEY = 'chinalco-acceso';
  const CODIGO = String(cfg.codigo || 'TICA2026').trim();

  function leer(clave) {
    try {
      return sessionStorage.getItem(clave) || localStorage.getItem(clave) || '';
    } catch (_) {
      return '';
    }
  }

  function autorizado() {
    return leer(KEY) === 'ok';
  }

  function guardar(recordar) {
    try {
      const store = recordar ? localStorage : sessionStorage;
      const otro = recordar ? sessionStorage : localStorage;
      store.setItem(KEY, 'ok');
      otro.removeItem(KEY);
    } catch (_) {
      /* almacenamiento no disponible */
    }
  }

  function limpiar() {
    try {
      [localStorage, sessionStorage].forEach((store) => {
        store.removeItem(KEY);
      });
    } catch (_) {
      /* almacenamiento no disponible */
    }
  }

  function pintarUsuario() {
    const etiqueta = document.querySelector('#user-name');
    const salir = document.querySelector('#logout-btn');
    if (etiqueta) etiqueta.textContent = cfg.nombre || 'Administrador';
    if (salir) salir.hidden = false;
  }

  function montar() {
    const wrap = document.createElement('div');
    wrap.className = 'acceso';
    wrap.id = 'acceso';
    wrap.innerHTML = `
      <form class="acceso-card" id="acceso-form">
        <div class="acceso-brand">
          <span class="brand-mark">C</span>
          <span class="acceso-brand-text"><b>CHINALCO</b><small>TECNOLOGÍA · TICA</small></span>
        </div>
        <h1>Gestión de licencias</h1>
        <p>Ingresa tu usuario o código para entrar al tablero.</p>
        <label for="acceso-user">Usuario o código</label>
        <input id="acceso-user" name="usuario" autocomplete="username" required
               maxlength="60" placeholder="Escribe el código de acceso" />
        <label class="acceso-check">
          <input type="checkbox" id="acceso-remember" ${cfg.permitirRecordar === false ? 'disabled' : 'checked'} />
          Mantener la sesión en este equipo
        </label>
        <p class="acceso-error" id="acceso-error" role="alert" hidden>Usuario o código incorrecto.</p>
        <button type="submit" class="btn primary">Ingresar</button>
      </form>`;
    document.body.appendChild(wrap);

    const form = wrap.querySelector('#acceso-form');
    const input = wrap.querySelector('#acceso-user');
    const error = wrap.querySelector('#acceso-error');
    const remember = wrap.querySelector('#acceso-remember');
    input.focus();

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const valor = input.value.trim();
      if (valor && valor.toLowerCase() === CODIGO.toLowerCase()) {
        guardar(Boolean(remember && remember.checked));
        wrap.remove();
        pintarUsuario();
        document.dispatchEvent(new CustomEvent('acceso:ok'));
        return;
      }
      error.hidden = false;
      input.select();
    });
  }

  function iniciar() {
    if (autorizado()) {
      pintarUsuario();
      return;
    }
    montar();
  }

  const salir = document.querySelector('#logout-btn');
  if (salir) {
    salir.addEventListener('click', () => {
      limpiar();
      location.reload();
    });
  }

  window.Acceso = {
    estaAutorizado: autorizado,
    salir() {
      limpiar();
      location.reload();
    }
  };

  iniciar();
})();
