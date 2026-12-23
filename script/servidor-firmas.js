const { config } = require('../package.json');
const http = require('node:http');
const path = require('node:path');
const { readFile } = require('node:fs/promises');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

async function startLocalGenerator() {
  const root = path.resolve(__dirname, '..');
  const rollup = path.join(path.dirname(require.resolve('rollup/package.json')), 'dist/bin/rollup');
  await promisify(execFile)(process.execPath, [rollup, '--config'], { cwd: root });
  const [html, bundle] = await Promise.all([config.archivos.html, config.archivos.bundle].map(
    file => readFile(path.join(root, file))
  ));
  const server = http.createServer((request, response) => {
    if (request.url === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    } else if (request.url === '/bundle.js') {
      response.writeHead(200, { 'Content-Type': 'application/javascript' }).end(bundle);
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.servidor.puerto, config.servidor.host, resolve);
  });
  return { url: `http://${config.servidor.host}:${server.address().port}`, close: () => server.close() };
}

module.exports = { startLocalGenerator };
