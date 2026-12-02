const path = require('node:path');
const express = require('express');
const sql = require('mssql');

const app = express();
const port = Number(process.env.PORT || 8080);

app.disable('x-powered-by');
app.get('/', (_req, res) => res.redirect('/flujo.html'));
app.get('/index.html', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/seguimiento', (_req, res) => res.sendFile(path.join(__dirname, 'seguimiento.html')));
app.get('/seguimiento.html', (_req, res) => res.sendFile(path.join(__dirname, 'seguimiento.html')));
app.get('/styles.css', (_req, res) => res.sendFile(path.join(__dirname, 'styles.css')));
app.get('/app.js', (_req, res) => res.sendFile(path.join(__dirname, 'app.js')));
app.get('/flujo', (_req, res) => res.sendFile(path.join(__dirname, 'flujo.html')));
app.get('/flujo.html', (_req, res) => res.sendFile(path.join(__dirname, 'flujo.html')));
app.get('/flujo.css', (_req, res) => res.sendFile(path.join(__dirname, 'flujo.css')));
app.get('/flujo.js', (_req, res) => res.sendFile(path.join(__dirname, 'flujo.js')));
app.get('/acceso.js', (_req, res) => res.sendFile(path.join(__dirname, 'acceso.js')));
app.get('/sync.js', (_req, res) => res.sendFile(path.join(__dirname, 'sync.js')));
app.get('/sync-config.js', (_req, res) => res.sendFile(path.join(__dirname, 'sync-config.js')));
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'chinalco-license-tracker' });
});

app.get('/api/sql-check', async (req, res) => {
  const expectedKey = process.env.SQL_DIAGNOSTICS_KEY;
  if (!expectedKey) {
    return res.status(503).json({ ok: false, error: 'Diagnóstico SQL no habilitado.' });
  }
  if (req.get('x-diagnostics-key') !== expectedKey) {
    return res.status(401).json({ ok: false, error: 'No autorizado.' });
  }

  const { SQL_SERVER, SQL_DATABASE, SQL_USER, SQL_PASSWORD } = process.env;
  if (![SQL_SERVER, SQL_DATABASE, SQL_USER, SQL_PASSWORD].every(Boolean)) {
    return res.status(503).json({ ok: false, error: 'Falta configurar la conexión SQL en el App Service.' });
  }

  let pool;
  try {
    pool = await new sql.ConnectionPool({
      server: SQL_SERVER,
      database: SQL_DATABASE,
      user: SQL_USER,
      password: SQL_PASSWORD,
      port: Number(process.env.SQL_PORT || 1433),
      connectionTimeout: 8000,
      requestTimeout: 8000,
      options: {
        encrypt: process.env.SQL_ENCRYPT !== 'false',
        trustServerCertificate: process.env.SQL_TRUST_SERVER_CERTIFICATE === 'true'
      }
    }).connect();

    const result = await pool.request().query(`
      SELECT
        DB_NAME() AS databaseName,
        HAS_PERMS_BY_NAME('dbo.LILicencia', 'OBJECT', 'SELECT') AS canReadLicenses,
        HAS_PERMS_BY_NAME('dbo.LILicencia', 'OBJECT', 'UPDATE') AS canUpdateLicenses,
        HAS_PERMS_BY_NAME('dbo.LISoftware', 'OBJECT', 'SELECT') AS canReadSoftware
    `);
    const row = result.recordset[0];
    res.json({
      ok: true,
      database: row.databaseName,
      permissions: {
        readLicenses: row.canReadLicenses === 1,
        updateLicenses: row.canUpdateLicenses === 1,
        readSoftware: row.canReadSoftware === 1
      }
    });
  } catch (error) {
    // Do not return connection details, hostnames, usernames, or credentials to the client.
    console.error('SQL connectivity check failed:', error.code || error.name || 'unknown error');
    res.status(502).json({ ok: false, error: 'No se pudo conectar a SQL desde el App Service.' });
  } finally {
    if (pool) await pool.close().catch(() => {});
  }
});

app.use((_req, res) => res.status(404).json({ error: 'No encontrado.' }));

app.listen(port, '0.0.0.0', () => {
  console.log(`License tracker listening on port ${port}`);
});
