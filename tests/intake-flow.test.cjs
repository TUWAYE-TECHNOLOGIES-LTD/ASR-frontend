const {test,beforeEach,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
for(const ext of ['.ts','.tsx'])require.extensions[ext]=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true},
}).outputText,f);
let slots,cursor,effects,profile,persisted,route,navigations,writes,saveFailure;
const React={createContext:()=>({Provider:'Provider'}),createElement:(type,props,...children)=>({type,props:props??{},children}),
 useContext:()=>profile,useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],value=>{slots[i]=typeof value==='function'?value(slots[i]):value;}];},
 useRef:initial=>{const i=cursor++;return slots[i]??(slots[i]={current:initial});},useEffect:effect=>{cursor++;effects.push(effect);}};
const controls={getState:()=>({clear:()=>{}})};
const original=Module._load;
Module._load=function(name,parent,...rest){
 if(name==='react')return React;
 if(name==='react-native')return {View:'View',Text:'Text',TextInput:'TextInput',Switch:'Switch',Alert:{alert:()=>{}},AppState:{addEventListener:()=>({remove(){}})}};
 if(name==='expo-router')return {Redirect:'Redirect',useSegments:()=>['(app)',route],useRouter:()=>({replace:path=>navigations.push(path),push(){}})};
 if(name.endsWith('/contexts/LanguageContext'))return {useLang:()=>({lang:'EN',interfaceLang:'EN',applyPreferences(){}})};
 if(name.endsWith('/hooks/useLearning'))return {useLearning:()=>({profile,error:'',retry(){}})};
 if(name.endsWith('/hooks/usePayment'))return {usePayment:()=>({isPremium:false,planType:'free'})};
 if(name.endsWith('/services/account-storage'))return {captureAccount:()=>({assertCurrent(){}})};
 if(name.endsWith('/services/adult-controls'))return {useAdultControls:Object.assign(()=>null,controls),adultControlsAvailable:()=>false};
 if(name.endsWith('/services/learning.repository'))return {saveLearningProfile:async value=>{if(saveFailure)throw new Error('disk full');persisted=value;writes++;},syncLearning:async()=>{}};
 if(name.endsWith('/components/DashboardPage'))return {DashboardPage:'DashboardPage',DashboardPanel:'Panel',SectionHeading:'SectionHeading'};
 if(name.endsWith('/LearningUI'))return {Action:'Action',Loading:'Loading',Page:'Page',ui:{}};
 return original.call(this,name,parent,...rest);
};
const {DEFAULT_LEARNING}=require('../src/features/learning/model/learning.ts');
const {ExperienceBoundary}=require('../src/features/learning/components/ExperienceBoundary.tsx');
const Intake=require('../src/features/learning/screens/IntakeScreen.tsx').default;
function render(component,props={}){cursor=0;effects=[];const tree=component(props);for(const effect of effects)effect();return tree;}
function find(tree,predicate){if(!tree||typeof tree!=='object')return undefined;if(predicate(tree))return tree;for(const child of (tree.children??[]).flat(Infinity)){const found=find(child,predicate);if(found)return found;}}
beforeEach(()=>{slots=[];effects=[];profile={...DEFAULT_LEARNING};persisted=null;route='intake';navigations=[];writes=0;saveFailure=false;});
after(()=>{Module._load=original;});
test('setup redirect keeps the tab navigator mounted under a loading overlay',()=>{
 route='home';const navigator={type:'Navigator',props:{},children:[]};
 const tree=render(ExperienceBoundary,{children:navigator});
 assert.ok(find(tree,node=>node===navigator));assert.equal(find(tree,node=>node.type==='Redirect').props.href,'/(app)/intake');
});
test('completed or deferred setup never triggers the automatic questionnaire redirect',()=>{
 route='home';
 for(const status of ['complete','deferred']){
  slots=[];profile={...DEFAULT_LEARNING,intake:{version:1,status}};
  const tree=render(ExperienceBoundary,{children:{type:'Navigator',props:{},children:[]}});
  assert.equal(find(tree,node=>node.type==='Redirect'),undefined);
 }
});
test('Later waits for the parent profile before navigating and preserves the current plan',async()=>{
 profile={...profile,minutes:10};render(Intake);let tree=render(Intake);
 find(tree,node=>node.props.label==='Keep my current plan · set up later').props.onPress();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(writes,1);assert.equal(persisted.minutes,10);assert.equal(persisted.intake.status,'deferred');
 render(Intake);assert.deepEqual(navigations,[]);
 profile=persisted;render(Intake);assert.deepEqual(navigations,['/(app)/home']);
});
test('Later on an existing completed profile does not replace its answers',()=>{
 profile={...profile,intake:{version:1,status:'complete',recipient:'self',ageBand:'prefer-not',languages:['EN'],interfaceLanguage:'EN',speechLanguage:'EN',communication:'speech',withSupport:false,noticeAccepted:true}};
 render(Intake);const tree=render(Intake);find(tree,node=>node.props.label==='Keep my current plan · set up later').props.onPress();
 render(Intake);assert.equal(writes,0);assert.deepEqual(navigations,['/(app)/home']);
});
test('a failed local save stays on setup with a visible retry message',async()=>{
 saveFailure=true;render(Intake);const tree=render(Intake);find(tree,node=>node.props.label==='Keep my current plan · set up later').props.onPress();
 await new Promise(resolve=>setImmediate(resolve));const failed=render(Intake);
 assert.deepEqual(navigations,[]);assert.ok(find(failed,node=>node.children.includes('Setup could not be saved. Please review your answers and retry.')));
});
test('child first-time setup remains mounted while its saved profile becomes available',()=>{
 const navigator={type:'Navigator',props:{},children:[]};render(ExperienceBoundary,{children:navigator});
 profile={...profile,audience:'child',intake:{version:1,status:'deferred'}};
 const tree=render(ExperienceBoundary,{children:navigator});assert.ok(find(tree,node=>node===navigator));
});
test('Later returns a child learner directly to play home',async()=>{
 profile={...profile,audience:'child'};render(Intake);const tree=render(Intake);
 find(tree,node=>node.props.label==='Keep my current plan · set up later').props.onPress();
 await new Promise(resolve=>setImmediate(resolve));profile=persisted;render(Intake);
 assert.deepEqual(navigations,['/(app)/learning-today']);
});
