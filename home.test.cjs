const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const html=fs.readFileSync('home.html','utf8')
const script=html.split('<script>')[1].split('</script>')[0]
const elems={}
for(const id of html.matchAll(/id="([^"]+)"/g)) elems['#'+id[1]]={value:'',addEventListener(_,fn){this.run=fn}}
elems['#kwh'].querySelector=k=>elems[k]
vm.runInNewContext(script,{document:{getElementById:()=>elems['#kwh']}})
const count=()=> (elems['#kw-list'].innerHTML.match(/<details/g)||[]).length
assert.equal(count(),14)
elems['#kw-day'].value='水'
elems['#kw-day'].run()
assert.equal(count(),2)
elems['#kw-area'].value='東京都'
elems['#kw-area'].run()
assert.equal(count(),1)
elems['#kw-reset'].run()
assert.equal(count(),14)
for(const [,id] of html.matchAll(/href="#([^"]+)"/g))assert.ok(elems['#'+id])
console.log('検索・リセット・ページ内リンク OK')
assert.ok(html.includes('width:min(94vw,1440px)'))
assert.ok(html.includes('margin-inline:calc(50% - min(47vw,720px))'))
assert.ok(html.includes('@media(min-width:768px)'))
assert.match(html,/href="https:\/\/kiwiya\.base\.shop\/" target="_blank" rel="noopener noreferrer"/)
assert.ok(!html.includes('/blog/35583/'))
