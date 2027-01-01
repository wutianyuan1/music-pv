import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'

export default defineConfig({
  // All shots share one GPU pipeline and one 60 Hz table. A seek never needs a lazy download.
  build:{chunkSizeWarningLimit:1400,modulePreload:false},
  plugins:[{
    name:'credit-local-libraries',
    generateBundle(){
      const names=['three','@fontsource/ma-shan-zheng','@fontsource/zhi-mang-xing','@fontsource/noto-serif-sc']
      const source=names.map(name=>name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')).join('\n\n')
      this.emitFile({type:'asset',fileName:'LICENSES.txt',source})
    }
  }]
})
