/* Shared by Metro, Expo config and CI. Errors contain field names, never values. */
const legacy = {
  asr: 'https://noelaita03--acam-kagimu-whisper-endpoint-transcriber-tra-9ddcd2.us-east.modal.run',
  tts: 'https://noelaita03--acam-kagimu-whisper-endpoint-tts-synthesize.us-east.modal.run',
  ttsPost: 'https://noelaita03--acam-kagimu-whisper-endpoint-tts-synthesize-post.us-east.modal.run',
  score: 'https://noelaita03--acam-kagimu-whisper-endpoint-scorer-score-base64.us-east.modal.run',
  realtime: 'wss://noelaita03--acam-kagimu-whisper-endpoint-realtime-asgi-app.us-east.modal.run/ws/transcribe',
  translate: 'https://noelaita03--acam-kagimu-whisper-endpoint-translator-translate.us-east.modal.run',
};
// Decode public JWT metadata without Node Buffer/browser atob dependencies.
// This is a key-type guard, never signature verification or authorization.
function decodeBase64Url(value) {
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let bits=0,buffer=0,decoded='';
  for (const char of value.replace(/-/g,'+').replace(/_/g,'/').replace(/=+$/,'')) {
    const digit=alphabet.indexOf(char);
    if (digit<0) throw new Error('Invalid base64');
    buffer=(buffer<<6)|digit;bits+=6;
    if (bits>=8) { bits-=8;decoded+=String.fromCharCode((buffer>>bits)&255); }
  }
  return decoded;
}
function resolveEnvironment(input, options = {}) {
  const clean = key => String(input[key] ?? '').trim();
  const environment = clean('EXPO_PUBLIC_APP_ENV') || 'development';
  const strict = options.strict ?? environment !== 'development';
  const issues = [];
  if (!['development','staging','production'].includes(environment)) issues.push('EXPO_PUBLIC_APP_ENV must be development, staging or production.');
  const redirect=clean('EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT');
  if (redirect) {
    try {
      const parsed=new URL(redirect);
      const scheme=environment==='production'?'asrfrontend:':`asrfrontend-${environment}:`;
      const valid=parsed.protocol==='https:' ? parsed.pathname==='/auth/callback' : parsed.protocol===scheme && `${parsed.host}${parsed.pathname}`==='auth/callback';
      if (!valid || parsed.username || parsed.password || parsed.search || parsed.hash) throw new Error();
    } catch { issues.push('EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT must target this environment’s auth/callback route.'); }
  }
  const url = (key, protocols, optional = false, fallback = '') => {
    const value = clean(key) || (!strict ? fallback : '');
    if (!value && optional) return '';
    try {
      const parsed = new URL(value);
      if (!protocols.includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash ||
          /(^|\.)(localhost|example\.com|invalid|test\.invalid)$/.test(parsed.hostname) || /your[_-]|placeholder/i.test(parsed.hostname)) throw new Error();
      return value.replace(/\/$/,'');
    } catch { issues.push(`${key} must be a valid secure URL without credentials, query or fragment.`); return ''; }
  };
  const supabaseUrl = url('EXPO_PUBLIC_SUPABASE_URL',['https:']);
  if (supabaseUrl && new URL(supabaseUrl).pathname !== '/') issues.push('EXPO_PUBLIC_SUPABASE_URL must be the project root URL.');
  const supabaseKey = clean('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  let publicKey = supabaseKey.startsWith('sb_publishable_');
  if (!publicKey) {
    try {
      publicKey = JSON.parse(decodeBase64Url(supabaseKey.split('.')[1])).role === 'anon';
    } catch { publicKey = false; }
  }
  if (!publicKey) issues.push('EXPO_PUBLIC_SUPABASE_ANON_KEY must be a publishable/anon key; privileged keys are forbidden.');
  const projectRef = clean('EXPO_PUBLIC_SUPABASE_PROJECT_REF');
  const modalPrefix = clean('EXPO_PUBLIC_MODAL_HOST_PREFIX');
  if (strict && !projectRef) issues.push('EXPO_PUBLIC_SUPABASE_PROJECT_REF is required for release builds.');
  if (projectRef && supabaseUrl && new URL(supabaseUrl).hostname !== `${projectRef}.supabase.co`) issues.push('Supabase URL does not match the selected project pin.');
  if (strict && !/^[a-z0-9-]+--[a-z0-9-]+$/.test(modalPrefix)) issues.push('EXPO_PUBLIC_MODAL_HOST_PREFIX must pin the intended Modal account and app.');
  const translationEnabled = clean('EXPO_PUBLIC_TRANSLATION_ENABLED') === 'true';
  for (const key of ['EXPO_PUBLIC_TRANSLATION_ENABLED','EXPO_PUBLIC_TTS_PREFETCH_ENABLED']) {
    if (clean(key) && !['true','false'].includes(clean(key))) issues.push(`${key} must be true or false.`);
  }
  const fields = { asr:'EXPO_PUBLIC_ASR_URL',tts:'EXPO_PUBLIC_TTS_URL',ttsPost:'EXPO_PUBLIC_TTS_POST_URL',
    score:'EXPO_PUBLIC_SCORE_URL',realtime:'EXPO_PUBLIC_REALTIME_ASR_URL',translate:'EXPO_PUBLIC_TRANSLATE_URL' };
  const endpoints = {};
  for (const [name,key] of Object.entries(fields)) {
    endpoints[name] = url(key,name==='realtime' ? ['wss:'] : ['https:'],name==='tts' || name==='translate' && !translationEnabled,legacy[name]);
    if (endpoints[name] && strict) {
      const host = new URL(endpoints[name]).hostname;
      if (!host.endsWith('.modal.run') || !host.startsWith(`${modalPrefix}-`)) issues.push(`${key} does not match the selected Modal app pin.`);
    }
  }
  const production = options.productionTargets;
  if (environment === 'staging' && production) {
    if (projectRef === production.supabaseProjectRef || supabaseUrl && new URL(supabaseUrl).hostname === `${production.supabaseProjectRef}.supabase.co`) issues.push('Staging must use a separate Supabase project.');
    if (Object.values(endpoints).some(value => value && new URL(value).hostname.startsWith(`${production.modalHostPrefix}-`))) issues.push('Staging must use a separate Modal app.');
  }
  if (clean('EXPO_PUBLIC_DEV_AUTH_BYPASS') === 'true') issues.push('Fake authentication is disabled in every environment.');
  return { environment,supabaseUrl,supabaseKey,endpoints,issues,configured:issues.length === 0 && !!supabaseUrl && publicKey };
}
module.exports = { resolveEnvironment };
