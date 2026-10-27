const { load } = require('@expo/env');
const { resolveEnvironment } = require('../src/config/environment.cjs');
const productionTargets = require('../src/config/production-targets.json');
if (process.env.EXPO_NO_DOTENV !== '1') load(process.cwd(),{silent:true});
const result = resolveEnvironment(process.env,{strict:process.argv.includes('--release') || undefined,productionTargets});
if (process.argv.includes('--release') && result.environment==='development') result.issues.push('Release validation requires staging or production.');
if (result.issues.length) {
  process.stderr.write(`Configuration validation failed:\n${result.issues.join('\n')}\n`);
  process.exitCode=1;
} else process.stdout.write(`Configuration valid for ${result.environment}. No credentials printed.\n`);
