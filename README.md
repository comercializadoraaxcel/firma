# Generador y automatización de firmas

Aplicación React para diseñar firmas de correo y automatizar su publicación en Hostinger y Nextcloud Mail. El diseño se mantiene en un único componente React para que la vista previa y el HTML generado sean iguales.

## Requisitos

- Node.js 20 o superior.
- Google Chrome para la automatización de Hostinger.
- Acceso SSH a `snape@severus` para aplicar cambios en Nextcloud.

Instala las dependencias:

```powershell
npm.cmd install
```

## Comandos

| Comando | Función |
| --- | --- |
| `npm.cmd run dev` | Compila y sirve la aplicación React en `http://localhost:5173`. |
| `npm.cmd run build` | Genera `dist/bundle.js` y `dist/index.html`. |
| `npm.cmd run preview` | Sirve el contenido compilado de `dist/`. |
| `npm.cmd run generar:codepen` | Genera `public/codepen.html` con la aplicación autónoma. |
| `npm.cmd run firmas` | Actualiza firmas en Hostinger usando Puppeteer. |
| `npm.cmd run contrasenas` | Cambia contraseñas de buzones en Hostinger. |
| `npm.cmd run generar:sql` | Genera el SQL de firmas para Nextcloud Mail. |
| `npm.cmd run generar:usuarios` | Genera el YAML de usuarios de Authelia. |

En PowerShell se usa `npm.cmd` porque la política de ejecución puede bloquear `npm.ps1`.

## Fuente de usuarios

La fuente actual es [`data.json`](data.json). Cada registro contiene:

```json
{
  "isDesactive": false,
  "email": "persona@axcelinternational.com",
  "name": "Nombre completo",
  "cargo": "Cargo",
  "groups": ["authelia-admins", "admin"]
}
```

Los grupos son opcionales y se copian directamente al YAML de Authelia. Los correos se normalizan a minúsculas. Los usuarios con `isDesactive: true` no se incluyen en las firmas SQL, pero sí se conservan en el YAML con `disabled: true`.

## Diseño React de la firma

El diseño compartido está en [`src/firma-component.js`](src/firma-component.js). La aplicación React lo utiliza desde [`src/firma.jsx`](src/firma.jsx) y la generación de SQL usa el mismo componente con `react-dom/server`.

Las imágenes están en `src/img/`:

- `descarga.png`: logo.
- `correo.png`: icono de correo.
- `mundo.png`: icono del sitio web.
- `punto.png`: icono de ubicación.

El componente recibe el nombre, cargo, correo, dominio e imágenes. Por eso cualquier cambio visual en el componente se refleja tanto en la vista previa como en las firmas generadas.

## Generar firmas para Nextcloud Mail

Ejecuta:

```powershell
npm.cmd run build
npm.cmd run generar:sql
```

El script `scripts/generar-sql-nextcloud.js`:

1. Lee `data.json`.
2. Filtra las cuentas activas.
3. Convierte las imágenes a `data:image/png;base64`.
4. Renderiza cada firma con el componente React.
5. Genera `dist/actualizar-firmas-nextcloud.sql`.
6. Prepara un `UPDATE` sobre `oc_mail_accounts.signature`.

El SQL no crea cuentas; solo actualiza las cuentas de Nextcloud cuyo correo coincida.

### Copiar el SQL al servidor

Desde PowerShell:

```powershell
scp "C:\Users\USUARIO\Projectos\firma\dist\actualizar-firmas-nextcloud.sql" `
snape@severus:/tmp/actualizar-firmas-nextcloud.sql
```

En `severus`, crea una variable temporal con la contraseña de PostgreSQL:

```bash
DBPASS=$(podman exec office-nextcloud php /var/www/html/occ \
config:system:get dbpassword)
```

Ejecuta el SQL:

```bash
podman exec -i -e PGPASSWORD="$DBPASS" office-postgres psql \
-h 127.0.0.1 -U nextcloud -d nextcloud \
-v ON_ERROR_STOP=1 \
< /tmp/actualizar-firmas-nextcloud.sql
```

El resultado esperado es similar a:

```text
BEGIN
UPDATE 2
COMMIT
```

## Generar usuarios de Authelia

Ejecuta:

```powershell
npm.cmd run generar:usuarios
```

El script `scripts/generar-users-yaml.js` lee `data.json` y genera `dist/users_database.yml` usando el manejador `yaml`.

Características:

- Incluye todos los usuarios del JSON.
- Normaliza los correos a minúsculas.
- Copia los grupos definidos en cada registro.
- Mantiene `disabled` según `isDesactive`.
- Deja todas las contraseñas vacías (`password: ""`).

Una contraseña vacía impide el inicio de sesión hasta que se asigne un hash Argon2id válido.

## Automatización de Hostinger

Configura la contraseña de la cuenta principal de Hostinger:

```powershell
$env:HOSTINGER_PASSWORD="tu contraseña de Hostinger"
```

Abre Chrome con depuración remota:

```powershell
npm.cmd run chrome
```

Después ejecuta:

```powershell
npm.cmd run firmas
```

El script compila la firma, abre cada buzón activo de `data.json`, copia el HTML y lo guarda en Hostinger.

## Cambio de contraseñas en Hostinger

Para cambiar todas las cuentas:

```powershell
$env:NUEVA_CONTRASENA="la contraseña compartida"
npm.cmd run contrasenas -- --todas
```

Para un solo buzón:

```powershell
$env:NUEVA_CONTRASENA="la contraseña compartida"
npm.cmd run contrasenas -- correo@axcelinternational.com
```

La contraseña no se guarda en el repositorio.

## Estructura

```text
data.json                         Usuarios, nombres, cargos y grupos.
src/index.jsx                     Aplicación React y formulario.
src/firma-component.js            Componente React compartido.
src/img/                          Logo e iconos fuente.
scripts/generar-sql-nextcloud.js  Generador SQL mediante react-dom/server.
scripts/generar-users-yaml.js     Generador YAML mediante yaml.
scripts/actualizar-firmas.js      Automatización de Hostinger.
scripts/cambiar-contrasena.js     Cambio de contraseñas de Hostinger.
dist/                             Archivos generados.
public/                           HTML público y salida para CodePen.
```

## Seguridad

- No subas contraseñas, tokens ni archivos `.env`.
- Revisa `data.json` antes de generar archivos de configuración.
- Haz un respaldo de PostgreSQL antes de ejecutar el SQL.
- Verifica el resultado con `UPDATE n` antes de cerrar la sesión.
