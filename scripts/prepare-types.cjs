/* Expo normally generates these when the dev server starts. CI has no server.
 * Use the locked SDK's own generator so new routes are checked on a fresh clone.
 * Revisit this adapter when upgrading Expo Router. Never hand-edit router.d.ts.
 */
const fs=require('node:fs'),path=require('node:path');
const app=path.resolve(__dirname,'../app');
function list(dir) { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?list(path.join(dir,item.name)):[path.join(dir,item.name)]); }
const keys=list(app).filter(file=>/\.[jt]sx?$/.test(file)).map(file=>'./'+path.relative(app,file).replaceAll('\\','/'));
process.env.EXPO_ROUTER_APP_ROOT=app;
const context=()=>({});context.keys=()=>keys;
const {getTypedRoutesDeclarationFile}=require('expo-router/build/typed-routes/generate');
const declaration=getTypedRoutesDeclarationFile(context);
if(!declaration || !declaration.includes('/auth/callback')) throw new Error('Expo route type generation failed; check the Router adapter.');
const output=path.resolve(__dirname,'../.expo/types');fs.mkdirSync(output,{recursive:true});
fs.writeFileSync(path.join(output,'router.d.ts'),declaration);
fs.writeFileSync(path.resolve(__dirname,'../expo-env.d.ts'),'/// <reference types="expo/types" />\n');
process.stdout.write(`Generated types for ${keys.length} route files.\n`);
