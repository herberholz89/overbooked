// Stops `npm run deploy` from shipping the emulator (demo-) config or a build for the wrong project.
const fs = require('fs');
const path = require('path');

const KEY = 'EXPO_PUBLIC_FIREBASE_PROJECT_ID';

/**
 * @param {string} envText contents of .env
 * @param {Record<string, string | undefined>} shellEnv values set in the shell win, as they do for expo export
 * @returns {string | undefined}
 */
function readEnvProjectId(envText, shellEnv) {
  if (shellEnv[KEY]) return shellEnv[KEY];
  const line = envText.split('\n').find((l) => l.trim().startsWith(`${KEY}=`));
  const value = line?.slice(line.indexOf('=') + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
  return value || undefined;
}

/**
 * @param {{ envProjectId: string | undefined, firebaseProject: string | undefined }} config
 * @returns {string[]} problems; empty when it's safe to deploy
 */
function checkDeployConfig({ envProjectId, firebaseProject }) {
  const errors = [];
  if (!envProjectId) errors.push(`${KEY} is not set in .env.`);
  if (!firebaseProject) errors.push('.firebaserc has no "default" project.');
  for (const [where, id] of [
    ['.env', envProjectId],
    ['.firebaserc', firebaseProject],
  ]) {
    if (id?.startsWith('demo-')) {
      errors.push(`${where} still points at the emulator project "${id}". Use the real Firebase project.`);
    }
  }
  if (envProjectId && firebaseProject && envProjectId !== firebaseProject) {
    errors.push(`.env project "${envProjectId}" doesn't match .firebaserc project "${firebaseProject}".`);
  }
  return errors;
}

module.exports = { checkDeployConfig, readEnvProjectId };

if (require.main === module) {
  const root = path.join(__dirname, '..');
  const read = (file) => (fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '');
  const firebaserc = read('.firebaserc');
  const errors = checkDeployConfig({
    envProjectId: readEnvProjectId(read('.env'), process.env),
    firebaseProject: firebaserc ? JSON.parse(firebaserc).projects?.default : undefined,
  });
  if (errors.length > 0) {
    console.error(`Not deploying:\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
}
