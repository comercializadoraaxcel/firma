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

## Comandos npm y Rollup

Ejecuta estos comandos desde la carpeta `firma`. Están definidos en la sección `scripts` de `package.json`.

| Comando | Función |
| --- | --- |
| `npm run build` | Rollup compila `src/index.jsx`, integra las imágenes y genera `dist/bundle.js`. |
| `npm run dev` | Sirve el generador en `http://localhost:5173` y recompila al editar el código. |
| `npm run firmas` | Actualiza las firmas en Hostinger con los datos de cada cuenta activa. |
| `npm run contrasenas` | Cambia la contraseña de un buzón o de todos los correos activos. Con `NUEVA_CONTRASENA` definida el llenado es automático; sin ella, la confirmación es manual. |

Para crear un comando opcional que solo recompile al editar, añade esta entrada dentro de `scripts` en `package.json`:

```json
"watch": "rollup --config --watch"
```

Una vez añadida, ejecuta `npm run watch`.

## Desarrollo

Inicia Rollup en modo watch y levanta el servidor de pruebas en `http://localhost:5173`:

```powershell
npm run dev
```

Cada cambio en `src/index.jsx` vuelve a generar el bundle automáticamente.

Los valores iniciales de nombre, cargo y alias del formulario se editan en `config.formularioFirma` de `package.json`. React usa `config.dominioCorreo` para completar el correo inicial y el enlace web de la firma. Tras modificar estos valores, reinicia `npm run dev` o ejecuta `npm run build`.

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
npm run firmas
```

Al ejecutar la automatización, el script compila el generador, inicia un servidor local en un puerto disponible y abre la URL que aparece en la terminal en una pestaña de Chrome. Para cada cuenta activa, rellena nombre, cargo y correo, copia la firma y la guarda en Hostinger. Al terminar, cierra el servidor.

## Cambio de contraseñas

La automatización usa la sesión de Chrome abierta en hPanel. Primero abre la página de Buzones y define la contraseña compartida:

```powershell
$env:NUEVA_CONTRASENA="la contraseña compartida"
npm run contrasenas -- --todas
```

El script recorre los correos activos de `data/emails.json`, escribe la misma contraseña en cada buzón y espera a que hPanel confirme el cambio. Antes de aplicar los cambios muestra la lista y pide confirmación; añade `--si` para omitirla.

Para cambiar un solo buzón:

```powershell
$env:NUEVA_CONTRASENA="la contraseña compartida"
npm run contrasenas -- correo@axcelinternational.com
```

Si ejecutas `npm run contrasenas` sin `NUEVA_CONTRASENA`, el script abre el formulario del buzón y espera a que escribas y confirmes la contraseña manualmente (con `--todas` va abriendo cada cuenta en orden).

Después del cambio masivo, actualiza `HOSTINGER_PASSWORD` con la nueva contraseña para que `npm run firmas` pueda iniciar sesión en las cuentas. La contraseña no se guarda en el repositorio.

## Aplicar firmas en Nextcloud Mail

Regenera el SQL desde `data/emails.json`. El script incluye las imágenes de `src/img` como Base64 dentro del HTML y solo incluye cuentas activas:

```powershell
npm run generar:sql
```

El archivo [`data/actualizar-firmas-nextcloud.sql`](data/actualizar-firmas-nextcloud.sql) contiene las firmas personalizadas para las cuentas de Nextcloud Mail.

Desde PowerShell, copia el archivo al servidor:

```powershell
scp "C:\Users\USUARIO\Projectos\firma\data\actualizar-firmas-nextcloud.sql" `
snape@severus:/tmp/actualizar-firmas-nextcloud.sql
```

Después, en `severus`, carga la contraseña de la base de datos y ejecuta la sentencia:

```bash
DBPASS=$(podman exec office-nextcloud php /var/www/html/occ \
config:system:get dbpassword)

podman exec -i -e PGPASSWORD="$DBPASS" office-postgres psql \
-h 127.0.0.1 -U nextcloud -d nextcloud \
-v ON_ERROR_STOP=1 \
< /tmp/actualizar-firmas-nextcloud.sql
```

El resultado esperado es `UPDATE 2` y `COMMIT`. El archivo SQL modifica las firmas existentes en `oc_mail_accounts`; no crea cuentas nuevas.

## Estructura

```text
src/
  index.jsx          Aplicación React.
  img/               Imágenes fuente usadas por la firma.
public/
  index.html         Documento HTML base.
scripts/
  actualizar-firmas.js           Automatización de firmas con Puppeteer.
  exportar-codepen.js Generador del archivo para CodePen.
  abrir-configuracion-chrome.ps1   Apertura de Chrome con depuración remota.
data/
  emails.json        Lista de cuentas y personas.
rollup.config.js     Configuración de compilación.
dist/                Salida generada para publicar.
```

## Publicación

Publica el contenido de `dist/` en cualquier servidor estático. No publiques credenciales ni agregues archivos `.env` al repositorio.
