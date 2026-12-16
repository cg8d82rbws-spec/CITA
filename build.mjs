import {readFileSync as read,writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs'
const html=read('index.html','utf8').replace('/*business*/',()=>read('business.js','utf8')).replace('</style>',()=>read('business.css','utf8')+'</style>').replace('<!--brand-mark-->',read('logo.svg','utf8').trim())
new Function(html.split('<script>')[1].split('</script>')[0])
mkdirSync('dist/server',{recursive:true})
write('dist/server/index.js',read('worker.js','utf8')+'\nconst HTML='+JSON.stringify(html)+',PHOTO='+JSON.stringify(read('hero.svg').toString('base64')))
copyFileSync('storage.js','dist/server/storage.js')
