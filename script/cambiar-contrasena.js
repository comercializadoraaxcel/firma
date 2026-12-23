const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');

const puppeteer = require('puppeteer');
const { config } = require('../package.json');

const TEXTO_CAMBIAR = /^(cambiar contraseña|change password)$/i;
const TEXTO_CANCELAR = /^(cancelar|cancel)$/i;
const PRIORIDAD_GUARDAR = [
  /^guardar cambios$/i,
  /^guardar$/i,
  /^save changes$/i,
  /^save$/i,
  /^actualizar$/i,
  /^update$/i,
  /^confirmar$/i,
  /^confirm$/i,
  /^cambiar contraseña$/i,
  /^change password$/i
];

function validarCorreo(correo) {
  const [usuario, ...resto] = correo.split('@');
  const dominio = resto.join('@');
  if (!usuario || !/^[\w.+-]+$/.test(usuario) || dominio.toLowerCase() !== config.dominioCorreo.toLowerCase()) {
    throw new Error(`Indica un correo de @${config.dominioCorreo} en config.correoObjetivo de package.json o como argumento.`);
  }
}

function correosObjetivo() {
  const argumentos = process.argv.slice(2);
  const todas = argumentos.includes('--todas') || argumentos.includes('--all');
  const correoArgumento = argumentos.find(argumento => !argumento.startsWith('--'));
  if (todas && correoArgumento) {
    throw new Error('No combines --todas con un correo concreto.');
  }
  if (!todas) {
    const correo = (correoArgumento ?? config.correoObjetivo).trim();
    validarCorreo(correo);
    return { todas, correos: [correo] };
  }
  const lista = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', config.archivoCorreos), 'utf8')
  );
  const correos = [...new Set(
    lista
      .filter(item => !item.isDesactive && item.email)
      .map(item => item.email.trim())
  )];
  if (!correos.length) {
    throw new Error(`No hay correos activos en ${config.archivoCorreos}.`);
  }
  return { todas, correos };
}

async function confirmarCambioMasivo(correos) {
  const argumentos = process.argv.slice(2);
  if (argumentos.includes('--si') || argumentos.includes('--yes')) return true;
  if (!process.stdin.isTTY) return false;
  console.log(`\nSe cambiará la contraseña de ${correos.length} buzones con la misma contraseña:`);
  for (const correo of correos) console.log(`  - ${correo}`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const respuesta = (await rl.question('\n¿Continuar? (s/N): ')).trim().toLowerCase();
    return ['s', 'si', 'sí', 'y', 'yes'].includes(respuesta);
  } finally {
    rl.close();
  }
}

async function paginaBuzones(browser) {
  const page = (await browser.pages()).find(tab => {
    try {
      const url = new URL(tab.url());
      return url.origin === config.origenPanel && /^\/emails?(\/|$)/.test(url.pathname);
    } catch {
      return false;
    }
  });
  if (!page) throw new Error('Abre la página de Buzones de hPanel en Chrome.');
  await page.bringToFront();
  return page;
}

async function camposContrasena(page) {
  const campos = [];
  for (const campo of await page.$$('input[type="password"]')) {
    if (await campo.boundingBox()) campos.push(campo);
  }
  return campos;
}

async function esperarDialogo(page) {
  await page.waitForFunction(() => {
    const visible = elemento => {
      const rect = elemento.getBoundingClientRect();
      const estilo = getComputedStyle(elemento);
      return rect.width > 0 && rect.height > 0 && estilo.visibility !== 'hidden' && estilo.display !== 'none';
    };
    return [...document.querySelectorAll('input[type="password"]')].some(visible);
  }, { timeout: config.esperasMs.pagina });
}

async function esperarCierre(page, timeout) {
  await page.waitForFunction(() => {
    const visible = elemento => {
      const rect = elemento.getBoundingClientRect();
      const estilo = getComputedStyle(elemento);
      return rect.width > 0 && rect.height > 0 && estilo.visibility !== 'hidden' && estilo.display !== 'none';
    };
    return ![...document.querySelectorAll('input[type="password"]')].some(visible);
  }, { timeout });
}

async function abrirCambioDeContrasena(page, correo) {
  const filas = await page.$$('table tbody tr');
  for (const fila of filas) {
    const texto = await fila.evaluate(elemento => elemento.innerText || '');
    const correos = texto.toLowerCase().match(/[\w.+-]+@[\w.-]+/g) || [];
    if (!correos.includes(correo.toLowerCase())) continue;
    const botones = await fila.$$('button');
    if (!botones.length) throw new Error('No se encontró el menú del buzón.');
    await botones.at(-1).click();
    const limite = Date.now() + config.esperasMs.editor;
    let opcionAbierta = false;
    while (!opcionAbierta && Date.now() < limite) {
      opcionAbierta = await page.evaluate(patron => {
        const expresion = new RegExp(patron, 'i');
        const visibles = [...document.querySelectorAll('li, button, span, div, a')].filter(elemento => {
          if (elemento.children.length) return false;
          const rect = elemento.getBoundingClientRect();
          const estilo = getComputedStyle(elemento);
          return rect.width > 0 && rect.height > 0 &&
            estilo.visibility !== 'hidden' && estilo.display !== 'none' &&
            expresion.test((elemento.textContent || '').trim());
        });
        const objetivo = visibles.at(-1);
        if (!objetivo) return false;
        objetivo.click();
        return true;
      }, TEXTO_CAMBIAR.source);
      if (!opcionAbierta) {
        await new Promise(resolve => setTimeout(resolve, config.esperasMs.sondeo));
      }
    }
    if (!opcionAbierta) throw new Error('No se encontró la opción "Cambiar contraseña".');
    await esperarDialogo(page);
    return;
  }
  throw new Error('Ese correo no aparece en la tabla visible de Buzones.');
}

async function rellenarContrasena(page, contrasena) {
  const campos = await camposContrasena(page);
  if (!campos.length) throw new Error('No se encontró el campo de la nueva contraseña.');
  for (const campo of campos) {
    await campo.click({ clickCount: 3 });
    await campo.press('Backspace');
    await campo.type(contrasena);
  }
}

async function guardarContrasena(page) {
  const dialogo = await page.$('[role="dialog"], dialog');
  const alcance = dialogo ?? page;
  const candidatos = [];
  for (const boton of await alcance.$$('button')) {
    const info = await boton.evaluate(elemento => ({
      texto: (elemento.innerText || elemento.textContent || '').trim(),
      deshabilitado: elemento.disabled
    }));
    if (!info.texto || info.deshabilitado || TEXTO_CANCELAR.test(info.texto)) continue;
    const prioridad = PRIORIDAD_GUARDAR.findIndex(expresion => expresion.test(info.texto));
    if (prioridad === -1) continue;
    if (!(await boton.boundingBox())) continue;
    candidatos.push({ boton, prioridad });
  }
  if (!candidatos.length) throw new Error('No se encontró el botón para guardar la nueva contraseña.');
  candidatos.sort((a, b) => a.prioridad - b.prioridad);
  await candidatos[0].boton.click();
}

async function cambiarContrasena(page, correo, contrasena, esperarManual) {
  await abrirCambioDeContrasena(page, correo);
  if (!contrasena) {
    console.log(`Introduce y confirma la nueva contraseña en hPanel para ${correo}.`);
    if (esperarManual) await esperarCierre(page, 0);
    return;
  }
  await rellenarContrasena(page, contrasena);
  await guardarContrasena(page);
  try {
    await esperarCierre(page, config.esperasMs.pagina);
  } catch (error) {
    throw new Error('No se pudo confirmar el cambio. Revisa hPanel antes de continuar.', { cause: error });
  }
  console.log(`Contraseña actualizada para ${correo}.`);
}

async function main() {
  const { todas, correos } = correosObjetivo();
  const contrasena = (process.env[config.variableNuevaContrasena] || '').trim();
  if (todas && contrasena) {
    if (contrasena.length < 8) {
      throw new Error(`${config.variableNuevaContrasena} debe tener al menos 8 caracteres.`);
    }
    if (!(await confirmarCambioMasivo(correos))) {
      console.log('Operación cancelada.');
      return;
    }
  }

  const browserURL = process.env[config.chrome.variableUrl];
  const browser = await puppeteer.connect({
    ...(browserURL ? { browserURL } : { channel: config.chrome.canal }),
    defaultViewport: null
  });
  let fallidos = 0;
  try {
    const page = await paginaBuzones(browser);
    for (const [indice, correo] of correos.entries()) {
      console.log(`\n[${indice + 1}/${correos.length}] ${correo}`);
      try {
        await cambiarContrasena(page, correo, contrasena, todas);
      } catch (error) {
        if (!todas) throw error;
        fallidos += 1;
        console.error(`No se pudo cambiar ${correo}: ${error.message}`);
        if ((await camposContrasena(page)).length) {
          throw new Error('Hay un diálogo de contraseña abierto. Ciérralo en hPanel y vuelve a ejecutar.');
        }
      }
    }
  } finally {
    await browser.disconnect();
  }

  if (fallidos) {
    console.error(`\nProceso completado con ${fallidos} buzón(es) sin cambiar.`);
    process.exitCode = 1;
  } else {
    console.log(`\nContraseña actualizada en ${correos.length} buzón(es).`);
  }
  if (todas && contrasena) {
    console.log(`Recuerda actualizar ${config.variableContrasena} con la nueva contraseña para npm run firmas.`);
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
