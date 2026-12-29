'use strict'
const $=id=>document.getElementById(id), icon=id=>'<svg><use href="#'+id+'"/></svg>'
const h=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const norm=t=>t.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ')
const pad=n=>String(n).padStart(2,'0'),types=['单词','词组','变形']
const hasRecording=x=>x.original&&Number.isInteger(x.r.a)&&x.r.t>x.r.a
const storageKey=bank.some(c=>c.items.some(r=>Number.isInteger(r.a)))?'ielts-local-v1':'ielts-demo-v1'
$('chapterCount').textContent=bank.length
const db=new Map(), chapters=bank.map(({items},ch)=>{
 let list=[]
 items.forEach((r,j)=>{
  let add=(w,z,type,original,kind='')=>{
   let id=ch+'-'+j+'-'+(original?'base':w),entry={id,w,z,type,original,kind,r,ch,j,ix:list.length}
   list.push(entry);db.set(id,entry)
  }
  add(r.w,r.z,r.w.includes(' ')?1:0,true)
  for(let [w,z] of r.phr)add(w,z,1,false)
  for(let [w,kind] of r.forms)add(w,r.z,2,false,kind)
 })
 return list
})
let st=Object.assign({ch:0,enabled:[true,true,true],bad:{},done:{},shuffle:false,zh:false,cn:false,speed:1,first:'',last:'',day:'',count:0},JSON.parse(localStorage.getItem(storageKey)||'{}'))
let review=false,filter=-1,session=null,chosen=[],timer,player,ctx,serial=0,replay=null
function toast(msg){clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=msg;timer=setTimeout(()=>$('notice').hidden=true,2700)}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(st))}catch{toast('本地存储空间不足，进度未保存')}stats()}
function date(){return new Date().toLocaleDateString()}
function stats(){$('badCount').textContent=Object.keys(st.bad).length;$('today').textContent=st.day===date()?st.count:0}
function stop(){serial++;if(player){try{player.stop()}catch{}player=null}window.chrome.webview.postMessage('stop|'+serial)}
function play(x,example=false){
 stop();let n=serial,r=x.r
 if(example&&!r.e){toast('此词没有独立的例句片段');return}
 if(!example&&!hasRecording(x)){window.chrome.webview.postMessage(['speak',n,st.speed<.9?-3:st.speed<1?-2:st.speed>1?2:-1,x.w].join('|'));return}
 ctx??=new AudioContext();ctx.resume()
 window.chrome.webview.postMessage(['clip',n,x.ch+1,example?r.e:r.a,example?r.u:r.t].join('|'))
}
window.chrome.webview.addEventListener('message',async e=>{
 let [id,b]=e.data.split('|')
 if(+id!==serial)return
 try{
  if(b==='error')throw Error()
  let arr=Uint8Array.from(atob(b),c=>c.charCodeAt(0))
  let buf=await ctx.decodeAudioData(arr.buffer)
  if(+id!==serial)return
  player=ctx.createBufferSource();player.buffer=buf;player.playbackRate.value=st.speed;player.connect(ctx.destination);player.start()
 }catch{toast('无法播放，请检查本地录音或 Windows 英语语音包')}
})
function showHome(mode=false){
 stop();session=null;review=mode;replay=null
 $('practice').hidden=true;$('home').hidden=false
 $('chapters').classList.toggle('on',!review);$('mistakes').classList.toggle('on',review)
 stats();renderSide();render()
}
$('chapters').onclick=()=>showHome()
$('mistakes').onclick=()=>{filter=-1;showHome(true)}
function mistakes(){return Object.keys(st.bad).map(k=>db.get(k)).filter(Boolean).sort((a,b)=>st.bad[b.id].at-st.bad[a.id].at)}
function renderSide(){
 let bad=mistakes(),s=$('side')
 s.innerHTML=(review?'<button data-ch="-1" class="'+(filter===-1?'on':'')+'">全部错词<small>'+bad.length+'</small></button>':'')+bank.map((c,i)=>{
 let num=review?bad.filter(x=>x.ch===i).length:c.items.length
 return '<button data-ch="'+i+'" class="'+((review?filter:st.ch)===i?'on':'')+'"><i>'+pad(i+1)+'</i>'+c.name+'<small>'+num+'</small></button>'
 }).join('')
 s.onclick=e=>{
  let el=e.target.closest('button');if(!el)return
  stop()
  if(review)filter=+el.dataset.ch
  else if(st.ch!==+el.dataset.ch){st.ch=+el.dataset.ch;st.first=st.last='';save()}
  s.querySelector('.on')?.classList.remove('on');el.classList.add('on');render()
 }
 s.querySelector('.on')?.scrollIntoView({block:'nearest'})
}
function field(id,name,placeholder){
 return '<div class="field"><label for="'+id+'">'+name+'</label><input autocomplete="off" spellcheck="false" id="'+id+'" placeholder="'+placeholder+'" value="'+h(st[id])+'"><div class="suggest" id="'+id+'List" hidden></div></div>'
}
function render(){
 let c=bank[st.ch],list=chapters[st.ch],main=$('content'),m=mistakes().filter(x=>filter===-1||x.ch===filter)
 let count=Object.keys(st.done).filter(k=>db.get(k)?.ch===st.ch).length
 main.scrollTop=0
 let title=review?(filter===-1?'全部错词':bank[filter].name):c.name
 let intro=review?'答对后仍保留记录，可以手动移除。':c.items.length+' 个基础词条　·　已练 '+count+' / '+list.length+' 题'
 main.innerHTML='<section><div class="hero"><div class="eyebrow">'+(review?'REVIEW':'CHAPTER '+pad(st.ch+1))+'</div><h1>'+title+'</h1><p>'+intro+'</p></div>'+
 '<div class="modes"><button id="listenMode">'+icon('sound')+'听音写英文</button><button id="cnMode">'+icon('book')+'看中文写英文</button></div>'+
 (review?'':'<div class="card setup"><div class="between"><h2>练习内容</h2><button class="link" id="all">恢复默认</button></div><div class="row types">'+types.map((t,i)=>'<button data-type="'+i+'"><i>'+icon('check')+'</i>'+t+' <small>'+list.filter(x=>x.type===i).length+'</small></button>').join('')+'</div><div class="between"><h3>练习范围</h3><button class="link" id="clear">整章</button></div><div class="range">'+field('first','起始词',c.items[0].w)+icon('go')+field('last','截止词',c.items.at(-1).w)+'</div><div class="info" id="hint"></div>')+
 '<div class="'+(review?'card setup between':'ctrl')+'"><div id="num"></div><label class="toggle push"><input type="checkbox" id="shuffle" '+(st.shuffle?'checked':'')+'>'+icon('shuffle')+'乱序</label><button class="secondary" id="resume" hidden>继续上次</button><button class="primary" id="begin">'+(review?'只练错词':'开始练习')+icon('go')+'</button></div>'+(review?'':'</div>')+
 '<div class="preview between"><h2>'+(review?'错词记录':'词表预览')+'<small id="total"></small></h2><div class="dim">'+(review?'按最近出错时间排序':'点击喇叭试听')+'</div></div><div class="card" id="list"></div></section>'
 for(let id of ['listenMode','cnMode'])$(id).onclick=()=>{stop();st.cn=id==='cnMode';save();refresh()}
 $('shuffle').onchange=()=>{st.shuffle=$('shuffle').checked;save();refresh()}
 $('begin').onclick=()=>start(chosen)
 $('resume').onclick=()=>resume()
 if(!review){
  $('clear').onclick=()=>{st.first=st.last='';save();render()}
  $('all').onclick=()=>{st.enabled=[true,true,true];st.shuffle=st.cn=false;$('clear').click()}
  for(let btn of main.querySelectorAll('[data-type]'))btn.onclick=()=>{let i=+btn.dataset.type;st.enabled[i]=!st.enabled[i];save();refresh()}
  for(let id of ['first','last'])bind(id,list)
 }
 refresh()
}
function bind(id,list){
 const input=$(id),menu=$(id+'List')
 let options=[],pos=-1
 function pick(o){if(!o)return;input.value=st[id]=o.w;menu.hidden=true;save();refresh()}
 function suggest(){
  let q=norm(input.value)
  options=list.filter(x=>norm(x.w).includes(q)).sort((a,b)=>norm(a.w).indexOf(q)-norm(b.w).indexOf(q)).slice(0,40)
  pos=-1;menu.innerHTML=options.map((x,i)=>'<button tabindex="-1" data-i="'+i+'">'+h(x.w)+'<small>'+types[x.type]+' · '+(x.j+1)+'</small></button>').join('')
  menu.hidden=!options.length;menu.scrollTop=0
  if(!menu.hidden&&input.getBoundingClientRect().bottom+205>innerHeight){menu.style.top='auto';menu.style.bottom='calc(100% + 6px)'}else{menu.style.top='';menu.style.bottom=''}
 }
 input.oninput=()=>{st[id]=input.value;save();suggest();refresh()}
 input.onfocus=suggest;input.onblur=()=>menu.hidden=true
 menu.onmousedown=e=>{e.preventDefault();let b=e.target.closest('button');if(b)pick(options[+b.dataset.i])}
 input.onkeydown=e=>{
  if(e.key==='Escape'){menu.hidden=true;return}
  if(e.key==='Enter'){e.preventDefault();if(!menu.hidden)pick(options[Math.max(pos,0)]);input.blur();return}
  if(!['ArrowDown','ArrowUp'].includes(e.key)||menu.hidden)return
  e.preventDefault();pos=(pos+(e.key==='ArrowDown'?1:-1)+options.length)%options.length
  menu.querySelector('.sel')?.classList.remove('sel');let item=menu.children[pos];item.classList.add('sel');item.scrollIntoView({block:'nearest'})
 }
}
function resolve(list,val,last){
 let q=norm(val);if(!q)return last?list.length-1:0
 let x=list.find(x=>norm(x.w)===q)
 if(!x)return -1
 if(last&&x.original&&norm(st.first)!==q)return list.findLastIndex(y=>y.j===x.j)
 return x.ix
}
function refresh(){
 for(let id of ['listenMode','cnMode']){
  let selected=st.cn===(id==='cnMode')
  $(id).classList.toggle('active',selected);$(id).setAttribute('aria-pressed',selected)
 }
 let error=''
 if(review)chosen=mistakes().filter(x=>filter===-1||x.ch===filter)
 else{
  document.querySelectorAll('[data-type]').forEach((b,i)=>{b.classList.toggle('active',st.enabled[i]);b.setAttribute('aria-pressed',st.enabled[i])})
  let list=chapters[st.ch],a=resolve(list,st.first,false),b=resolve(list,st.last,true)
  if(a===-1||b===-1)error='本章没有匹配的'+(a===-1?'起始词':'截止词')+'，请从候选列表选择。'
  else if(a>b)error='起始词排在截止词之后，请调换两个词。'
  chosen=error?[]:list.slice(a,b+1).filter(x=>st.enabled[x.type])
  if(!chosen.length&&!error)error='范围内没有所选类型，请调整练习内容或范围。'
  $('hint').textContent=error||'留空表示不限。按词表顺序，含两端及截止原词的拓展。相同起止词只练该词。'
  $('hint').className='info'+(error?' bad':'')
 }
 $('num').innerHTML='共 <strong>'+chosen.length+'</strong> 题'
 $('begin').disabled=!chosen.length
 $('total').textContent=chosen.length?'（'+chosen.length+'）':''
 let q=st[review?'reviewRun':'run']
 $('resume').hidden=!q||!q.ids.length||(review?(q.filter!==filter||q.ids.some(id=>!st.bad[id])):q.signature!==signature())
 $('resume').textContent=q?'继续上次 '+(q.at+1)+'/'+q.ids.length:''
 showList()
}
function showList(){
 let el=$('list')
 if(!chosen.length){el.innerHTML='<div class="empty">'+icon(review?'mark':'search')+'<h2>'+(review?'这里还没有错词':'暂无匹配词条')+'</h2>'+(review?'听写提交后，拼错的词会自动出现在这里。':'选择其他范围或词条类型试试。')+'</div>';return}
 el.innerHTML=chosen.map((x,i)=>{
 let rec=st.bad[x.id]
 return '<div class="entry"><span class="no">'+(i+1)+'</span><button class="play" data-play="'+i+'" title="'+(hasRecording(x)?'播放原音':'电脑朗读')+'">'+icon('sound')+'</button><div class="term"><b>'+h(x.w)+'</b>'+(review?'<div class="dim">'+bank[x.ch].name+'</div>':'')+'</div><span class="tag t'+x.type+'">'+(x.kind||types[x.type])+'</span><div class="def">'+(x.type===2?h(x.r.w)+' · ':'')+h(x.z)+(review?'<div class="bad">上次写成 '+h(rec.last)+' · 错 '+rec.n+' 次</div>':'')+'</div>'+(review?'<button class="link" data-remove="'+i+'">移除</button>':st.done[x.id]?'<span class="good">'+icon('check')+'</span>':'')+'</div>'
 }).join('')
 el.onclick=e=>{
  let b=e.target.closest('button');if(!b)return
  if(b.dataset.play!==undefined)play(chosen[+b.dataset.play])
  else{let x=chosen[+b.dataset.remove];delete st.bad[x.id];save();refresh();renderSide();toast('已从错题本移除 '+x.w)}
 }
}
function signature(){return JSON.stringify([st.ch,st.enabled,st.first,st.last,st.shuffle])}
function persist(){
 st[review?'reviewRun':'run']=session?.at<session?.ids.length?session:null
 save()
}
function start(list){
 if(!list.length)return
 let ids=list.map(x=>x.id)
 if(st.shuffle)for(let i=ids.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 session={ids,at:0,miss:[],signature:signature(),filter}
 persist();resume()
}
function resume(){
 session=st[review?'reviewRun':'run'];$('home').hidden=true;$('practice').hidden=false;ask()
}
let passed=false,seen=false
function ask(){
 stop()
 let {ids,at,miss}=session
 if(at>=ids.length){summary();return}
 let x=db.get(ids[at]),r=x.r
 passed=false;seen=false
 let wave='<div class="wave">'+[5,10,17,8,27,42,22,12,35,18,10].map(n=>'<i style="height:'+n+'px"></i>').join('')+'</div>'
 let subtitle=x.type===2?x.kind+(st.cn?'':' · 原形 '+h(r.w)):types[x.type]
 let gloss=x.z.replace(/[(（]\s*=\s*[a-zA-Z -]+[）)]/g,'').trim()

 $('practice').innerHTML='<div class="stage"><div class="between"><button class="link" id="back">← 返回'+(review?'错题本':'章节')+'</button><b>'+(review?'错词复练 · ':'')+bank[x.ch].name+'</b><span>'+(at+1)+' / '+ids.length+'</span></div><div class="meter"><div style="width:'+100*at/ids.length+'%"></div></div><div class="card question"><div class="between"><span class="tag t'+x.type+'">'+subtitle+'</span><div class="row"><label class="toggle"><input type="checkbox" id="zh" '+(st.zh?'checked':'')+'>显示释义</label><select id="speed" aria-label="语速">'+[.75,.9,1,1.2].map(n=>'<option '+(n===st.speed?'selected':'')+' value="'+n+'">'+n+'×</option>').join('')+'</select></div></div><div class="soundline">'+wave+'<button class="big" id="listen" title="重听 F2">'+icon('sound')+'</button>'+wave+'</div><div class="info">'+(hasRecording(x)?'配套原音':'电脑朗读')+'</div><h3 id="meaning" style="margin:10px 0 2px;min-height:23px"></h3><input id="answer" autocomplete="off" spellcheck="false" maxlength="120" placeholder="听音后，输入英文'+types[x.type]+'"><div id="feedback" role="status"></div><div class="row quizbuttons"><button class="secondary" id="hintBtn">提示</button><button id="submit" class="primary">提交答案 '+icon('go')+'</button><button class="secondary" id="skip">跳过</button></div><div class="row quizbuttons"><button id="example" class="link" '+(!r.e?'hidden':'')+'>'+icon('sound')+'原词例句</button><button class="link" id="show">查看答案</button></div><p id="sentence" class="dim"></p></div><div class="shortcuts"><kbd>Enter</kbd> 提交 / 下一题 <kbd>F2</kbd> 重听 <kbd>F3</kbd> 提示 <kbd>Esc</kbd> 保存退出</div></div>'
 let ans=$('answer'),fb=$('feedback')
 let audioBox=document.querySelector('.soundline'),audioCaption=audioBox.nextElementSibling
 if(st.cn){
  document.querySelector('.question').classList.add('cn')
  $('zh').parentElement.hidden=true;$('speed').hidden=true
  audioBox.hidden=audioCaption.hidden=$('example').hidden=true
  $('meaning').insertAdjacentHTML('beforebegin','<div id="modeTitle" class="eyebrow">看中文写英文</div>')
  document.querySelector('.shortcuts').innerHTML='<kbd>Enter</kbd> 提交 / 下一题 <kbd>F3</kbd> 提示 <kbd>Esc</kbd> 保存退出'
  ans.placeholder='根据中文输入英文'+types[x.type]
 }
 function focus(){ans.focus({preventScroll:true})}
 function meaning(){$('meaning').textContent=(st.cn||st.zh)?gloss:'听发音，拼写英文'}
 meaning();$('zh').onchange=()=>{st.zh=$('zh').checked;save();meaning();focus()}
 $('speed').onchange=()=>{st.speed=+$('speed').value;save();play(x);focus()}
 $('listen').onclick=replay=()=>{if(!st.cn||passed)play(x);focus()}
 $('back').onclick=()=>showHome(review)
 $('example').onclick=()=>{play(x,true);if(seen||passed)$('sentence').textContent=r.ex;focus()}
 $('hintBtn').onclick=()=>{if(!passed){fb.textContent=x.w.replace(/[A-Za-z]+/g,s=>s[0]+' _'.repeat(s.length-1));focus()}}
 function flagged(){if(!miss.includes(x.id))miss.push(x.id)}
 function reveal(){
  if(passed)return
  seen=true;flagged();persist()
  fb.innerHTML='<b>'+h(x.w)+'</b> '+h(x.original?(r.p||''):'')+'<div class="dim">请再完整拼写一遍</div>'
  ans.select();focus()
 }
 $('show').onclick=reveal
 function advance(){session.at++;persist();ask()}
 $('skip').onclick=()=>{flagged();advance()}
 $('submit').onclick=()=>{
  if(passed){ask();return}
  let typed=ans.value.trim()
  if(!typed){toast('请先输入答案');focus();return}
  if(norm(typed)!==norm(x.w)){
   flagged();let prev=st.bad[x.id]
   st.bad[x.id]={last:typed,n:(prev?.n||0)+1,at:Date.now()}
   seen=true;persist()
   fb.innerHTML='<div class="bad">已加入错题本，请重新拼写</div><b>'+h(x.w)+'</b> '+h(x.original?(r.p||''):'')
   ans.select();focus();return
  }
  passed=true;st.done[x.id]=1
  if(st.day!==date()){st.day=date();st.count=0}
  st.count++;session.at++;persist()
  if(st.cn){
   $('modeTitle').textContent='看中文写英文 · '+(hasRecording(x)?'配套原音':'电脑朗读')
   $('show').hidden=true;$('example').hidden=!r.e
   $('example').insertAdjacentHTML('beforebegin','<button class="link" id="afterAudio">'+icon('sound')+'听发音</button>')
   $('afterAudio').onclick=replay
  }
  ans.readOnly=true;ans.className='good';fb.innerHTML='<b class="good">✓ '+(seen?'订正正确':'拼写正确')+'</b>　'+h(x.original?(r.p||''):'')+'<div>'+h(x.w)+(x.type===2?'　原形 '+h(r.w):'')+' · '+h(x.z)+'</div>'
  $('submit').innerHTML=(session.at===ids.length?'查看结果':'下一题')+icon('go')
  $('hintBtn').hidden=$('show').hidden=$('skip').hidden=true
  $('sentence').textContent=r.e?r.ex:''
  focus()
 }
 focus();if(!st.cn)play(x)
}
function summary(){
 let {ids,miss}=session
 replay=null
 $('practice').innerHTML='<div class="stage"><div class="card summary"><div class="eyebrow">SESSION COMPLETE</div><h1>本轮练习完成</h1><p>共 '+ids.length+' 题　·　首次答对 '+(ids.length-miss.length)+' 题　·　待巩固 '+miss.length+' 题</p><div class="row"><button class="secondary" id="back">返回</button><button class="secondary" id="again">再练一遍</button>'+(miss.length?'<button class="primary" id="redo">巩固本轮错词和跳过项</button>':'')+'</div></div></div>'
 $('back').onclick=()=>showHome(review);$('again').onclick=()=>start(ids.map(k=>db.get(k)))
 if(miss.length)$('redo').onclick=()=>start(miss.map(k=>db.get(k)))
}
document.addEventListener('keydown',e=>{
 if(!session||e.isComposing)return
 if(e.key==='Escape'){showHome(review);return}
 if(!replay)return
 let key={F2:'listen',F3:'hintBtn',Enter:'submit'}[e.key]
 if(!key||e.target.tagName==='SELECT'||(e.key==='Enter'&&e.target.tagName==='BUTTON'))return
 e.preventDefault();if(!e.repeat)$(key).click()
})
showHome()

