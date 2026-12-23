const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const code='/*! '+read('vendor/three.LICENSE.txt')+' */\n'+['vendor/three.min.js',...['core','furniture','marine','house','island','game'].map(file=>'src/'+file+'.js')].map(read).join('\n;\n');
const html=read('src/page.html').replace('/*STYLE*/',()=>read('src/look.css')).replace('/*CODE*/',()=>code.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync(path.join(__dirname,'index.html'),html);
console.log('Built offline index.html',Buffer.byteLength(html));
