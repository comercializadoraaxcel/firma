const fs = require('node:fs');
const path = require('node:path');

const puppeteer = require('puppeteer');
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const { startLocalGenerator } = require('./servidor-firmas');
const { config } = require('../package.json');

async function findSignatureGenerator(page, timeout = config.esperasMs.generador) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    for (const frame of page.frames()) {
      try {
        const ready = await frame.evaluate(() =>
          document.querySelectorAll('input:not([type="hidden"])').length >= 3 &&
          Array.from(document.querySelectorAll('button')).some(button =>
            button.innerText.includes('Copiar Firma'))
        );
        if (ready) return frame;
      } catch (error) {
        if (!frame.detached) throw error;
      }
    }
    await sleep(config.esperasMs.sondeo);
  }
  throw new Error('No se encontró el formulario del generador local de firmas.');
}

async function copySignature(page, item) {
  await page.bringToFront();
  const frame = await findSignatureGenerator(page);
  const inputs = await frame.$$('input:not([type="hidden"])');
  // Vaciar los tres campos completos antes de escribir la siguiente firma.
  for (const input of inputs.slice(0, 3)) {
    await input.focus();
    await input.evaluate(element => element.select());
    await input.press('Backspace');
    await frame.waitForFunction(element => element.value === '', {}, input);
  }
  for (const [index, value] of [item.name, item.cargo, item.email].entries()) {
    await inputs[index].type(value);
  }
  // Vaciar el portapapeles evita reutilizar la firma de la cuenta anterior.
  await page.evaluate(() => navigator.clipboard.writeText(''));
  await sleep(config.esperasMs.copia);
  await frame.locator('button').filter(button =>
    button.innerText.includes('Copiar Firma')).click();
  await page.waitForFunction(async () => {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      for (const type of ['text/html', 'text/plain']) {
        if (item.types.includes(type) && (await (await item.getType(type)).text()).trim()) return true;
      }
    }
    return false;
  });
  return page.evaluate(async () => {
    let html = '';
    let text = '';
    for (const item of await navigator.clipboard.read()) {
      if (item.types.includes('text/html')) html = await (await item.getType('text/html')).text();
      if (item.types.includes('text/plain')) text = await (await item.getType('text/plain')).text();
      if (html) break;
    }
    return { html, text };
  });
}

async function login(page, item, password) {
  await page.goto(`${config.urlLogin}?mode=add&_user=${encodeURIComponent(item.email)}`, {
    waitUntil: 'domcontentloaded'
  });
  await page.locator('input[type="password"]').fill(password);
  const emailInput = await page.$('input[type="email"], input[name="_user"], input[name="username"]');
  if (emailInput) {
    await emailInput.click({ clickCount: 3 });
    await emailInput.press('Backspace');
    await emailInput.type(item.email);
  }
  await page.locator(config.selectores.loginSubmitButton).click();
  console.log(`Iniciando sesión para ${item.email}...`);
}

async function saveSignature(page, signature) {
  if (!signature.html && !signature.text) throw new Error('La firma copiada está vacía.');
  await page.locator(config.selectores.settingsDropdownTrigger).click();
  await sleep(config.esperasMs.ajustes);
  await page.locator(config.selectores.settingsDropdownAllSettings).click();
  await sleep(config.esperasMs.ajustes);
  await page.locator(config.selectores.settingsNavSignature).click();
  await sleep(config.esperasMs.ajustes);
  const iframeSelector = config.selectores.composerContentIframe;
  let iframe;
  try {
    iframe = await page.waitForSelector(iframeSelector, { visible: true, timeout: config.esperasMs.editor });
  } catch (error) {
    if (!(error instanceof puppeteer.TimeoutError)) throw error;
    await page.locator(config.selectores.signatureEmptyStateCreate).click();
    iframe = await page.waitForSelector(iframeSelector, { visible: true });
  }
  const editor = await iframe.contentFrame();
  if (!editor) throw new Error('No se pudo acceder al iframe del editor de firmas.');
  const body = await editor.waitForSelector(config.selectores.composerContentBody, { visible: true });
  await body.evaluate((element, content) => {
    element.focus();
    if (content.html) element.innerHTML = content.html;
    else element.textContent = content.text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, signature);
  await page.locator(config.selectores.signatureSaveButton).click();
  console.log("Firma insertada y clic en 'Guardar' realizado.");
  await sleep(config.esperasMs.ajustes);
}

async function connectChrome(browserURL = process.env[config.chrome.variableUrl]) {
  try {
    return await puppeteer.connect({
      ...(browserURL ? { browserURL } : { channel: config.chrome.canal }),
      defaultViewport: null
    });
  } catch (error) {
    throw new Error(
      `No se pudo conectar a Chrome${browserURL ? ` en ${browserURL}` : ''}. En tu Chrome habitual, abre ${config.chrome.inspeccion}, habilita la depuración remota y vuelve a ejecutar npm run email. Acepta la conexión cuando Chrome lo solicite.`,
      { cause: error }
    );
  }
}

async function runAutomation() {
  const password = process.env[config.variableContrasena] || config.contrasenaRespaldo;
  if (!password) {
    throw new Error(`Define ${config.variableContrasena} o config.contrasenaRespaldo antes de ejecutar la automatización.`);
  }
  const local = await startLocalGenerator();
  let browser;
  let generator;
  try {
    console.log(`Generador local disponible en ${local.url}`);
    const personalList = JSON.parse(
      fs.readFileSync(path.join(__dirname, '..', config.archivoCorreos), 'utf8')
    );
    browser = await connectChrome();
    const generatorContext = browser.defaultBrowserContext();
    await generatorContext.overridePermissions(local.url, config.permisosPortapapeles);
    generator = await generatorContext.newPage();
    generator.setDefaultTimeout(config.esperasMs.pagina);
    await generator.goto(local.url, { waitUntil: 'domcontentloaded' });
    for (const [index, item] of personalList.entries()) {
      console.log(`\n[${index + 1}/${personalList.length}] Procesando: ${item.email}`);
      if (!item.isDesactive) {
        const signature = await copySignature(generator, item);
        // Una sesión aislada por correo evita editar la cuenta anterior.
        const mailContext = await browser.createBrowserContext();
        try {
          const mail = await mailContext.newPage();
          mail.setDefaultTimeout(config.esperasMs.pagina);
          await mail.bringToFront();
          await login(mail, item, password);
          await saveSignature(mail, signature);
        } catch (error) {
          throw new Error(`${item.email}: ${error.message}`, { cause: error });
        } finally {
          await mailContext.close();
        }
      }
    }
    console.log('¡Proceso completado para toda la lista!');
  } finally {
    local?.close();
    await generator?.close().catch(() => {});
    await browser?.disconnect();
  }
}

if (require.main === module) {
  runAutomation().catch(error => {
    console.error('Automatización detenida:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { findSignatureGenerator, copySignature, login, saveSignature, connectChrome, runAutomation };
