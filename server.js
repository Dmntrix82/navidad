// Servidor local de desarrollo: sirve /public y la API /api/rsvp
const http = require('http');
const fs = require('fs');
const path = require('path');
const rsvp = require('./lib/rsvp');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  let { pathname } = new URL(req.url, 'http://localhost'); try { pathname = decodeURIComponent(pathname); } catch {}
  if (pathname === '/api/rsvp') return rsvp(req, res);

  let file = path.normalize(path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC)) { res.statusCode = 403; return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('No encontrado'); }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.end(data);
  });
}).listen(PORT, () => {
  console.log(`\n🎄 Invitación lista en  http://localhost:${PORT}\n`);
});
