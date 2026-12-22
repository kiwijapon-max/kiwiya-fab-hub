'use strict'
const fields='id,date,time,area,shop,title,format,status'.split(',')
function parse(text){
  const rows=[]
  let row=[], value='', quoted=false, closed=false
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
  for(let i=0;i<text.length;i++){
    const ch=text[i]
    if(quoted){
      if(ch!=='"') value+=ch
      else if(text[i+1]==='"'){value+='"'; i++}
      else {quoted=false;closed=true}
    }else if(ch===','||ch==='\n'){
      row.push(value.trim()); value=''; closed=false
      if(ch==='\n'){
        if(row.length>1||row[0]) rows.push(row)
        row=[]
      }
    }else if(ch==='"'&&!value&&!closed) quoted=true
    else if(closed||ch==='"') throw Error('CSVの引用符を確認してください')
    else value+=ch
  }
  if(quoted||rows.shift()?.join(',')!==fields.join(',')||!rows.length)
    throw Error('見本と同じ列順で1件以上の予定を入れてください')
  const seen=new Set()
  return rows.map((r,i)=>{
    const e=Object.fromEntries(fields.map((k,j)=>[k,r[j]]))
    const d=new Date(e.date+'T00:00:00Z')
    if(r.length!==fields.length||r.some(v=>!v||v.length>200)||seen.has(e.id)||
      !/^20\d\d-\d\d-\d\d$/.test(e.date)||isNaN(d)||d.toISOString().slice(0,10)!==e.date||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time)||!['開催','中止'].includes(e.status))
      throw Error((i+1)+'件目のID重複、空欄、日付、時刻、状態を確認してください')
    seen.add(e.id)
    return e
  })
}
function merge(old,incoming){
  const remaining=new Map(old.map(e=>[e.id,e]))
  let added=0,changed=0
  for(const e of incoming){
    const prior=remaining.get(e.id)
    if(!prior) added++
    else if(fields.some(k=>prior[k]!==e[k])) changed++
    remaining.delete(e.id)
  }
  const missing=[...remaining.values()].map(e=>e.status==='中止'?e:{...e,status:'要確認'})
  return {events:incoming.concat(missing),added,changed}
}
function weekday(date){return '日月火水木金土'[new Date(date+'T00:00:00Z').getUTCDay()]}
function match(e,area,day,word,format){
  return e.area.includes(area)&&(!day||day===weekday(e.date))&&(!format||e.format===format)&&
    [e.shop,e.title,e.area,e.format].join(' ').toLowerCase().includes(word.trim().toLowerCase())
}
if(typeof module!=='undefined') module.exports={parse,merge,match}
