const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
// Railway define RAILWAY_VOLUME_MOUNT_PATH al conectar un volumen.
const DATA_DIR = process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, 'data');
const META = path.join(DATA_DIR, 'invitacion.json');
const MAX_MB = 15;

// Invitación incluida en el repositorio: se muestra mientras no se suba otra en /admin.
const DEFAULT_DIR = path.join(__dirname, 'invitacion');
const DEFAULT_META = {
  title: 'IBM Quantum Developer Conference 2026',
  message: 'Correo de aceptación de César Valencia.\nChicago, Estados Unidos, del 11 al 13 de noviembre de 2026.',
  file: 'ibm_quantum.pdf',
  type: 'application/pdf',
  bundled: true,
};

// Animación que llegó adjunta al correo de aceptación.
const GIF_FILE = 'QDC26_Accepted.gif';
const GIF_HTML = '<img class="anim" src="/aceptado.gif" width="1920" height="1080" alt="Animación de IBM: QDC[26] Accepted, 11 al 13 de noviembre de 2026, Chicago, Illinois">';

// Artículo enviado para la selección; acompaña a la invitación incluida.
const ARTICLE_FILE = 'q2-wh-quantum.pdf';
const ARTICLE_HTML = `<section>
<h2>Artículo enviado para la selección</h2>
<p class="paper" lang="en">Q²-WH: A Quantum-Native Wave-Harmony Optimizer with Kuramoto Entanglement for NISQ Devices</p>
<p class="msg">Q²-WH es la versión cuántica nativa de Q-WH (Quantum-Waves Harmony), el optimizador inventado por César Valencia e inspirado en la resonancia de los diapasones. El artículo incluye su ejecución en ibm_fez, un procesador cuántico real de IBM.</p>
<a class="btn" href="/articulo.pdf" target="_blank" rel="noopener">Abrir el artículo</a>
<iframe src="/articulo.pdf" title="Artículo Q²-WH" loading="lazy"></iframe>
</section>`;

fs.mkdirSync(DATA_DIR, { recursive: true });

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
  });
  next();
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024, files: 1, fields: 5 },
});

// El tipo se decide por el contenido del archivo, no por su nombre.
function detectType(b) {
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (b.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg';
  if (b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function readMeta() {
  try { return JSON.parse(fs.readFileSync(META, 'utf8')); } catch { return DEFAULT_META; }
}

function passwordOk(given) {
  if (!ADMIN_PASSWORD) return false;
  const h = (s) => crypto.createHash('sha256').update(String(s)).digest();
  return crypto.timingSafeEqual(h(given || ''), h(ADMIN_PASSWORD));
}

// Máximo 10 contraseñas erróneas por IP cada 15 minutos.
const fails = new Map();
const WINDOW = 15 * 60 * 1000;
setInterval(() => {
  for (const [ip, f] of fails) if (Date.now() - f.start > WINDOW) fails.delete(ip);
}, WINDOW).unref();
const blocked = (ip) => {
  const f = fails.get(ip);
  return !!f && Date.now() - f.start < WINDOW && f.count >= 10;
};
function addFail(ip) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.start > WINDOW) fails.set(ip, { start: Date.now(), count: 1 });
  else f.count += 1;
}

const page = (title, body) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:#f3f5f4;color:#1d2b28;font:17px/1.55 system-ui,sans-serif}
main{max-width:860px;margin:0 auto;padding:40px 20px 56px}
h1{font:600 clamp(28px,5vw,42px)/1.15 Georgia,serif;margin:0 0 12px;text-wrap:balance}
.msg{white-space:pre-line;margin:0 0 24px;max-width:65ch}
img.inv{display:block;width:100%;height:auto;border-radius:6px;box-shadow:0 2px 16px #1d2b2822}
iframe{display:block;width:100%;height:80vh;border:1px solid #cbd5d1;border-radius:6px;background:#fff}
.btn,button{display:inline-block;margin:0 0 20px;padding:12px 20px;border:0;border-radius:6px;background:#1f5c4d;color:#fff;font:600 16px system-ui,sans-serif;text-decoration:none;cursor:pointer}
.anim{display:block;width:100%;height:auto;margin:0 0 24px;border-radius:6px;background:#000}
section{margin-top:56px;padding-top:40px;border-top:1px solid #cbd5d1}
h2{font:600 clamp(23px,4vw,31px)/1.2 Georgia,serif;margin:0 0 12px}
.paper{font-weight:600;margin:0 0 10px;max-width:65ch}
form{display:grid;gap:18px;max-width:480px}
label{display:grid;gap:6px;font-weight:600}
input,textarea{width:100%;padding:11px;border:1px solid #9fb0aa;border-radius:6px;background:#fff;font:16px system-ui,sans-serif}
small{font-weight:400;color:#50625d}
.error{padding:12px 14px;border-radius:6px;background:#fbe6e3;color:#8a2317;max-width:480px}
:focus-visible{outline:3px solid #d79a2b;outline-offset:2px}
</style></head><body><main>${body}</main></body></html>`;

function adminPage(error) {
  const m = readMeta();
  const warn = !ADMIN_PASSWORD ? 'Falta definir la variable ADMIN_PASSWORD. No se puede subir nada hasta entonces.' : error;
  return page('Cambiar invitación', `
<h1>Cambiar la invitación</h1>
${warn ? `<p class="error" role="alert">${esc(warn)}</p>` : ''}
<form method="post" action="/admin" enctype="multipart/form-data">
<label>Título<input name="title" maxlength="120" required value="${esc(m.title)}"></label>
<label>Mensaje (opcional)<textarea name="message" rows="4" maxlength="1500">${esc(m.message)}</textarea></label>
<label>Archivo<input type="file" name="file" required accept=".pdf,.png,.jpg,.jpeg,.webp">
<small>PDF, PNG, JPG o WebP, hasta ${MAX_MB} MB. Reemplaza al archivo actual.</small></label>
<label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>
<button>Publicar invitación</button>
</form>`);
}

app.get('/', (req, res) => {
  const m = readMeta();
  const url = `/archivo/${m.file}`;
  const view = m.type === 'application/pdf'
    ? `<a class="btn" href="${url}" target="_blank" rel="noopener">Abrir la invitación</a><iframe src="${url}" title="${esc(m.title)}"></iframe>`
    : `<img class="inv" src="${url}" alt="${esc(m.title)}">`;
  res.send(page(m.title, `<h1>${esc(m.title)}</h1>${m.message ? `<p class="msg">${esc(m.message)}</p>` : ''}${m.bundled ? GIF_HTML : ''}${view}${m.bundled ? ARTICLE_HTML : ''}`));
});

app.get('/archivo/:name', (req, res) => {
  const m = readMeta();
  if (req.params.name !== m.file) return res.status(404).send('No encontrado');
  res.type(m.type);
  res.sendFile(m.file, { root: m.bundled ? DEFAULT_DIR : DATA_DIR });
});

app.get('/aceptado.gif', (req, res) => res.sendFile(GIF_FILE, { root: DEFAULT_DIR }));
app.get('/articulo.pdf', (req, res) => res.sendFile(ARTICLE_FILE, { root: DEFAULT_DIR }));

app.get('/salud', (req, res) => res.send('ok'));
app.get('/admin', (req, res) => res.send(adminPage()));

app.post('/admin', (req, res, next) => {
  if (blocked(req.ip)) return res.status(429).send(adminPage('Demasiados intentos. Espera 15 minutos.'));
  next();
}, upload.single('file'), (req, res) => {
  if (!passwordOk(req.body.password)) {
    addFail(req.ip);
    return res.status(401).send(adminPage('La contraseña no es correcta.'));
  }
  const type = req.file && detectType(req.file.buffer);
  if (!type) return res.status(400).send(adminPage('El archivo debe ser PDF, PNG, JPG o WebP.'));

  const old = readMeta();
  const file = crypto.randomUUID();
  fs.writeFileSync(path.join(DATA_DIR, file), req.file.buffer);
  const meta = {
    title: String(req.body.title || 'Invitación').trim().slice(0, 120) || 'Invitación',
    message: String(req.body.message || '').trim().slice(0, 1500),
    file, type,
  };
  fs.writeFileSync(`${META}.tmp`, JSON.stringify(meta));
  fs.renameSync(`${META}.tmp`, META);
  if (!old.bundled) fs.rmSync(path.join(DATA_DIR, old.file), { force: true });
  res.redirect(303, '/');
});

app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).send(adminPage(`El archivo supera los ${MAX_MB} MB.`));
  console.error(err);
  res.status(err instanceof multer.MulterError ? 400 : 500).send(adminPage('No se pudo subir el archivo. Inténtalo de nuevo.'));
});

app.listen(PORT, '0.0.0.0', () => console.log(`Sitio en el puerto ${PORT}; datos en ${DATA_DIR}`));
