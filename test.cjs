const {test}=require('node:test')
const assert=require('node:assert/strict')
const {parse,merge,match}=require('./events.js')
const row='t1,2027-01-06,19:00,東京都,"秋葉原,店",交流会,CC,開催'
const read=s=>parse('id,date,time,area,shop,title,format,status\r\n'+s)
test('引用符とJST曜日',()=>{
 const [e]=read(row)
 assert.equal(e.shop,'秋葉原,店')
 assert.ok(match(e,'東京','水','秋葉','CC'))
 assert.ok(!match(e,'','土','',''))
})
test('不正な入力は全体を拒否',()=>{
 for(const s of ['2027-02-29','2027-13-01'])assert.throws(()=>read(row.replace('2027-01-06',s)))
 for(const s of [row+'\n'+row,row.replace('19:00','24:01'),row.replace('開催','不明'),row.slice(0,-2)])assert.throws(()=>read(s))
})
test('再取込・変更・中止・消失',()=>{
 const first=read(row)
 assert.deepEqual(merge(first,first).events,first)
 const next=merge(first,read(row.replace('19:00','18:00').replace('開催','中止')))
 assert.equal(next.events.length,1)
 assert.equal(next.events[0].status,'中止')
 assert.equal(next.changed,1)
 assert.equal(merge(first,[]).events[0].status,'要確認')
})
test('ブラウザ操作の模擬テスト',()=>{
 const fs=require('node:fs'),vm=require('node:vm')
 class Element{
  value=''; children=[]; classList={toggle(){}}
  append(e){this.children.push(e)}
  add(e){this.append(e)}
  replaceChildren(...a){this.children=a}
  insertAdjacentHTML(){}
 }
 const elements={},tabs=Array.from({length:4},()=>new Element)
 const ctx=vm.createContext({
  document:{getElementById:k=>elements[k]??=new Element,querySelectorAll:()=>tabs,createElement:()=>new Element},
  window:{scrollTo(){}},Option:class{},clearInterval,localStorage:{setItem(){},getItem(){return null}}
 })
 for(const file of ['events.js','app.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx)
 assert.match(elements.count.textContent,/28件/)
 elements.days.children[4].onclick()
 assert.match(elements.count.textContent,/4件/)
 elements.try.onclick()
 assert.match(elements.count.textContent,/8件/)
 vm.runInContext('clearFilters()',ctx)
 ctx.importText(rowToCsv(row.replace('2027','2099').replace('交流会','<iframe>')))
 assert.match(elements.results.innerHTML,/&lt;iframe&gt;/)
 assert.throws(()=>ctx.importText('bad'))
 assert.match(elements.count.textContent,/1件/)
 function rowToCsv(r){return 'id,date,time,area,shop,title,format,status\n'+r}
})
