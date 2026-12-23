const $=id=>document.getElementById(id)
let en=navigator.language.slice(0,2)!=='zh',lesson=1,base=48,historyList=[],saved=true
try{
 const prefs=JSON.parse(localStorage.tonePrefs||'{}')
 en=prefs.en??en;lesson=prefs.lesson??lesson;base=prefs.base??base
 historyList=JSON.parse(localStorage.toneHistory||'[]')
}catch{saved=false}
const tr=(cn,us)=>en?us:cn
const name=m=>'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[m%12]+(Math.floor(m/12)-1)
const patterns=[[0],[0,2,4,2,0],[0,7,4,7,0]]
const label=i=>tr(['稳住长音','五音上下行','五度跳进'][i],['Steady tone','Five notes','Fifth leaps'][i])
let notes,step,total,ctx,stream,source,analyzer,buffer,osc=[],mode='',session=0,data=[],result=null,pos=0
const plot=$('plot'),g=plot.getContext('2d')
function draw(){
 const w=plot.clientWidth,h=plot.clientHeight,d=devicePixelRatio
 if(plot.width!==Math.round(w*d)||plot.height!==Math.round(h*d)){plot.width=Math.round(w*d);plot.height=Math.round(h*d)}
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
 const top=base+(lesson===2?9:6),bottom=base-2,scale=(h-52)/(top-bottom)
 const X=t=>40+t/total*(w-50),Y=m=>16+(top-m)*scale
 g.font='12px system-ui';g.textBaseline='middle';g.textAlign='center'
 for(let i=bottom;i<=top;i++){
   g.fillStyle='#ffffff10';g.fillRect(36,Y(i),w-42,1)
   if(notes.includes(i)||i===top||i===bottom){g.fillStyle='#abb6cd';g.fillText(name(i),19,Y(i))}
 }
 notes.forEach((m,i)=>{
   const l=X(i*step)+3,r=X((i+1)*step)-3,y=Y(m)
   g.fillStyle='#76ecd124';g.fillRect(l,y-scale/2,r-l,scale)
   g.fillStyle='#76ecd1';g.fillRect(l,y-2,r-l,4)
   const v=result?.[i]
   g.fillStyle=result?(v&&v.hit>=70?'#76ecd1':'#ffbc95'):'#d2d8e9'
   g.fillText(result?v?(v.offset>0?'+':'')+v.offset+'¢':'—':name(m),(l+r)/2,h-16)
 })
 let prev
 g.strokeStyle=g.fillStyle='#ffac77';g.lineWidth=3
 for(const p of data){
   const [t,m]=p,x=X(t),y=Math.max(5,Math.min(h-32,Y(m)))
   if(prev&&t-prev[0]<.11&&Math.abs(m-prev[1])<3){g.beginPath();g.moveTo(X(prev[0]),prev[2]);g.lineTo(x,y);g.stroke()}
   g.fillRect(x-1,y-1,3,3);prev=[t,m,y]
 }
 if(mode&&pos>=0){g.fillStyle='#fff9';g.fillRect(X(pos),6,1,h-32)}
}
function records(){
 $('summary').textContent=tr('本机练习记录','On this device')+' · '+historyList.length
 $('records').replaceChildren()
 for(const r of historyList){
  const p=document.createElement('p')
  p.textContent=new Date(r.time).toLocaleString(en?'en':'zh')+' · '+label(r.lesson)+' · '+name(r.base)+' · '+r.result.map(v=>v?(v.offset>0?'+':'')+v.offset+'¢':'—').join(' / ')
  $('records').append(p)
 }
 $('clear').hidden=!historyList.length;$('clear').textContent=tr('清空练习记录','Clear history')
}
function save(){
 try{localStorage.toneHistory=JSON.stringify(historyList);localStorage.tonePrefs=JSON.stringify({lesson,base,en});saved=true}
 catch{saved=false}
 records()
 if(!saved)$('summary').textContent=tr('记录仅本次有效','Session only')
}
function setup(){
 notes=patterns[lesson].map(v=>base+v);step=lesson?1.2:4;total=notes.length*step
 data=[];result=null
 document.documentElement.lang=en?'en':'zh-CN'
 $('lang').textContent=tr('EN','中文')
 $('lib').textContent=tr('歌曲库 ↗','Songs ↗')
 $('eyebrow').textContent=tr('音准训练','PITCH PRACTICE')+'   /   0'+(lesson+1)
 $('title').textContent=label(lesson)
 $('key').ariaLabel=tr('起音','Starting note')
 $('key').replaceChildren()
 for(let m=43;m<=64;m++)$('key').add(new Option(tr('起音 ','Start ')+name(m),m,false,m===base))
 $('legend').innerHTML='<i></i>'+tr('目标','Target')+'<i></i>'+tr('实唱','Voice')
 plot.ariaLabel=tr('目标音高 ','Target notes ')+notes.map(name).join(' ')
 $('state').textContent=tr('准备练习','Ready')+' · '+total+'s'
 $('tips').textContent=tr('先听示范，再点开始。倒数后用「啦」'+(lesson?'唱出每个音。':'保持同一个音。')+'太高或太低可换起音。','Listen first. After the countdown, sing “la” on each note. Adjust the start note for comfort.')
 $('privacy').textContent=tr('声音只在设备上分析，不保存录音。练习结束自动关闭麦克风。','Audio stays on device and is never saved. The mic stops after each take.')
 $('lessons').replaceChildren()
 patterns.forEach((arr,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<svg viewBox="0 0 100 32" aria-hidden="true">'+arr.map((m,j)=>'<rect fill="currentColor" rx="2" x="'+(j*100/arr.length+2)+'" y="'+(i?25-m*3:14)+'" width="'+(100/arr.length-4)+'" height="4"/>').join('')+'</svg>'+label(i)
  b.className=i===lesson?'active':''
  b.onclick=()=>{lesson=i;setup()};$('lessons').append(b)
 })
 controls();save();draw()
}
function controls(){
 for(const b of document.querySelectorAll('#lessons button,#key,#lang,#clear'))b.disabled=!!mode
 $('demo').disabled=mode==='sing'
 $('demo').textContent=mode==='demo'?tr('停止','Stop'):tr('▷ 示范','▷ Listen')
 $('start').disabled=mode==='demo'
 $('start').className=mode==='sing'?'stop':''
 $('start').textContent=mode==='sing'?tr('停止练习','Stop'):result?tr('再唱一次','Try again'):tr('开始练唱','Start singing')
}
function stop(){
 session++;mode='';stream?.getTracks().forEach(t=>t.stop());stream=null;source?.disconnect();source=null
 for(const o of osc)o.stop();osc=[];controls();draw()
}
function review(){
 result=report(data,notes,step)
 const n=result.filter(Boolean).length
 $('state').textContent=tr('有效音 ','Heard ')+n+'/'+notes.length
 if(n){
  historyList.unshift({time:Date.now(),base,lesson,result});historyList.length=Math.min(50,historyList.length);save()
 }
 const worst=result.reduce((a,v,i)=>v&&(a<0||v.hit<result[a].hit||v.hit===result[a].hit&&Math.abs(v.offset)>Math.abs(result[a].offset))?i:a,-1)
 let msg=tr('没听清，请靠近麦克风，唱得响亮一点。','No clear pitch. Move closer and sing a little louder.')
 if(n){
  const {hit,offset}=result[worst],note=name(notes[worst])
  const prefix=tr('第'+(worst+1)+'音 '+note,'Note '+(worst+1)+' '+note)
  msg=hit>=70?tr('已识别的音唱得很稳。','The detected notes were steady.'):prefix+(Math.abs(offset)<=50?tr(' 有些不稳，先试试长音。',' wavered. Try a steady tone.'):tr(offset>0?' 偏高，下次往低唱。':' 偏低，下次往高唱。',offset>0?' was sharp. Sing lower.':' was flat. Sing higher.'))
  if(Math.abs(offset)>1050)msg=prefix+tr(' 音区相差较大，试着调整起音。',' is far off. Change the starting note.')
  msg+=tr(' 100¢ 为半音，＋偏高，−偏低。',' 100¢ = one semitone. + sharp, − flat.')
  if(n<notes.length)msg+=tr(' — 表示收音不足。',' — means insufficient audio.')
 }
 $('tips').textContent=msg
}
async function run(kind){
 if(mode){stop();setup();return}
 mode=kind;const token=++session;controls()
 data=[];result=null;pos=-1;draw()
 $('state').textContent=tr('准备中…','Preparing…')
 try{
  ctx??=new AudioContext();await ctx.resume()
  if(token!==session)return
  if(kind==='sing'){
   $('tips').textContent=tr('请允许使用麦克风，等倒数结束再唱。','Allow microphone access and wait for the countdown.')
   const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}})
   if(token!==session){input.getTracks().forEach(t=>t.stop());return}
   stream=input;source=ctx.createMediaStreamSource(stream);analyzer=ctx.createAnalyser()
   analyzer.fftSize=ctx.sampleRate>60000?4096:2048;buffer=new Float32Array(analyzer.fftSize);source.connect(analyzer)
  }
  const start=ctx.currentTime+(kind==='sing'?3:.08)
  if(kind==='demo')notes.forEach((m,i)=>{
   const o=ctx.createOscillator(),gain=ctx.createGain(),t=start+i*step
   o.type='triangle';o.frequency.value=440*2**((m-69)/12)
   gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(.24,t+.045).setValueAtTime(.19,t+step-.15).linearRampToValueAtTime(0,t+step-.03)
   o.connect(gain).connect(ctx.destination);o.start(t);o.stop(t+step);osc.push(o)
  })
  let last=-1
  function tick(){
   if(token!==session)return
   pos=ctx.currentTime-start
   if(pos>=total){
    if(kind==='sing')review()
    else $('state').textContent=tr('轮到你了','Your turn')
    stop();return
   }
   if(kind==='sing'&&pos<0)$('state').textContent=tr('准备 · ','Ready · ')+Math.ceil(-pos)
   else if(pos>=0&&pos-last>=.033){
    last=pos
    const target=notes[Math.floor(pos/step)]
    if(kind==='sing'){
     analyzer.getFloatTimeDomainData(buffer)
     const m=pitch(buffer,ctx.sampleRate)
     if(m!==null)data.push([pos,m])
     $('state').textContent=name(target)+' · '+(m===null?tr('请唱','Sing'):Math.abs(m-target)<=.5?tr('准','In tune'):m>target?tr('偏高 ↓','Sharp ↓'):tr('偏低 ↑','Flat ↑'))
     $('tips').textContent=tr('跟着白线唱，让橙色曲线靠近绿色音条。','Follow the cursor. Match the orange line to the mint bars.')
    }else $('state').textContent=tr('示范 · ','Listen · ')+name(target)
   }
   draw();requestAnimationFrame(tick)
  }
  tick()
 }catch(e){
  if(token!==session)return
  stop();$('state').textContent=tr('无法启动','Unavailable')
  $('tips').textContent=kind==='demo'?tr('请检查浏览器音频设置。','Check browser audio settings.'):tr('请在 HTTPS 或本机页面打开，连接麦克风并在网站设置中允许访问，然后重试。','Use HTTPS or localhost. Connect a microphone and enable access in site settings, then retry.')
 }
}
$('clear').onclick=()=>{if(confirm(tr('清空本机的短练习记录？','Delete all short exercise history?'))){historyList=[];save()}}
$('key').onchange=e=>{base=Number(e.target.value);setup()}
$('lang').onclick=()=>{en=!en;setup()}
$('demo').onclick=()=>run('demo');$('start').onclick=()=>run('sing')
addEventListener('resize',draw)
function cancel(){if(mode){stop();setup()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
addEventListener('pagehide',cancel)
setup()
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})