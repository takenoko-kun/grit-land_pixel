/* Export the standalone game, without the development console or experimental art. */
'use strict';
function buildRelease(html){
  const flag='const DEVELOPER_TOOLS = true;';
  const script='<script src="dev/debug-tools.js" data-dev-only></script>';
  if(html.split(flag).length!==2||html.split(script).length!==2)throw Error('Developer markers changed: inspect the release build before exporting.');
  return html.replace(flag,'const DEVELOPER_TOOLS = false;').replace(script,'');
}
module.exports={buildRelease};
if(require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const root=path.resolve(__dirname,'..'),output=path.resolve(process.argv[2]||path.join(root,'dist'));
  fs.mkdirSync(output,{recursive:true});
  const html=buildRelease(fs.readFileSync(path.join(root,'index.html'),'utf8'));
  fs.writeFileSync(path.join(output,'index.html'),html,'utf8');
  console.log('Release exported: '+path.join(output,'index.html'));
}
