# Repository guidance

## Project summary

- This is a Spanish-language, browser-first license and SSL certificate management app for TICA Chinalco.
- The primary app is a set of static HTML/CSS/vanilla JavaScript pages. Node/Express in `server.js` is an optional host and diagnostics service; static deployment (for example GitHub Pages) does not run the Node endpoint.
- Shared data is optional: `sync-config.js` enables Firebase Firestore, while a `null` configuration falls back to `localStorage`.

## Commands

- Install dependencies: `npm install`
- Run the app locally: `npm start`, then open `http://localhost:8080/flujo.html`
- Health check with the local server: `http://localhost:8080/api/health`
- SQL diagnostics requires server environment variables and a matching diagnostics key:
  - `SQL_DIAGNOSTICS_KEY`
  - `SQL_SERVER`
  - `SQL_DATABASE`
  - `SQL_USER`
  - `SQL_PASSWORD`
  - Optional: `SQL_PORT`, `SQL_ENCRYPT`, `SQL_TRUST_SERVER_CERTIFICATE`
- Generate a JSON inventory snapshot without writing to Firestore:
  `python tools/generar_inventario.py Dashboard/licencias.csv --output inventario.json`
- Load or replace `boards/inventario` in Firestore:
  `python tools/generar_inventario.py Dashboard/licencias.csv --force`
- Run the Python unit tests: `python -m unittest discover -s tests -v`
- Run one Python test: `python -m unittest tests.test_generar_inventario.InventoryImportTests.test_build_consolidates_licenses_and_deduplicates_owners -v`
- Check JavaScript syntax: `node --check <file.js>` (the GitHub Actions workflow checks all app scripts).
- There is no lint script or build step in `package.json`; browser changes still need manual verification in the affected page.

## Architecture and data flow

- `index.html` redirects to `flujo.html`.
- `flujo.html` / `flujo.js` / `flujo.css` implement the Kanban board for software licenses and SSL certificates.
  - Software stages are defined in `SOFTWARE_STAGES`; SSL stages are defined in `SSL_STAGES`.
  - Each flow has separate local storage and Firestore documents: `boards/software` and `boards/ssl`.
- `inventario.html` / `inventario.js` / `inventario.css` implement the consolidated inventory report and editable license detail view.
  - Inventory data is stored at `boards/inventario`.
  - Inventory edits and board edits synchronize through `LicenseSync` in `sync.js`.
- `seguimiento.html` / `app.js` / `styles.css` are the legacy table-oriented tracking page.
- `acceso.js` implements the shared-code entry screen using `chinalco-acceso` in `localStorage` or `sessionStorage`; it is not authentication.
- `sync.js` dynamically loads Firebase SDK modules and exposes shared behavior through `window.LicenseSync`.
- `server.js` mainly serves static files and exposes `/api/health` and `/api/sql-check`; SQL is diagnostic-only and is not the normal inventory data source.
- `tools/generar_inventario.py` converts the SQL export CSV into a consolidated inventory and optionally uploads it through the Firestore REST API.

## State and synchronization conventions

- Keep card data mirrored in both browser storage and Firestore behavior:
  - Software local key: `chinalco-flujo-licencias-v5`
  - SSL local key: `chinalco-flujo-ssl-v2`
  - Active-flow preference: `chinalco-flujo-activo`
  - Inventory cache: `chinalco-inventario-v1`
- Do not assume Firestore is available. Preserve the local fallback and offline behavior already handled by `sync.js`.
- Preserve last-write behavior for board cards and transaction-based behavior for inventory edits.
- When changing fields shared by cards and inventory, update the bidirectional mapping in `sync.js` rather than editing only one page. Linked cards use `inventoryId`.
- Inventory licenses are consolidated by `inLicencia`; one license may have multiple `owners` entries containing `name` and `area`.
- Cards linked to multiple inventory records may use aggregated fields; do not add logic that writes card-specific name, quantity, or prices to those cards.
- Treat perpetual licenses and `noRenovar: true` / `perpetua: true` records as without a renewal deadline.
- Preserve placeholder SQL dates such as 1900, 2050, 2099, and 2100 as “Sin fecha / perpetua” in inventory UI.

## Page and implementation conventions

- Pages and scripts use Spanish UI text and Spanish domain terminology. Follow the existing naming style and user-facing language.
- The HTML pages cache-bust CSS and JS by appending `?v=` calculated from `document.lastModified`; preserve this pattern when adding new assets or changing script load lists.
- Browser code uses plain JavaScript IIFEs or top-level strict mode, with no framework or bundler.
- DOM rendering is generally based on template strings and direct element queries. Reuse existing helper functions for formatting, dialogs, toasts, and state updates.
- Keep card histories bounded; the board convention retains at most 40 events per card.
- Dates used in data objects are generally ISO or `YYYY-MM` strings. Format display dates through existing helpers rather than introducing a separate date format.
- The public Firebase configuration is not a secret. Never add service credentials or SQL passwords to browser files.
