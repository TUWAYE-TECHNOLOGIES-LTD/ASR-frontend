/* Static imports, re-exports and literal requires only. This report is evidence
 * for review, not permission to delete routes or dynamically referenced files. */
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const folders=['app','src','services','hooks','components','utils','store','types','constants','contexts','lib'];
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?walk(path.join(dir,item.name)):[path.join(dir,item.name)]);
const files=folders.flatMap(dir=>fs.existsSync(path.join(root,dir))?walk(path.join(root,dir)):[]).filter(file=>/\.[cm]?[jt]sx?$/.test(file));
const relative=file=>path.relative(root,file).replaceAll('\\','/');
const edges=[],missing=[];
for(const file of files) {
  const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  const inspect=node=>{
    let specifier;
    if(ts.isImportDeclaration(node)||ts.isExportDeclaration(node)) specifier=node.moduleSpecifier;
    if(ts.isCallExpression(node) && (node.expression.kind===ts.SyntaxKind.ImportKeyword || ts.isIdentifier(node.expression)&&node.expression.text==='require')) specifier=node.arguments[0];
    if(specifier && ts.isStringLiteral(specifier) && (specifier.text.startsWith('.') || specifier.text.startsWith('@/'))) {
      const base=specifier.text.startsWith('@/')?path.join(root,specifier.text.slice(2)):path.resolve(path.dirname(file),specifier.text);
      const target=[base,...['.ts','.tsx','.js','.jsx','.cjs','.json','/index.ts','/index.tsx','/index.js'].map(ext=>base+ext)].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
      if(target) edges.push({from:relative(file),to:relative(target)}); else missing.push({file:relative(file),import:specifier.text});
    }
    ts.forEachChild(node,inspect);
  };inspect(source);
}
const routes=files.filter(file=>relative(file).startsWith('app/')).map(relative).sort();
const inbound=new Set(edges.map(edge=>edge.to));
const reviewCandidates=files.map(relative).filter(file=>!file.startsWith('app/')&&!inbound.has(file)).sort();
const report={routes,reviewCandidates,missing,edges:edges.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to))};
if(process.argv.includes('--write')) fs.writeFileSync(path.join(root,'../docs/app-module-inventory.json'),JSON.stringify(report,null,2)+'\n');
process.stdout.write(`${routes.length} route files; ${edges.length} local references; ${missing.length} unresolved references.\n`);
if(missing.length) { process.stderr.write(JSON.stringify(missing,null,2)+'\n');process.exitCode=1; }
