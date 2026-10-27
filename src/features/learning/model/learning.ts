import { parseIntake, type LearnerIntake } from './intake';
/** Preferences describe the experience, never a diagnosis or a clinical score. */
export type LearningProfile = {
  version:1; audience:'adult'|'child'; goal:'everyday'|'words'|'conversation'; minutes:3|5|8|10|15;
  quietMode:boolean;
  intake?:LearnerIntake;
};
export const DEFAULT_LEARNING:LearningProfile={version:1,audience:'adult',goal:'everyday',minutes:5,quietMode:false};
export const minuteOptions=(audience:LearningProfile['audience']):LearningProfile['minutes'][]=>audience==='child'?[3,5,8]:[5,10,15];
export function parseLearningProfile(value:unknown):LearningProfile {
  const p=value as LearningProfile;
  if(!p || p.version!==1 || !['adult','child'].includes(p.audience) || !['everyday','words','conversation'].includes(p.goal) ||
    !minuteOptions(p.audience).includes(p.minutes) || typeof p.quietMode!=='boolean') throw new Error('Learning preferences could not be read.');
  const intake=p.intake===undefined?undefined:parseIntake(p.intake);
  if(intake?.status==='complete'&&(intake.recipient==='child')!==(p.audience==='child'))throw new Error('Learner experience and setup must match.');
  return {version:1,audience:p.audience,goal:p.goal,minutes:p.minutes,quietMode:p.quietMode,...(intake?{intake}:{})};
}
export type LearningStep={id:string;prompt:string;example:string;choices?:{label:string;example:string}[];icon:'hand-wave-outline'|'cup-water'|'fruit-cherries'|'hand-heart-outline'|'account-voice'|'soccer'};
export type LearningActivity={id:string;title:string;description:string;language:'EN';audience:'adult'|'child';goal:LearningProfile['goal'];steps:LearningStep[]};
const needs:LearningStep[]=[
  {id:'hello',prompt:'Greet someone in a way that works for you.',example:'Hello',icon:'hand-wave-outline'},
  {id:'water',prompt:'Ask for something you need.',example:'I would like some water, please.',icon:'cup-water'},
  {id:'help',prompt:'Let someone know you need help.',example:'Please help me.',icon:'hand-heart-outline'},
];
export const ACTIVITIES:LearningActivity[]=[
  {id:'daily-needs',title:'Everyday requests',description:'Rehearse useful messages, at your own pace.',language:'EN',audience:'adult',goal:'everyday',steps:needs},
  {id:'personal-words',title:'Useful words',description:'Listen, practise or use a symbol. Choose your next step.',language:'EN',audience:'adult',goal:'words',steps:[
    {id:'water',prompt:'Listen to the word. Try it if you would like.',example:'Water',icon:'cup-water'},
    {id:'help',prompt:'Think of a time this word could be useful.',example:'Help',icon:'hand-heart-outline'},
    {id:'hello',prompt:'Choose a person you would like to greet.',example:'Hello',icon:'hand-wave-outline'},
  ]},
  {id:'introductions',title:'A conversation starter',description:'Practise a greeting and a question with someone you trust.',language:'EN',audience:'adult',goal:'conversation',steps:[
    needs[0],{id:'question',prompt:'Try a question, or listen to the example.',example:'How are you today?',icon:'account-voice'},
    {id:'turn',prompt:'Leave space for the other person to respond.',example:'It is nice to talk with you.',icon:'hand-heart-outline'},
  ]},
  {id:'market-play',title:'A trip to the market',description:'Choose, take turns and ask for things together.',language:'EN',audience:'child',goal:'everyday',steps:[
    {id:'greet',prompt:'Say hello, wave or point to greet your play partner.',example:'Hello!',icon:'hand-wave-outline'},
    {id:'choose',prompt:'What would you like? Point, choose or tell your partner.',example:'I would like some water.',choices:[{label:'Water',example:'I would like some water.'},{label:'Fruit',example:'I would like some fruit.'}],icon:'fruit-cherries'},
    {id:'thanks',prompt:'Finish your shopping trip in your own way.',example:'Thank you!',icon:'hand-heart-outline'},
  ]},
  {id:'discovery-play',title:'Discover useful words',description:'Explore three words with a grown-up.',language:'EN',audience:'child',goal:'words',steps:[
    {id:'water',prompt:'Find something you can drink from. Point, show it or try the word.',example:'Water',icon:'cup-water'},
    {id:'ball',prompt:'Find a ball, imagine one or show how it rolls.',example:'Ball',icon:'soccer'},
    {id:'help',prompt:'Take turns asking each other for help.',example:'Help, please.',icon:'hand-heart-outline'},
  ]},
  {id:'story-play',title:'Our little story',description:'Build a short story together. Every way of communicating counts.',language:'EN',audience:'child',goal:'conversation',steps:[
    {id:'start',prompt:'Who is in your story? Choose, point or tell your partner.',example:'A friend is here.',choices:[{label:'A friend',example:'My friend is here.'},{label:'A family member',example:'My family is here.'}],icon:'hand-wave-outline'},
    {id:'middle',prompt:'What happens next? Show or tell your partner.',example:'We play with a ball.',choices:[{label:'We play',example:'We play with a ball.'},{label:'We share a drink',example:'We share a drink.'}],icon:'soccer'},
    {id:'end',prompt:'Let your partner add an ending. Then take another turn.',example:'We had fun together.',icon:'hand-heart-outline'},
  ]},
];
export function dailyActivity(profile:LearningProfile):LearningActivity {
  return ACTIVITIES.find(a=>a.audience===profile.audience && a.goal===profile.goal)!;
}
export type Participation={version:1;id:string;activityId:string;audience:LearningProfile['audience'];goal:LearningProfile['goal'];language:'EN';createdAt:number;seconds:number;stepsTried:number;stepsSkipped:number;support:'independent'|'with-support';usefulness:'useful'|'unsure'|'not-today';assignmentId?:string};
export function parseParticipation(value:unknown):Participation {
  const p=value as Participation,activity=ACTIVITIES.find(a=>a.id===p?.activityId);
  if(!activity || p.version!==1 || typeof p.id!=='string' || !p.id || p.id.length>100 || p.audience!==activity.audience || p.goal!==activity.goal || p.language!=='EN' ||
    !Number.isFinite(p.createdAt) || !Number.isFinite(new Date(p.createdAt).getTime()) || !Number.isInteger(p.seconds) || p.seconds<0 ||
    !Number.isInteger(p.stepsTried) || p.stepsTried<0 || !Number.isInteger(p.stepsSkipped) || p.stepsSkipped<0 || p.stepsTried+p.stepsSkipped!==activity.steps.length ||
    !['independent','with-support'].includes(p.support) || !['useful','unsure','not-today'].includes(p.usefulness) || p.assignmentId!==undefined&&!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(p.assignmentId))throw new Error('Activity record could not be read.');
  return {version:1,id:p.id,activityId:p.activityId,audience:p.audience,goal:p.goal,language:'EN',createdAt:p.createdAt,seconds:p.seconds,stepsTried:p.stepsTried,stepsSkipped:p.stepsSkipped,support:p.support,usefulness:p.usefulness,...(p.assignmentId?{assignmentId:p.assignmentId}:{})};
}
/** Personal participation only. Never use these records as clinical accuracy. */
export function participationSummary(rows:Participation[],now=Date.now()) {
  const today=new Date(now).toDateString();
  const recent=rows.filter(r=>new Date(r.createdAt).toDateString()===today);
  return {sessions:recent.length,seconds:recent.reduce((n,r)=>n+r.seconds,0),tried:recent.reduce((n,r)=>n+r.stepsTried,0)};
}
