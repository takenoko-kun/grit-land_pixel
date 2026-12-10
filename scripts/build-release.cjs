/* Export one standalone HTML file. Keep accepted character art; omit developer face trials. */
'use strict';
function buildRelease(html,artSource){
  const flag='const DEVELOPER_TOOLS = true;';
  const devScript='<script src="dev/debug-tools.js" data-dev-only></script>';
  const artScript='<script src="art/character-art.js"></script>';
  if(typeof artSource!=='string'||!artSource.includes('createCharacterArt')||/<\/script/i.test(artSource))throw Error('Valid runtime character art required');
  if([flag,devScript,artScript,'<script>'].some(marker=>html.split(marker).length!==2))throw Error('Release markers changed: inspect the release build before exporting.');
  return html.replace(flag,'const DEVELOPER_TOOLS = false;').replace(devScript,'').replace(artScript,'').replace('<script>',()=>'<script>\n'+artSource+'\n;\n');
}
module.exports={buildRelease};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const root=path.resolve(__dirname,'..'),output=path.resolve(process.argv[2]||path.join(root,'dist'));
  fs.mkdirSync(output,{recursive:true});
  const html=buildRelease(fs.readFileSync(path.join(root,'index.html'),'utf8'),fs.readFileSync(path.join(root,'art','character-art.js'),'utf8'));
  fs.writeFileSync(path.join(output,'index.html'),html,'utf8');
  console.log('Release exported: '+path.join(output,'index.html'));
}
