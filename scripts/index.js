const fs = require('node:fs');
const path = require('node:path');
const personalList = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'emails.json'), 'utf8')
);

const puppeteer = require('puppeteer');
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
const CODEPEN_URL = 'https://codepen.io/editor/comercializadoraaxcel/pen/01a1ad39-2097-7d7e-a549-29d4c7ce6712';
const PASSWORD = process.env.HOSTINGER_PASSWORD;

async function findSignatureGenerator(page, timeout = 120000) {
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
    await sleep(250);
  }
  throw new Error('No se encontró el generador de firmas. Comprueba el acceso al CodePen y su vista previa.');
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
  await sleep(2000);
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
  await page.goto(`https://mail.hostinger.com/auth/login?mode=add&_user=${encodeURIComponent(item.email)}`, {
    waitUntil: 'domcontentloaded'
  });
  await page.locator('input[type="password"]').fill(password);
  const emailInput = await page.$('input[type="email"], input[name="_user"], input[name="username"]');
  if (emailInput) {
    await emailInput.click({ clickCount: 3 });
    await emailInput.press('Backspace');
    await emailInput.type(item.email);
  }
  await page.locator('[data-qa="login-submit-button"]').click();
  console.log(`Iniciando sesión para ${item.email}...`);
}

async function saveSignature(page, signature) {
  if (!signature.html && !signature.text) throw new Error('La firma copiada está vacía.');
  await page.locator('[data-qa="settings-dropdown-trigger"]').click();
  await sleep(1500);
  await page.locator('[data-qa="settings-dropdown-all-settings"]').click();
  await sleep(1500);
  await page.locator('[data-qa="settings-nav-signature"]').click();
  await sleep(1500);
  const iframeSelector = '[data-qa="composer-content-iframe"]';
  let iframe;
  try {
    iframe = await page.waitForSelector(iframeSelector, { visible: true, timeout: 3000 });
  } catch (error) {
    if (!(error instanceof puppeteer.TimeoutError)) throw error;
    await page.locator('[data-qa="signature-empty-state-create"]').click();
    iframe = await page.waitForSelector(iframeSelector, { visible: true });
  }
  const editor = await iframe.contentFrame();
  if (!editor) throw new Error('No se pudo acceder al iframe del editor de firmas.');
  const body = await editor.waitForSelector('[data-qa="composer-content-body"]', { visible: true });
  await body.evaluate((element, content) => {
    element.focus();
    if (content.html) element.innerHTML = content.html;
    else element.textContent = content.text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }, signature);
  await page.locator('[data-qa="signature-save-button"]').click();
  console.log("Firma insertada y clic en 'Guardar' realizado.");
  await sleep(1500);
}

async function connectChrome(browserURL = process.env.CHROME_DEBUG_URL) {
  try {
    return await puppeteer.connect({
      ...(browserURL ? { browserURL } : { channel: 'chrome' }),
      defaultViewport: null
    });
  } catch (error) {
    throw new Error(
      `No se pudo conectar a Chrome${browserURL ? ` en ${browserURL}` : ''}. En tu Chrome habitual, abre chrome://inspect/#remote-debugging, habilita la depuración remota y vuelve a ejecutar node .\\index.js. Acepta la conexión cuando Chrome lo solicite.`,
      { cause: error }
    );
  }
}

async function runAutomation() {
  if (!PASSWORD) {
    throw new Error('Define HOSTINGER_PASSWORD antes de ejecutar la automatización.');
  }
  const browser = await connectChrome();
  try {
    const generatorContext = browser.defaultBrowserContext();
    await generatorContext.overridePermissions('https://codepen.io', [
      'clipboard-read', 'clipboard-write', 'clipboard-sanitized-write'
    ]);
    const generator = (await generatorContext.pages()).find(page =>
      page.url().startsWith(CODEPEN_URL)) || await generatorContext.newPage();
    generator.setDefaultTimeout(60000);
    if (!generator.url().startsWith(CODEPEN_URL)) {
      await generator.goto(CODEPEN_URL, { waitUntil: 'domcontentloaded' });
    }
    console.log('Esperando el generador de firmas. Si CodePen solicita acceso, inicia sesión en la ventana abierta.');
    for (const [index, item] of personalList.entries()) {
      console.log(`\n[${index + 1}/${personalList.length}] Procesando: ${item.email}`);
      if (!item.isDesactive) {
        const signature = await copySignature(generator, item);
        // Una sesión aislada por correo evita editar la cuenta anterior.
        const mailContext = await browser.createBrowserContext();
        try {
          const mail = await mailContext.newPage();
          mail.setDefaultTimeout(60000);
          await mail.bringToFront();
          await login(mail, item, PASSWORD);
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
    browser.disconnect();
  }
}

if (require.main === module) {
  runAutomation().catch(error => {
    console.error('Automatización detenida:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { findSignatureGenerator, copySignature, login, saveSignature, connectChrome, runAutomation };
