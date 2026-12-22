'use strict'
const $=id=>document.getElementById(id)
const tabs=[...document.querySelectorAll('nav button')]
const pages=[...document.querySelectorAll('section')]
const captions=[
 ['次の大会を探そう。','曜日とエリアで、遊べるお店を見つけよう。'],
 ['FaBを始めよう。','初めてお店に行く前に、知っておきたいこと。'],
 ['大型大会のデッキ','入賞者の構成をチェック。'],
 ['イベント取込管理','CSVから開催情報をまとめて更新。']
]
function show(i){
 tabs.forEach((b,j)=>{b.classList.toggle('on',i===j);pages[j].hidden=i!==j})
 $('title').textContent=captions[i][0]
 $('lead').textContent=captions[i][1]
 if(!i) render()
 window.scrollTo(0,0)
}
tabs.forEach((b,i)=>b.onclick=()=>show(i))
const iso=ms=>new Date(ms).toISOString().slice(0,10)
const today=(offset=0)=>iso(Date.now()+32400000+offset*86400000)
const stores=[
 ['東京都','秋葉原','平日対戦会','CC'],['大阪府','難波','はじめての体験会','体験会'],
 ['愛知県','名駅','フリー対戦','Silver Age'],['福岡県','天神','週末練習会','CC'],
 ['東京都','池袋','ヒーロー交流会','CC'],['大阪府','梅田','週末体験会','体験会'],
 ['神奈川県','横浜','定例大会','Silver Age']
]
function samples(){
 return Array.from({length:28},(_,i)=>{
  const [area,shop,title,format]=stores[i%7]
  return {id:String(i),area,shop:shop+'サンプル店',title:title.replace(/平日|週末/,''),format,date:today(i),time:i%2?'14:00':'19:00',status:'開催'}
 })
}
const key='kiwiya-events-v1'
let saved=null
try{saved=JSON.parse(localStorage.getItem(key))}catch{}
let events=saved?.events||samples(), period=''
const periods=['今日','明日','今週末',...'月火水木金土日']
for(const label of [...periods,'条件クリア']){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=()=>{
  if(label==='条件クリア') clearFilters()
  else {period=period===label?'':label;$('date').value=''}
  render()
 }
 $('days').append(b)
}
function clearFilters(){
 period=''
 for(const k of ['date','word','format','area']) $(k).value=''
}
for(const k of ['date','word','format','area']) $(k).oninput=()=>{if(k==='date')period='';render()}
$('all').onchange=render
$('try').onclick=()=>{clearFilters();$('word').value='体験会';show(0)}
function escapeHtml(v){
 return v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
function card(e){
 const [year,m,d]=e.date.split('-')
 return '<article class="event"><div class="date"><small>'+year+'</small><b>'+Number(m)+'/'+Number(d)+'</b>'+weekday(e.date)+'曜</div><div><small>'+e.time+'　'+escapeHtml(e.area)+'</small><h2>'+escapeHtml(e.title)+'</h2>'+escapeHtml(e.shop)+'</div><span class="tag">'+escapeHtml(e.format)+'</span>'+
 (e.status==='開催'?'':'<b class="warn">'+e.status+'</b>')+'</article>'
}
function render(){
 const now=today(), sat=today((6-new Date(now+'T00:00:00Z').getUTCDay())%7)
 const weekend=weekday(now)==='日'?[now]:[sat,iso(Date.parse(sat)+86400000)]
 const exact=$('date').value||(period==='今日'?now:period==='明日'?today(1):'')
 const rows=events.filter(e=>
   ($('all').checked||e.status==='開催')&&
   (exact?e.date===exact:e.date>=now)&&
   (period!=='今週末'||weekend.includes(e.date))&&
   match(e,$('area').value,period.length===1?period:'',$('word').value,$('format').value))
 rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 for(const b of $('days').children)b.classList.toggle('on',period===b.textContent)
 $('count').textContent=(saved?'取込済み':'架空の見本')+'　'+rows.length+'件'
 $('results').innerHTML=rows.map(card).join('')||'<article>該当する大会がありません。日付や検索条件を変えてみてください。</article>'
}
function refresh(){
 for(const k of ['area','format']){
  const prev=$(k).value
  $(k).replaceChildren(new Option(k==='area'?'全国':'全形式',''))
  for(const v of new Set(events.map(e=>e[k]))) $(k).add(new Option(v,v))
  if(events.some(e=>e[k]===prev)) $(k).value=prev
 }
 const issues=events.filter(e=>e.status!=='開催')
 $('report').innerHTML=saved?'全'+events.length+'件　新規 '+saved.added+'件　更新 '+saved.changed+'件　中止・要確認 '+issues.length+'件'+issues.map(card).join(''):'見本を表示中です。'
 render()
}
for(const [rank,hero,list] of [['優勝','Bravo, Showstopper','3 × Crippling Crush\n3 × Spinal Crush'],['準優勝','Dorinthea Ironsong','3 × Steelblade Supremacy\n3 × Ironsong Response']]){
 $('decks').insertAdjacentHTML('beforeend','<details><summary>キウイ杯（架空）　'+rank+'　'+hero+'</summary><p>採用カード抜粋\n'+list+'</p></details>')
}
let timer,session=0
function stop(){
 session++;clearInterval(timer);$('info').textContent='自動同期は停止中です。'
}
function importText(text){
 const next=merge(saved?.events||[],parse(text))
 if(JSON.stringify(next.events)!==JSON.stringify(saved?.events)){
  localStorage.setItem(key,JSON.stringify(next))
  saved=next;events=next.events;refresh()
 }
}
async function loadFile(getFile,token,watch){
 try{
  const file=await getFile()
  if(file.size>2000000) throw Error('CSVは2MBまでです')
  const text=await file.text()
  if(token!==session)return
  importText(text)
  $('info').textContent=(watch?'自動同期中':'取込完了')+'　'+file.name+'　確認 '+new Date().toLocaleTimeString('ja-JP')
 }catch(e){
  if(token===session){stop();$('info').textContent='取込停止・前回データを保持　'+e.message}
 }
}
$('watch').onclick=async()=>{
 if(!window.showOpenFilePicker){$('info').textContent='このブラウザでは「1回だけ取り込む」をお使いください。';return}
 stop()
 const token=session
 try{
  const [handle]=await window.showOpenFilePicker()
  const run=()=>loadFile(()=>handle.getFile(),token,true)
  await run()
  if(session===token)timer=setInterval(run,60000)
 }catch(e){$('info').textContent='自動同期を開始できませんでした。1回だけの取込も利用できます。'}
}
$('once').onclick=()=>$('file').click()
$('file').onchange=()=>{
 const file=$('file').files[0]
 if(file){stop();loadFile(()=>file,session,false)}
 $('file').value=''
}
$('stop').onclick=stop
$('reset').onclick=()=>{
 if(!confirm('このブラウザの取込データを削除しますか？'))return
 stop();localStorage.removeItem(key);saved=null;events=samples();clearFilters();refresh()
}
stop();refresh();show(0)
