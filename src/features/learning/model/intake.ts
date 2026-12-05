/** Optional self-report used for setup, never diagnosis or clinical severity. */
export const LANGUAGE_OPTIONS=['EN','LG','SW'] as const;
export type IntakeLanguage=typeof LANGUAGE_OPTIONS[number];
export type LearnerIntake={version:1;status:'deferred'}|{
  version:1;status:'complete';recipient:'self'|'child'|'supported-adult';
  ageBand:'under6'|'6to12'|'13to17'|'18to64'|'65plus'|'prefer-not';
  languages:IntakeLanguage[];interfaceLanguage:IntakeLanguage;speechLanguage:IntakeLanguage;
  communication:'speech'|'typing'|'symbols'|'mixed';withSupport:boolean;noticeAccepted:true;
};
export function parseIntake(value:unknown):LearnerIntake {
  const p=value as Record<string,unknown>;
  if(!p||p.version!==1)throw new Error('Learner setup could not be read.');
  if(p.status==='deferred'&&Object.keys(p).every(key=>['version','status'].includes(key)))return {version:1,status:'deferred'};
  const keys=['version','status','recipient','ageBand','languages','interfaceLanguage','speechLanguage','communication','withSupport','noticeAccepted'];
  if(p.status!=='complete'||!['self','child','supported-adult'].includes(String(p.recipient))||
    !['under6','6to12','13to17','18to64','65plus','prefer-not'].includes(String(p.ageBand))||
    !Array.isArray(p.languages)||!p.languages.length||p.languages.length>3||new Set(p.languages).size!==p.languages.length||
    p.languages.some(code=>!LANGUAGE_OPTIONS.includes(code))||!LANGUAGE_OPTIONS.includes(p.interfaceLanguage as IntakeLanguage)||
    !p.languages.includes(p.speechLanguage)||!['speech','typing','symbols','mixed'].includes(String(p.communication))||
    typeof p.withSupport!=='boolean'||p.noticeAccepted!==true||Object.keys(p).some(key=>!keys.includes(key))||
    (p.recipient==='child'&&['18to64','65plus'].includes(String(p.ageBand)))||
    (p.recipient!=='child'&&['under6','6to12','13to17'].includes(String(p.ageBand))))throw new Error('Please review your learner setup answers.');
  return {...p,languages:[...p.languages]} as LearnerIntake;
}
