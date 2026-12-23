const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const FirmaComponent = require('../src/firma-component');

const root = path.resolve(__dirname, '..');
const emailsPath = path.join(root, 'data.json');
const outputPath = path.join(root, 'dist', 'actualizar-firmas-nextcloud.sql');
const imagesPath = path.join(root, 'src', 'img');

function sqlString(value) {
  return `'${String(value ?? '').replaceAll("'", "''")}'`;
}

function dataUrl(filename) {
  const extension = path.extname(filename).slice(1).toLowerCase();
  const mime = extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : `image/${extension}`;
  return `data:${mime};base64,${fs.readFileSync(path.join(imagesPath, filename)).toString('base64')}`;
}

const images = {
  logo: dataUrl('descarga.png'),
  emailIcon: dataUrl('correo.png'),
  websiteIcon: dataUrl('mundo.png'),
  locationIcon: dataUrl('punto.png')
};

const users = JSON.parse(fs.readFileSync(emailsPath, 'utf8'))
  .filter((user) => !user.isDesactive && user.email)
  .map((user) => ({
    email: user.email.trim().toLowerCase(),
    name: user.name ?? '',
    cargo: user.cargo ?? ''
  }));

const seen = new Set();
for (const user of users) {
  if (seen.has(user.email)) throw new Error(`Correo duplicado: ${user.email}`);
  seen.add(user.email);
}

const rows = users.map((user) => {
  const signature = renderToStaticMarkup(React.createElement(FirmaComponent, {
    email: user.email,
    name: user.name,
    postion: user.cargo,
    url: 'axcelinternational.com',
    images
  }));

  return `    (${sqlString(user.email)},${sqlString(signature)})`;
}).join(',\n');

const sql = `BEGIN;

WITH firmas(email, signature) AS (
  VALUES
${rows}
)
UPDATE oc_mail_accounts a
SET signature = f.signature
FROM firmas f
WHERE lower(a.email) = f.email;

COMMIT;
`;

fs.writeFileSync(outputPath, sql, 'utf8');
console.log(`SQL generado: ${outputPath}`);
console.log(`Firmas incluidas: ${users.length}`);
