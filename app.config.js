const { load } = require('@expo/env');
if (process.env.EXPO_NO_DOTENV !== '1') load(process.cwd(), { silent: true });
const { resolveEnvironment } = require('./src/config/environment.cjs');
const productionTargets = require('./src/config/production-targets.json');

module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE;
  if (profile && !process.env.EXPO_PUBLIC_APP_ENV) {
    try {
      const eas = require('./eas.json');
      const profileEnv = eas?.build?.[profile]?.env;
      if (profileEnv?.EXPO_PUBLIC_APP_ENV) {
        process.env.EXPO_PUBLIC_APP_ENV = profileEnv.EXPO_PUBLIC_APP_ENV;
      }
    } catch {}
  }
  const resolved = resolveEnvironment(process.env,{ productionTargets });
  const expected = profile === 'production' || profile === 'production-apk' ? 'production' : ['preview','preview2','staging'].includes(profile) ? 'staging' : 'development';
  const issues = [...resolved.issues];
  if (profile && resolved.environment !== expected) issues.push('Build profile and EXPO_PUBLIC_APP_ENV disagree.');
  if ((profile || resolved.environment !== 'development') && issues.length) throw new Error(`Build configuration is invalid:\n${issues.join('\n')}`);
  const suffix = resolved.environment === 'production' ? '' : resolved.environment === 'staging' ? '.staging' : '.dev';
  return { ...config,
    name:resolved.environment === 'production' ? config.name : `${config.name} (${resolved.environment})`,
    scheme:resolved.environment === 'production' ? 'asrfrontend' : `asrfrontend-${resolved.environment}`,
    android:{ ...config.android,package:`com.tuwaye.tuwayeai${suffix}` },
    ios:{ ...config.ios,...(config.ios?.bundleIdentifier ? {bundleIdentifier:`${config.ios.bundleIdentifier}${suffix}`} : {}) },
    extra:{ ...config.extra,appEnvironment:resolved.environment },
  };
};
