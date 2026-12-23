const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

const root = path.resolve(__dirname, '..');
const inputPath = path.join(root, 'data.json');
const outputPath = path.join(root, 'dist', 'users_database.yml');

const sourceUsers = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
const users = sourceUsers
  .filter((user) => user.email)
  .map((user) => ({
    email: user.email.trim().toLowerCase(),
    displayname: user.name || user.cargo || user.email.trim(),
    disabled: Boolean(user.isDesactive),
    groups: Array.isArray(user.groups) ? user.groups : []
  }));

const seen = new Set();
for (const user of users) {
  if (seen.has(user.email)) throw new Error(`Correo duplicado: ${user.email}`);
  seen.add(user.email);
}

const usersYaml = {};
for (const user of users) {
  usersYaml[user.email] = {
    disabled: user.disabled,
    displayname: user.displayname,
    password: '',
    email: user.email
  };

  if (user.groups.length > 0) {
    usersYaml[user.email].groups = user.groups;
  }
}

fs.writeFileSync(outputPath, YAML.stringify({ users: usersYaml }), 'utf8');
console.log(`YAML generado: ${outputPath}`);
console.log(`Usuarios incluidos: ${users.length}`);
console.log('Contraseñas: en blanco');
