const puppeteer = require('puppeteer');
const { config } = require('../package.json');

async function abrirCambioDeContrasena(correo) {
  if (!correo || !/^[\w.+-]+$/.test(correo.split('@')[0]) || correo.toLowerCase().split('@').slice(1).join('@') !== config.dominioCorreo.toLowerCase()) {
    throw new Error(`Indica un correo de @${config.dominioCorreo} en config.correoObjetivo de package.json o como argumento.`);
  }
  const browserURL = process.env[config.chrome.variableUrl];
  const browser = await puppeteer.connect({
    ...(browserURL ? { browserURL } : { channel: config.chrome.canal }),
    defaultViewport: null
  });
  try {
    const page = (await browser.pages()).find(tab => {
      const url = new URL(tab.url());
      return url.origin === config.origenPanel && /^\/emails?(\/|$)/.test(url.pathname);
    });
    if (!page) throw new Error('Abre la página de Buzones de hPanel en Chrome.');
    await page.bringToFront();
    const rows = await page.$$('table tbody tr');
    for (const row of rows) {
      const emails = await row.$eval('td:first-child', cell =>
        cell.innerText.toLowerCase().match(/[\w.+-]+@[\w.-]+/g) || []);
      if (!emails.includes(correo.toLowerCase())) continue;
      const buttons = await row.$$('button');
      if (!buttons.length) throw new Error('No se encontró el menú del buzón.');
      await buttons.at(-1).click();
      await page.locator('li, button, span, div').filter(element =>
        element.children.length === 0 && /^(cambiar contraseña|change password)$/i.test(element.textContent.trim())
      ).click();
      console.log('Introduce y confirma la nueva contraseña en hPanel para ' + correo);
      return;
    }
    throw new Error('Ese correo no aparece en la tabla visible de Buzones.');
  } finally {
    await browser.disconnect();
  }
}

abrirCambioDeContrasena((process.argv[2] ?? config.correoObjetivo).trim()).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
