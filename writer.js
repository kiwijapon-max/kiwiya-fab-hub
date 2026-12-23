;(()=>{
function library(storage){
  const key='kiwi-writer.articles.v1'
  function list(){
    const rows=JSON.parse(storage.getItem(key)??'[]')
    if(!Array.isArray(rows))throw Error('一覧を読み込めません。')
    return rows
  }
  function change(item,remove){
    const rows=list()
    if(item.key){
      const index=rows.findIndex(row=>row.key===item.key)
      if(rows[index]?.revision!==item.revision)throw Error('別の画面で変更されました。一覧を再読み込みしてください。')
      rows.splice(index,1)
    }
    const next={...item,key:item.key||crypto.randomUUID(),revision:crypto.randomUUID(),updated:Date.now()}
    if(!remove)rows.unshift(next)
    storage.setItem(key,JSON.stringify(rows))
    return next
  }
  return {list,save:item=>change(item,false),remove:item=>change(item,true)}
}

function movie(value){
  let url
  try{url=new URL(value)}catch{}
  if(url?.protocol==='https:'&&!url.username&&!url.password){
    const host=url.hostname.replace(/^(www|m)\./,'')
    let id
    if(host==='youtu.be')id=url.pathname.slice(1)
    if(host==='youtube.com')id=url.pathname==='/watch'?url.searchParams.get('v'):
      url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
    if(id&&/^[a-zA-Z0-9_-]{11}$/.test(id)){
      const link='https://www.youtube.com/watch?v='+id
      return {link,html:`<!-- wp:embed {"url":"${link}","type":"video","providerNameSlug":"youtube","responsive":true} -->
<figure class="wp-block-embed is-type-video is-provider-youtube wp-block-embed-youtube"><div class="wp-block-embed__wrapper">
${link}
</div></figure>
<!-- /wp:embed -->`}
    }
    if(/\.mp4$/i.test(url.pathname)){
      const src=url.href.replaceAll('&','&amp;').replaceAll('"','&quot;')
      return {html:`<!-- wp:html -->
<video controls playsinline preload="none" style="width:100%" src="${src}"></video>
<!-- /wp:html -->`}
    }
  }
  throw Error('YouTube または HTTPS の MP4 直リンクを入力してください。')
}
function blocks({intro,sections,video}){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const paragraphs=s=>s.trim().split(/\n\s*\n/).filter(Boolean).map(p=>
    '<!-- wp:paragraph -->\n<p>'+escape(p).replaceAll('\n','<br>')+'</p>\n<!-- /wp:paragraph -->')
  const parts=paragraphs(intro)
  if(video)parts.push(movie(video).html)
  for(const [heading,body] of sections){
    if(!body.trim())continue
    parts.push('<!-- wp:heading -->\n<h2 class="wp-block-heading">'+escape(heading)+'</h2>\n<!-- /wp:heading -->',...paragraphs(body))
  }
  return parts.join('\n\n')
}
function post(data){
  const title=data.title.trim(),content=blocks(data)
  if(!title||!content)throw Error('タイトルと本文を入力してください。')
  return {title,content,status:'draft'}
}
if(typeof document==='undefined'){module.exports={blocks,post,library};return}
const root=document.getElementById('kiwi-writer')
const templates={
  '大会レポート':['開催概要','大会結果','注目の対戦','感想'],
  'デッキ紹介':['ヒーローとフォーマット','デッキリスト','基本の動き','対戦のコツ'],
  '初心者ガイド':['用意するもの','遊び方','よくある質問'],
  'お知らせ':['日時・場所','参加方法','注意事項']
}
root.innerHTML=`<style>
#kiwi-writer{max-width:1040px;margin:24px auto;padding:20px;background:white;color:#103450;font:16px/1.7 system-ui}
#kiwi-writer main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:24px}
#kiwi-writer :is(input,textarea,select){display:block;width:100%;max-width:none;box-sizing:border-box;margin:4px 0 14px;padding:8px;border:1px solid #9bb8be;border-radius:5px;font:inherit}
#kiwi-writer article{background:#eff8f6;padding:18px;overflow-wrap:anywhere}
#kiwi-writer button{background:#00685e;color:white;padding:12px 18px;border:0;border-radius:6px;cursor:pointer}
#kiwi-writer button:hover{background:#06493f}
#kiwi-writer aside{background:#f2f6fa;padding:16px;margin-bottom:22px;border-radius:10px}
#kiwi-writer .row{display:flex;align-items:center;gap:10px;border-top:1px solid #cfdee6;padding:10px 0}
#kiwi-writer .row span{flex:1;overflow-wrap:anywhere;white-space:pre-line}
#kiwi-writer .delete{color:#982b34;background:white}
#kiwi-writer nav{max-height:300px;overflow:auto}
#kiwi-writer output{display:block;color:#075c52}
#kiwi-writer [hidden]{display:none!important}
</style><h1>FaB 記事作成</h1>
<aside hidden><button id="new">＋ 新規記事</button>
<strong>記事一覧</strong>　このブラウザに保存した記事のみ
<nav></nav></aside><main><section>
<label>記事の種類<select></select></label>
<label>タイトル<input></label><label>本文・導入<textarea rows="5"></textarea></label>
<label>導入の下に動画を挿入（任意）<input type="url" placeholder="YouTube・ショート動画・MP4 の URL"></label>
<small>手元の MP4 は WordPress のメディアにアップロードし、ファイル URL を貼り付けてください。</small>
<div></div><button hidden id="save">記事を保存</button> <button id="send" type="button"></button> <output aria-live="polite"></output>
</section><article></article></main>`
const get=s=>root.querySelector(s)
const select=get('select'),fields=get('div'),button=get('#send'),msg=get('output')
const connected=!!window.wp?.apiFetch
button.textContent=connected?'WordPress に下書き保存':'本文をコピー'
for(const name of Object.keys(templates))select.add(new Option(name,name))
const data=()=>({type:select.value,video:get('input[type=url]').value.trim(),title:get('input').value,intro:get('textarea').value,
  sections:[...fields.children].filter(label=>!label.hidden).map(label=>[label.firstChild.data,label.lastChild.value])})
function preview(){
  const article=get('article')
  const item=data()
  article.innerHTML='<h2></h2>'+blocks({...item,video:''})
  if(item.video){
    const slot=document.createElement('div')
    try{
      const media=movie(item.video)
      if(media.link){
        const link=document.createElement('a')
        link.href=media.link
        link.target='_blank'
        link.rel='noopener noreferrer'
        link.textContent='▶ YouTube で動画を確認（WordPress では埋め込み）'
        slot.append(link)
      }else slot.innerHTML=media.html
    }catch(error){slot.textContent=error.message}
    article.insertBefore(slot,article.querySelector('.wp-block-heading'))
  }
  get('article h2').textContent=data().title||'プレビュー'
}
let previousType=select.value
select.onchange=()=>{
  if(previousType!==select.value&&Array.from(fields.children).some(l=>!l.hidden&&l.lastChild.value.trim())&&
    !confirm('種類を変更すると、現在の種類の見出し欄は保存・コピーの対象外になります。続けますか？')){
    select.value=previousType
    return
  }
  previousType=select.value
  for(const label of fields.children)label.hidden=true
  for(const name of templates[select.value]){
    let label=[...fields.children].find(l=>l.firstChild.data===name)
    if(!label){
      label=document.createElement('label')
      label.append(name,document.createElement('textarea'))
      label.lastChild.rows=3
    }
    label.hidden=false
    fields.append(label)
  }
  preview()
}
let dirty=false
root.oninput=()=>{dirty=true;msg.textContent='';preview()}

select.onchange()
if(!connected){
  const save=get('#save'),nav=get('nav')
  get('aside').hidden=save.hidden=false
  let current=null
  const db=()=>library(window.localStorage)
  function attempt(fn){
    try{fn()}catch(error){
      msg.textContent='操作できませんでした。'+error.message
      alert(msg.textContent)
    }
  }
  function openItem(item){
    if(dirty&&!confirm('未保存の変更を破棄して切り替えますか？'))return
    current=item
    fields.replaceChildren()
    select.value=item?.type||Object.keys(templates)[0]
    get('input').value=item?.title||''
    get('textarea').value=item?.intro||''
    get('input[type=url]').value=item?.video||''
    select.onchange()
    for(const label of fields.children){
      label.lastChild.value=item?.sections.find(([name])=>name===label.firstChild.data)?.[1]||''
    }
    save.textContent=item?'変更を保存':'記事を保存'
    dirty=false
    msg.textContent=''
    preview()
    get('input').focus()
  }
  function refresh(){
    const rows=db().list()
    nav.textContent=rows.length?'':'保存した記事はここに表示されます。'
    for(const row of rows){
      const line=document.createElement('div'),info=document.createElement('span')
      line.className='row'
      info.textContent=row.title+'\n'+row.type+'　'+new Date(row.updated).toLocaleString('ja-JP')
      const edit=document.createElement('button'),remove=document.createElement('button')
      edit.textContent='編集'
      edit.onclick=()=>openItem(row)
      remove.textContent='削除'
      remove.className='delete'
      remove.onclick=()=>attempt(()=>{
        const active=current?.key===row.key
        if(!confirm('「'+row.title+'」を削除しますか？'+(active&&dirty?'編集中の変更も失われます。':'')+'元に戻せません。'))return
        db().remove(row)
        if(active){dirty=false;openItem(null)}
        refresh()
      })
      line.append(info,edit,remove)
      nav.append(line)
    }
  }
  save.onclick=()=>attempt(()=>{
    const item=data()
    if(!item.title.trim())throw Error('タイトルを入力してください。')
    if(item.video)movie(item.video)
    current=db().save({...current,...item})
    dirty=false
    save.textContent='変更を保存'
    msg.textContent='このブラウザに保存しました。'
    refresh()
  })
  get('#new').onclick=()=>openItem(null)
  window.addEventListener('beforeunload',event=>{
    if(dirty){event.preventDefault();event.returnValue=true}
  })
  window.addEventListener('storage',()=>attempt(refresh))
  attempt(refresh)
}
let id
button.onclick=async()=>{
  button.disabled=true
  try{
    const payload=post(data())
    if(!connected){
      await navigator.clipboard.writeText(payload.content)
      msg.textContent='投稿のコードエディターに貼り付け、タイトルを別途入力してください。'
      return
    }
    const path='/wp/v2/posts'
    if(id && (await wp.apiFetch({path:path+'/'+id+'?context=edit'})).status!=='draft')
      throw Error('下書き以外は更新できません。')
    const saved=await wp.apiFetch({path:id?path+'/'+id:path,method:'POST',data:payload})
    id=saved.id
    const link=document.createElement('a')
    link.href='post.php?post='+id+'&action=edit'
    link.textContent='保存しました。投稿編集を開く'
    msg.replaceChildren(link)
  }catch(error){msg.textContent=error.message}
  finally{button.disabled=false}
}
})()
