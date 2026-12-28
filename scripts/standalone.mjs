import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
const dir='dist/assets/'
const files=await readdir(dir)
const get=async suffix=>readFile(dir+files.find(name=>name.endsWith(suffix)),'utf8')
let html=await readFile('dist/index.html','utf8')
let css=await get('.css')
let js=await get('.js')
for(const file of files){
  if(!/\.(mp3|woff2)$/.test(file))continue
  const mime=file.endsWith('mp3')?'audio/mpeg':'font/woff2'
  const data='data:'+mime+';base64,'+(await readFile(dir+file)).toString('base64')
  const url='/assets/'+file
  if(mime==='audio/mpeg')js=js.replaceAll(url,data)
  else css=css.replaceAll(url,data)
}
const licenses=await readFile('dist/LICENSES.txt','utf8')
html=html.replace(/<script type="module"[^>]*><\/script>/,'')
  .replace(/<link rel="stylesheet"[^>]*>/,()=>'<style>'+css+'</style>')
  .replace('</body>',()=>'<script type="text/plain" id="licenses">'+licenses+'</script>\n<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>\n</body>')
await mkdir('release',{recursive:true})
await writeFile('release/吹梦到西洲.html',html)
console.log('release/吹梦到西洲.html', (Buffer.byteLength(html)/1e6).toFixed(2),'MB')
