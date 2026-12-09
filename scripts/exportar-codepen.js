const { config } = require('../package.json');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const bundlePath = path.join(root, config.archivos.bundle);
const outputPath = path.join(root, config.archivos.codepen);

if (!fs.existsSync(bundlePath)) {
  throw new Error(`No existe ${config.archivos.bundle}. Ejecuta npm run build primero.`);
}

const bundle = fs.readFileSync(bundlePath, 'utf8')
  .replace(/\/\/# sourceMappingURL=.*$/m, '');

const document = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generador de firmas</title>
  </head>
  <body>
    <div id="app"></div>
    <script>
${bundle}
    </script>
  </body>
</html>
`;

fs.writeFileSync(outputPath, document, 'utf8');
console.log(`Código listo para CodePen: ${path.relative(root, outputPath)}`);
