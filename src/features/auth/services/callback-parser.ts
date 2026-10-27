export type CallbackCredentials = { mode:'code'; code:string } | { mode:'otp'; tokenHash:string; type:'signup'|'email'|'recovery' } |
  { mode:'tokens'; accessToken:string; refreshToken:string; recovery:boolean };

/** Parse only the app's intended callback; never echo credentials in an error. */
export function parseAuthCallback(raw: string, redirect: string): CallbackCredentials {
  const fail = () => new Error('This email link is invalid or expired. Request a new link.');
  let url: URL, expected: URL;
  try { url=new URL(raw); expected=new URL(redirect); } catch { throw fail(); }
  if (url.protocol!==expected.protocol || url.host!==expected.host || url.pathname.replace(/\/$/,'')!==expected.pathname.replace(/\/$/,'')) throw fail();
  const query=url.searchParams, fragment=new URLSearchParams(url.hash.slice(1));
  for (const key of ['code','token_hash','type','access_token','refresh_token','error']) {
    if (query.getAll(key).length+fragment.getAll(key).length>1) throw fail();
  }
  const get=(key:string) => query.get(key) ?? fragment.get(key);
  if (get('error')) throw fail();
  const code=get('code'), hash=get('token_hash'), access=get('access_token'), refresh=get('refresh_token');
  if ([!!code,!!hash,!!access || !!refresh].filter(Boolean).length!==1) throw fail();
  if (code) return { mode:'code',code };
  const type=get('type');
  if (hash && (type==='signup' || type==='email' || type==='recovery')) return {mode:'otp',tokenHash:hash,type};
  if (access && refresh && (type==='signup' || type==='recovery' || !type)) return {mode:'tokens',accessToken:access,refreshToken:refresh,recovery:type==='recovery'};
  throw fail();
}
