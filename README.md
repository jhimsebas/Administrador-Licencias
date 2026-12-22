# Administrador de Licencias · TICA Chinalco

Prototipo web para controlar el avance de las renovaciones de licencias de software y certificados SSL.

## Páginas

- **`flujo.html`** — Tablero Kanban por etapas (página principal; `index.html` redirige aquí).
  - Dos flujos independientes, con datos y etapas propias: **Licencias software** y **Certificados SSL**.
  - Licencias: 13 etapas (inicio → correo de aviso → documento firmado → generar Solped → SOLPED aprobada → cotización → OC/OS → generar conformidad → certificado de licencia → confirmación de instalación → conformidad firmada → HES → factura).
  - Certificados SSL: 8 etapas (inicio → correo de aviso → confirmación de renovación → pedir CSR a Deysi → mandar CSR a Jorge Escalante - VLATAM → renovación de certificado por Jorge → emisión de certificado → instalación en servidor). Los respaldos antiguos con las etapas `precio` / `pago` se migran automáticamente a las nuevas etapas.
  - Encabezado por año y mes, arrastrar y soltar tarjetas, botones ‹ › para avanzar/retroceder y edición completa desde el detalle.
  - Alta de licencias o certificados en cualquier etapa, filtros por texto y owner, exportación/importación JSON y restauración de datos.
  - Botón **Listado**: muestra cada software/certificado del mes con su etapa actual, el paso siguiente y la fecha de vencimiento.
  - Botón **Procedimiento** (solo en Licencias software): abre una hoja de texto con el procedimiento de renovación de licencias en 10 pasos, listo para copiar y pegar en Word. El texto está en `PROCEDURE_TEXT` dentro de `flujo.js`.
  - En las tarjetas que están en la etapa **Inicio** (certificados SSL y licencias), el botón **✉** redacta el correo de aviso. Trae el **asunto** listo para copiar y el texto con formato (negritas y viñetas) que se conserva al pegar en Outlook o Gmail:
    - Certificados SSL: `Aviso de próximo vencimiento y gestión de renovación de certificado - <certificado>`, con el nombre del certificado, la fecha de vencimiento y el primer nombre del owner.
    - Licencias: `Aviso de próximo vencimiento y gestión de renovación de licencia – <software>`, con el nombre del software, la fecha de vencimiento y el nombre del owner (p. ej. `ROSALES REYES ANA` → `Estimada Ana Rosales`).
  - En las tarjetas que están en la etapa **Correo de aviso** (certificados SSL y licencias), el botón de burbuja redacta un mensaje breve listo para copiar y enviar por **Microsoft Teams**: saluda al owner por su nombre con el saludo según la hora, indica el software o certificado y su fecha de vencimiento, y pide confirmar la renovación o su no renovación. El texto se puede editar antes de copiarlo.
  - En el flujo de **Certificados SSL**, las tarjetas de las etapas **Pedir CSR a Deysi**, **Mandar CSR a Jorge Escalante - VLATAM** y **Emisión de certificado** muestran el botón **✉** con un correo listo (destinatario, asunto y texto editable, con botones para copiar cada parte):
    - **Pedir CSR a Deysi**: asunto `Solicitud de CSR de certificados SSL próximos a vencer`; el cuerpo lista dinámicamente los dominios de todos los certificados que están en esa etapa y pide el CSR a Deysi.
    - **Mandar CSR a Jorge Escalante - VLATAM**: destinatario `jorge@v-latam.com`, asunto `Envío de CSR para renovación de certificado - <dominio>` y cuerpo referido al certificado de la tarjeta.
    - **Emisión de certificado**: asunto `Actualización de certificados SSL`; el cuerpo lista dinámicamente los dominios de todos los certificados que están en esa etapa, indica que se adjunta el certificado y solicita el apoyo de Deysi para la actualización.
  - El CSS y los JS se cargan con un parámetro de versión (`?v=fecha`) para que una publicación nueva no se vea con archivos viejos en caché.
- **`inventario.html`** — Reporte consolidado conectado a la base compartida (referencia tipo Power BI).
  - KPIs (total, activas, por vencer ≤ 30 / 31–90 días, vencidas y precio ME), semáforo de vencimientos en dona, vencimientos por mes, distribución por etapa del requerimiento y áreas con más licencias.
  - Tabla de 368 licencias consolidadas (una fila por `inLicencia`, con todos sus key users/áreas), búsqueda sin tildes, filtros por estado, etapa, criticidad, área, tipo y semáforo, orden por columna, paginación, ficha de detalle al hacer clic y exportación a CSV.
  - La ficha de detalle es **editable**: pulsa **Editar** para modificar nombre, estado, etapa del requerimiento, criticidad, tipo de licencia/adquisición/asignación/desarrollo, código de inventario, cantidad, precios ME/MN, proveedor y fabricante (con sus países), fechas de activación/vencimiento, el check **No requiere renovación** y los key users/áreas (agregar o quitar filas). Guarda en una transacción sobre `boards/inventario` y solo envía los campos modificados. Si hay cambios sin guardar, cancelar o cerrar pide confirmación; mientras editas, las actualizaciones en vivo no pisan el formulario.
  - Al guardar desde el inventario, los campos modificados se replican a las tarjetas vinculadas de `boards/software` o `boards/ssl` (nombre, vencimiento, proveedor, fabricante, código de inventario, cantidad, tipo de licencia, tipo de asignación, criticidad, estado, precios, activación y key user/área según corresponda) y se agrega un evento al historial de la tarjeta. En tarjetas vinculadas a varias licencias (`inventoryIds` con más de un id) no se envían nombre, cantidad ni precios porque son valores agregados.
  - Los datos viven en **Firestore (`boards/inventario`)** y la página se suscribe en tiempo real: si otra persona edita una tarjeta en el tablero o una licencia desde el inventario, ambos lados se actualizan solos (con respaldo local en `localStorage` si se cae la conexión).
  - Las tarjetas de software del tablero quedan vinculadas a su licencia del inventario (`inventoryId`). Al guardar una tarjeta se replican al inventario los campos editados: key user/área, nombre, vencimiento, proveedor, fabricante, código de inventario, cantidad, tipo de licencia, tipo de asignación, criticidad, estado, precios y fecha de activación. En licencias con varios key users se actualiza solo el que corresponde a la tarjeta y se conservan los demás.
  - Los certificados SSL también replican al inventario sus campos editados (vencimiento, responsable/área, proveedor, criticidad y nombre), de modo que la fecha de vencimiento del inventario se mantiene sincronizada con el tablero.
  - Ya no depende del CSV ni de un archivo estático. El CSV solo se usó para la carga inicial y, si alguna vez se necesita reemplazar todo el inventario desde una exportación de SQL, está `tools/generar_inventario.py` (ver más abajo). Las fechas placeholder de la BD (1900, 2050, 2099, 2100) se muestran como “Sin fecha / perpetua”. Las licencias con tipo `Perpetua` (o marcadas con `noRenovar: true` / `perpetua: true` en Firestore) se tratan como sin vencimiento: no salen en “Por vencer”, “Vencidas”, el gráfico de vencimientos ni las alertas. El check **No requiere renovación** de la ficha escribe `noRenovar: true`; al desmarcarlo se quitan `noRenovar` y `perpetua` (si el tipo sigue siendo `Perpetua`, prevalece la regla del tipo).
- **`seguimiento.html`** — Vista de seguimiento en tabla (referencia anterior).
- **`server.js`** — Servidor Node/Express opcional y endpoint de diagnóstico `/api/sql-check`.

## Acceso a la aplicación

Al abrir el tablero aparece una pantalla de ingreso. Se entra con un **código único**, sin contraseña:

- Código actual: **`TICA2026`**
- Se puede cambiar en `acceso.js` (`codigo` y `nombre`).
- Opción “Mantener la sesión en este equipo”: guarda el acceso en ese navegador; si se desmarca, se pide de nuevo al cerrar la pestaña.
- El botón **Salir** del encabezado borra el acceso y vuelve a la pantalla de ingreso.

> Es una barrera de entrada, no seguridad real: el código está en `acceso.js` (repositorio público) y la base Firestore sigue siendo accesible para quien conozca el proyecto. Para restringir de verdad hace falta Firebase Authentication (correo y contraseña) y reglas que exijan `request.auth != null`.

## Guardado de datos

Hay dos modos, y la app funciona igual en ambos:

| Modo | Cuándo | Dónde se guarda |
|---|---|---|
| **Local** | `sync-config.js` está en `null` | `localStorage` del navegador (solo ese equipo) |
| **Compartido** | `sync-config.js` tiene la configuración de Firebase | Firestore (todas las computadoras ven lo mismo) |

En el encabezado aparece el estado: *Solo este equipo*, *Conectando…*, *Guardando…* o *Guardado en línea*. Si se cae la conexión, los cambios se guardan en el navegador y se mantienen al volver.

Detalles del modo compartido:

- Las **tarjetas** (licencias y certificados) se comparten entre todos.
- El **inventario consolidado** también se comparte: vive en el documento `boards/inventario` y se actualiza tanto al guardar tarjetas en los tableros como al editar una licencia desde la ficha del inventario. En este último caso la transacción lee el inventario y ambos tableros antes de escribir, actualiza la licencia y empuja los campos modificados a las tarjetas vinculadas.
- El **mes que estás viendo** es personal de cada navegador: no cambia la vista de los demás.
- Se guarda un documento por flujo (`boards/software`, `boards/ssl`) y uno para el inventario (`boards/inventario`) en Firestore.
- Si dos personas editan al mismo tiempo: las ediciones de la ficha del inventario usan una transacción (si el documento cambió, Firestore reintenta con los datos más recientes); en los tableros gana la última escritura. Para un equipo pequeño es suficiente; si se necesita más control se puede pasar a un documento por licencia.
- Límite práctico del documento: 1 MB de Firestore. Con el historial recortado a 40 eventos por tarjeta y las 368 licencias actuales (~370 KB en `boards/inventario`) hay margen; si el inventario crece mucho convendría dividirlo en subcolecciones.

### Inventario: carga inicial o reemplazo desde SQL

La operación normal ya no usa CSV: las ediciones del tablero se guardan directo en Firestore y se reflejan en `inventario.html`. Solo para una carga inicial (o si se quiere reemplazar todo el snapshot con una exportación nueva de SSMS) existe `tools/generar_inventario.py`:

```bash
# Solo genera un JSON de respaldo, sin tocar Firestore
python tools/generar_inventario.py Dashboard/licencias.csv --output inventario.json

# Sube/reemplaza boards/inventario en Firestore (lee apiKey/projectId de sync-config.js)
python tools/generar_inventario.py Dashboard/licencias.csv
python tools/generar_inventario.py Dashboard/licencias.csv --force
```

Sin `--force` el script se niega a reemplazar un `boards/inventario` existente para no borrar las ediciones hechas desde el tablero. Con `--force` el inventario completo vuelve a quedar como el CSV (incluidos los dueños/áreas que el CSV traiga); las tarjetas del tablero conservan su vínculo `inventoryId`.

## Activar el guardado compartido (gratis, ~5 minutos)

1. Entra a <https://console.firebase.google.com> y crea un proyecto (puedes desactivar Google Analytics).
2. En el menú, **Compilación → Firestore Database → Crear base de datos**. Elige modo producción y una ubicación (por ejemplo `southamerica-east1`).
3. Pestaña **Reglas**, pega esto y publica:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /boards/{flow} {
         allow read, write: if true;
       }
     }
   }
   ```

4. Ve a **Configuración del proyecto (⚙) → General → Tus apps → Web `</>`**, registra la app y copia el objeto `firebaseConfig`.
5. Pega ese objeto en `sync-config.js`:

   ```js
   window.LICENSE_SYNC_CONFIG = {
     apiKey: "AIza...",
     authDomain: "mi-proyecto.firebaseapp.com",
     projectId: "mi-proyecto",
     storageBucket: "mi-proyecto.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcdef"
   };
   ```

6. Publica de nuevo la web. La primera vez se sube lo que tengas en el navegador y desde ahí todos ven lo mismo.

> Las claves de Firebase son públicas por diseño (van en el navegador). La seguridad la dan las reglas. Con `allow write: if true` cualquiera que conozca el proyecto puede editar: sirve para un prototipo interno. Antes de usarlo con datos sensibles conviene activar Firebase Auth (correo/contraseña) y exigir sesión en las reglas.

### Plan gratuito

Firestore incluye 50 000 lecturas y 20 000 escrituras por día, más 1 GiB de almacenamiento. Cada cambio en el tablero es 1 escritura y cada apertura de la página es 1 lectura por flujo. Para ~200 licencias y un equipo pequeño sobra.

## Publicar gratis en GitHub Pages

1. Crea un repositorio (puede ser público) y sube el proyecto:

   ```bash
   git init
   git add .
   git commit -m "Tablero de licencias TICA"
   git branch -M main
   git remote add origin https://github.com/USUARIO/REPO.git
   git push -u origin main
   ```

2. En GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
3. En 1–2 minutos queda en `https://USUARIO.github.io/REPO/` (abre `index.html`, que redirige a `flujo.html`).
4. Cada `git push` actualiza el sitio.

Notas:

- GitHub Pages solo sirve archivos estáticos: `server.js` y `/api/*` **no** se ejecutan ahí. Para el tablero no hace falta: el guardado compartido va directo a Firestore.
- Si el repositorio es privado, GitHub Pages requiere un plan pago. Alternativas gratis con repo privado: Netlify o Cloudflare Pages (arrastras la carpeta, sin backend).
- El repositorio público muestra el código y los datos de ejemplo que están en `flujo.js`. No pongas información confidencial en los datos iniciales.

## Ejecutar localmente

```bash
npm install
npm start
```

Abrir `http://localhost:8080/flujo.html`.

## Despliegue en Azure App Service

Subir al App Service, además de los archivos existentes:

- `server.js` (incluye las rutas de la nueva página y de `sync.js`)
- `flujo.html`, `flujo.css`, `flujo.js`
- `inventario.html`, `inventario.css`, `inventario.js`
- `acceso.js`, `sync.js` y `sync-config.js`
- `index.html`, `seguimiento.html` y `styles.css`

El App Service usa Node 24 LTS y `npm start`.
