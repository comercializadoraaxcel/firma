const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const emailsPath = path.join(root, 'data', 'emails.json');
const outputPath = path.join(root, 'data', 'actualizar-firmas-nextcloud.sql');
const imagesPath = path.join(root, 'src', 'img');

function sqlString(value) {
  return `'${String(value ?? '').replaceAll("'", "''")}'`;
}

function dataUrl(filename) {
  const extension = path.extname(filename).slice(1).toLowerCase();
  const mime = extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : `image/${extension}`;
  return `data:${mime};base64,${fs.readFileSync(path.join(imagesPath, filename)).toString('base64')}`;
}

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

const rows = users.map((user) =>
  `    (${sqlString(user.email)},${sqlString(user.name)},${sqlString(user.cargo)})`
).join(',\n');

const assets = [
  dataUrl('descarga.png'),
  dataUrl('correo.png'),
  dataUrl('mundo.png'),
  dataUrl('punto.png')
].map(sqlString).join(', ');

const sql = `BEGIN;

WITH firmas(email, nombre, cargo) AS (
  VALUES
${rows}
), assets(logo, email_icon, website_icon, location_icon) AS (
  VALUES (${assets})
)
UPDATE oc_mail_accounts a
SET signature = format($html$
<div style="background:#fff;padding:1px;display:inline-block">
<table cellpadding="0" cellspacing="0" style="font-family:'Roboto Slab',Arial,sans-serif;font-size:13px;color:#333;border-collapse:collapse">
<tr>
<td style="border-left:7px solid #d71f16;vertical-align:middle">
<img src="%s" alt="Axcel International" style="height:120px">
</td>
<td style="vertical-align:middle">
<table cellpadding="0" cellspacing="0" style="border-collapse:collapse">
<tr><td style="padding:25px 0 2px 10px">
<span style="font-family:Arial,sans-serif;font-size:14px;color:#000;font-weight:bold">%s</span>
</td></tr>
<tr><td style="padding:0 0 25px 10px">
<span style="font-family:Arial,sans-serif;font-size:10px;color:#666;text-transform:uppercase;font-weight:bold;letter-spacing:.5px">%s</span>
</td></tr>
<tr><td style="padding:0 0 3px 10px;font-size:12px;color:#555;vertical-align:bottom">
<img src="%s" style="width:15px;padding-right:2px;vertical-align:bottom">
<a href="mailto:%s" style="color:#000;text-decoration:underline">%s</a>
</td></tr>
<tr><td style="padding:0 0 3px 10px;font-size:12px;color:#555">
<img src="%s" style="width:15px;padding-right:2px;vertical-align:bottom">
<a href="https://axcelinternational.com" target="_blank" style="color:#000;text-decoration:underline">axcelinternational.com</a>
</td></tr>
<tr><td style="padding:0 0 25px 10px;font-size:12px;color:#555">
<img src="%s" style="width:15px;padding-right:2px;vertical-align:bottom">
<a href="https://maps.app.goo.gl/Jq1nxBB6ohNshoav7" target="_blank" style="color:#000;text-decoration:underline">Cr. 48 B #99 Sur 59, Bodega 23, Parque Industrial San Bartolomé, La Estrella, Antioquia.</a>
</td></tr>
</table>
</td>
</tr>
</table>
</div>
$html$, i.logo, f.nombre, f.cargo, i.email_icon, f.email, f.email, i.website_icon, i.location_icon)
FROM firmas f CROSS JOIN assets i
WHERE lower(a.email) = f.email;

COMMIT;
`;

fs.writeFileSync(outputPath, sql, 'utf8');
console.log(`SQL generado: ${outputPath}`);
console.log(`Firmas incluidas: ${users.length}`);
