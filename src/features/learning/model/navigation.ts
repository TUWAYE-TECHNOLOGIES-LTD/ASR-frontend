/** Explicit root routes prevent a newly added screen becoming a surprise tab. */
export const APP_ROUTES=['communication-download','edit-details','essential-speak','home','intake','learning-session','learning-today','learning-setup','learning-care','learning-data','logout','notifications','overview','progress','settings','subscription','talk','communication/index','community/index','exercise','feedback/index','practice','profile/edit-details','profile/feedback','profile/index-fixed','profile/index','therapy/guardian','therapy/index','therapy/session-review'] as const;
export function primaryNavigation(child:boolean) {
  return [
    {name:'home',title:'Home',icon:'home-outline'},
    {name:child?'learning-session':'practice',title:child?'Play':'Practice',icon:child?'map-marker-path':'book-open-outline'},
    {name:child?'essential-speak':'communication/index',title:'Speak',icon:'message-text-outline'},
    {name:'progress',title:'Progress',icon:'chart-line'},
    {name:'therapy/index',title:'Therapy',icon:'hand-heart-outline'},
  ] as const;
}
export function childRoutePolicy(route:string,unlocked:boolean):'allow'|'speak'|'play-home'|'adult-controls' {
  if(route==='home'&&!unlocked)return 'play-home';
  if(unlocked || ['learning-today','learning-session','progress','essential-speak'].includes(route))return 'allow';
  if(route==='communication')return 'speak';
  return 'adult-controls';
}


