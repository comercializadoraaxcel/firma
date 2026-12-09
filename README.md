# Generador y automatización de firmas

Aplicación React para crear firmas de correo y automatización con Puppeteer para guardarlas en las cuentas de Hostinger.

## Requisitos

- Node.js 20 o superior.
- Google Chrome.
- Una contraseña de Hostinger para ejecutar la automatización.

## Instalación

```powershell
npm install
```

## Desarrollo

Inicia Rollup en modo watch y levanta el servidor de pruebas en `http://localhost:5173`:

```powershell
npm run dev
```

Cada cambio en `src/index.jsx` vuelve a generar el bundle automáticamente.

## Build para publicar

```powershell
npm run build
```

El resultado se genera en `dist/`. Las imágenes de `src/img/*.png` se convierten a Base64 durante la compilación y quedan integradas en el bundle.

Para probar el build localmente:

```powershell
npm run preview
```

## Código para CodePen

Genera un HTML autónomo con el JavaScript compilado y las imágenes embebidas:

```powershell
npm run codepen
```

El archivo generado es `codepen.html`. Se puede abrir directamente o copiar a un editor como CodePen.

## Automatización de correos

Los destinatarios se encuentran en `data/emails.json`. La automatización usa los datos `email`, `name` y `cargo`.

Primero configura la contraseña:

```powershell
$env:HOSTINGER_PASSWORD="tu contraseña de Hostinger"
```

Después abre Chrome con depuración remota:

```powershell
npm run chrome
```

Finalmente ejecuta el proceso:

```powershell
npm run email
```

Al ejecutar la automatización, el script compila el generador, inicia un servidor local en un puerto disponible y abre la URL que aparece en la terminal en una pestaña de Chrome. Para cada cuenta activa, rellena nombre, cargo y correo, copia la firma y la guarda en Hostinger. Al terminar, cierra el servidor.

## Estructura

```text
src/
  index.jsx          Aplicación React.
  img/               Imágenes fuente usadas por la firma.
public/
  index.html         Documento HTML base.
scripts/
  index.js           Automatización de firmas con Puppeteer.
  generate-codepen.js Generador del archivo para CodePen.
  start-chrome.ps1   Apertura de Chrome con depuración remota.
data/
  emails.json        Lista de cuentas y personas.
rollup.config.js     Configuración de compilación.
dist/                Salida generada para publicar.
```

## Publicación

Publica el contenido de `dist/` en cualquier servidor estático. No publiques credenciales ni agregues archivos `.env` al repositorio.
