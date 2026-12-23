;(()=>{
function blocks({intro,sections}){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const paragraphs=s=>s.trim().split(/\n\s*\n/).filter(Boolean).map(p=>
    '<!-- wp:paragraph -->\n<p>'+escape(p).replaceAll('\n','<br>')+'</p>\n<!-- /wp:paragraph -->')
  const parts=paragraphs(intro)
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
if(typeof document==='undefined'){module.exports={blocks,post};return}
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
</style><h1>FaB 記事作成</h1><main><section>
<label>記事の種類<select></select></label>
<label>タイトル<input></label><label>本文・導入<textarea rows="5"></textarea></label>
<div></div><button type="button"></button> <output aria-live="polite"></output>
</section><article></article></main>`
const get=s=>root.querySelector(s)
const select=get('select'),fields=get('div'),button=get('button'),msg=get('output')
const connected=!!window.wp?.apiFetch
button.textContent=connected?'WordPress に下書き保存':'本文をコピー'
for(const name of Object.keys(templates))select.add(new Option(name,name))
const data=()=>({title:get('input').value,intro:get('textarea').value,
  sections:[...fields.children].filter(label=>!label.hidden).map(label=>[label.firstChild.data,label.lastChild.value])})
function preview(){
  const article=get('article')
  article.innerHTML='<h2></h2>'+blocks(data())
  get('article h2').textContent=data().title||'プレビュー'
}
select.onchange=()=>{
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
root.oninput=preview
select.onchange()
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
