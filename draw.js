"use strict";

const $=id=>document.getElementById(id);
const ink=$("ink"), ctx=ink.getContext("2d"), compare=$("compare");
const key="sukima.circle.best.v1";
const instruction=$("comment").innerText;
const navy="#19364a",red="#db3e2c";
let path=[], pointer=null, report=null, best=-1, imageBlob, toastTimer;
try {
  const saved=localStorage.getItem(key);
  if(saved && /^\d{1,3}$/.test(saved) && +saved<=100) best=+saved;
} catch {}
if(best>=0) $("best").textContent=best;

function stroke(c,points,size){
  c.beginPath();
  for(const p of points)c.lineTo(p.x*size,p.y*size);
  c.strokeStyle=navy;
  c.lineJoin=c.lineCap="round";
  c.lineWidth=size*.009;
  c.stroke();
}
function ideal(c,size){
  c.save();
  c.beginPath();
  c.rect(0,0,size,size);
  c.clip();
  c.strokeStyle=red;
  c.lineWidth=size*.005;
  const x=report.center.x*size,y=report.center.y*size;
  c.beginPath();
  c.moveTo(x-.014*size,y);
  c.lineTo(x+.014*size,y);
  c.moveTo(x,y-.014*size);
  c.lineTo(x,y+.014*size);
  c.stroke();
  c.setLineDash([size*.016,size*.013]);
  c.beginPath();
  c.arc(x,y,report.radius*size,0,2*Math.PI);
  c.stroke();
  c.restore();
}
function redraw(){
  ctx.clearRect(0,0,ink.width,ink.height);
  stroke(ctx,path,ink.width);
  if(report && compare.getAttribute("aria-pressed")==="true") ideal(ctx,ink.width);
}
function sample(e){
  const rect=ink.getBoundingClientRect();
  const current={x:(e.clientX-rect.left)/rect.width,y:(e.clientY-rect.top)/rect.height};
  if(current.x<0||current.x>1||current.y<0||current.y>1) {
    reset("おっと、紙の外だ！\n紙の中で描いてみてね。");
    return;
  }
  const prev=path.at(-1);
  if(prev && Math.hypot(current.x-prev.x,current.y-prev.y)<.001)return;
  path.push(current);
  if(prev)stroke(ctx,[prev,current],ink.width);
}
function reset(message){
  if(pointer!==null && ink.hasPointerCapture(pointer))ink.releasePointerCapture(pointer);
  pointer=null;
  report=null;
  imageBlob=null;
  path=[];
  redraw();
  $("comment").innerText=message||instruction;
  $("report").hidden=compare.hidden=true;
  $("guidance").hidden=$("hint").hidden=false;
  $("notice").textContent="";
  compare.setAttribute("aria-pressed","true");
  $("save").removeAttribute("href");
  ink.style.cursor="";
}

ink.addEventListener("pointerdown",e=>{
  if(!e.isPrimary || e.button!==0 || pointer!==null || report)return;
  e.preventDefault();
  pointer=e.pointerId;
  ink.setPointerCapture(pointer);
  $("hint").hidden=true;
  $("comment").innerText="その調子、その調子。\n始めた場所までぐるっと！";
  sample(e);
});
ink.addEventListener("pointermove",e=>{
  if(e.pointerId!==pointer)return;
  const batch=e.getCoalescedEvents?.()||[];
  for(const p of batch.length?batch:[e]) {
    sample(p);
    if(pointer===null)break;
  }
});
for(const cancelled of ["pointercancel","lostpointercapture"])ink.addEventListener(cancelled,e=>{
  if(e.pointerId===pointer)reset("もう一度描いてみよう。\n紙の中でぐるっと一周！");
});
ink.addEventListener("pointerup",e=>{
  if(e.pointerId!==pointer)return;
  sample(e);
  if(pointer===null)return;
  pointer=null;
  const result=grade(path);
  if(result.error){reset(result.error);return}
  report=result;
  $("points").textContent=result.score;
  $("shape").textContent=result.shape;
  $("join").textContent=result.join;
  $("laps").textContent=result.laps;
  $("comment").innerText=result.comment;
  if(result.score>best){
    best=result.score;
    $("best").textContent=best;
    try{localStorage.setItem(key,String(best))}catch{}
  }
  $("guidance").hidden=true;
  $("report").hidden=compare.hidden=false;
  ink.style.cursor="default";
  redraw();
  makeCard();
});
compare.addEventListener("click",()=>{
  const visible=compare.getAttribute("aria-pressed")==="true";
  compare.setAttribute("aria-pressed",String(!visible));
  redraw();
  makeCard();
});
$("again").addEventListener("click",()=>reset());

// Draw locally so the downloaded image also works without a network connection.
let cardVersion=0;
function makeCard(){
  const version=++cardVersion;
  const card=document.createElement("canvas");
  card.width=1000;
  card.height=1250;
  const c=card.getContext("2d");
  function text(value,x,y,size,color=navy,align="left"){
    c.font='800 '+size+'px "Hiragino Sans","Yu Gothic",sans-serif';
    c.fillStyle=color;
    c.textAlign=align;
    c.fillText(value,x,y);
  }
  c.fillStyle="#bce7da";
  c.fillRect(0,0,1000,1250);
  c.fillStyle="#fffef6";
  c.fillRect(52,182,896,896);
  c.lineWidth=5;
  c.strokeStyle=navy;
  c.strokeRect(52,182,896,896);
  c.fillStyle="#c7d8da";
  for(let x=80;x<930;x+=30)for(let y=210;y<1060;y+=30)c.fillRect(x,y,3,3);
  c.drawImage(ink,52,182,896,896);
  if($("teacher").naturalWidth)c.drawImage($("teacher"),40,16,155,147);
  text("まる描き検定",206,122,68);
  text(report.score+"点",805,119,report.score===100?64:78,red,"center");
  c.lineWidth=7;
  c.strokeStyle=red;
  c.beginPath();
  c.ellipse(805,92,137,69,-.12,0,Math.PI*2);
  c.stroke();
  text("まるさ "+report.shape+"　つなぎ目 "+report.join+"　"+report.laps,500,1145,40,navy,"center");
  text("#まる描き検定 ｜ すきま百貨店",500,1212,30,"#46736d","center");
  $("save").href=card.toDataURL("image/png");
  imageBlob=null;
  card.toBlob(blob=>{if(report&&version===cardVersion)imageBlob=blob});
}

$("share").addEventListener("click",async()=>{
  const current=report;
  const url=new URL("./",location.href).href;
  const text="まる描き検定で"+current.score+"点！\nまるさ "+current.shape+"、つなぎ目は"+current.join+"。\nあなたは何点？ #まる描き検定";
  const data={title:"まる描き検定",text,url};
  $("notice").textContent="";
  if(navigator.share) {
    try{
      if(imageBlob && navigator.canShare){
        const files=[new File([imageBlob],"まる描き検定.png",{type:"image/png"})];
        if(navigator.canShare({...data,files}))data.files=files;
      }
      await navigator.share(data);
      return;
    }catch(e){if(e.name==="AbortError")return}
  }
  if(report!==current)return;
  const full=text+"\n"+url;
  try{
    await navigator.clipboard.writeText(full);
    if(report!==current)return;
    $("notice").textContent="結果とリンクをコピーしました";
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$("notice").textContent="",2700);
  }catch{
    if(report!==current)return;
    const box=document.querySelector("dialog"),field=box.querySelector("textarea");
    field.value=full;
    box.showModal();
    field.select();
  }
});
