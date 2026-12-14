"use strict";

// Coordinates are fractions of a page. Sample by distance, independent of pointer event rate.
function grade(source) {
  const count = 180;
  const distance = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
  const track = [0];
  for (let i=1;i<source.length;i++) track.push(track.at(-1)+distance(source[i],source[i-1]));
  const length = track.at(-1);
  if (length < .67 || source.length < 9) return {error:"もう少し大きく、ゆっくりと。\n紙いっぱいに描いてみて！"};
  const points=[];
  let j=1;
  for (let i=0;i<=count;i++) {
    const target=length*i/count;
    while (j<source.length-1 && track[j]<target) j++;
    const portion=(target-track[j-1])/(track[j]-track[j-1]||1);
    points.push({x:source[j-1].x*(1-portion)+source[j].x*portion,y:source[j-1].y*(1-portion)+source[j].y*portion});
  }
  const mean=f=>points.reduce((v,p)=>v+f(p),0)/points.length;
  const mx=mean(p=>p.x),my=mean(p=>p.y);
  // A least-squares fit in local coordinates. A nearly singular fit is a straight line.
  let xx=0,yy=0,xy=0,xr=0,yr=0;
  for(const p of points) {
    const u=p.x-mx,v=p.y-my,r2=u*u+v*v;
    xx+=u*u;
    yy+=v*v;
    xy+=u*v;
    xr+=u*r2;
    yr+=v*r2;
  }
  const det=xx*yy-xy*xy;
  const flat={error:"くるっと線を曲げて、\nひと回りしてみよう。"};
  if(det<.006*(xx+yy)**2 || !det) return flat;
  const center={x:mx+(yy*xr-xy*yr)/(2*det),y:my+(xx*yr-xy*xr)/(2*det)};
  const radius=mean(p=>distance(p,center));
  if(radius < .135) return {error:"小さなまる、見つけた！\nもっと大きく描いてね。"};
  if(radius>.75 || center.x<0 || center.x>1 || center.y<0 || center.y>1) return flat;
  const gap=distance(source[0],source.at(-1))/(2*radius);
  let spin=0,travel=0,peak=0,square=0;
  for(let i=0;i<=count;i++){
    const p=points[i], q=points[i-1];
    const dev=Math.abs(distance(p,center)/radius-1);
    peak=Math.max(peak,dev);
    square+=dev*dev;
    if(i){
      const ax=p.x-center.x,ay=p.y-center.y,bx=q.x-center.x,by=q.y-center.y;
      const step=Math.atan2(ax*by-ay*bx,ax*bx+ay*by)/(2*Math.PI);
      spin+=step;
      travel+=Math.abs(step);
    }
  }
  const laps=Math.abs(spin);
  const shape=Math.max(0,1-1.65*Math.sqrt(square/(count+1))-.31*peak);
  // Backtracking and surplus length catch retracing, spikes, scribbles and repeated laps.
  const reverse=Math.max(0,travel-laps-.005);
  const excess=Math.max(0,length/(2*Math.PI*radius)-travel-.02);
  const turnError=Math.abs(laps-1);
  const score=Math.round(100*shape*Math.exp(-.56*gap-.98*turnError-1.6*reverse-1.45*excess));
  const join=gap<=.025?"ぴったり":gap<=.12?"あと少し":"ずれあり";
  const comment=score===100?"満点！ はなまるです！\nまるの名人に認定します。":
    score>=94?"お見事！ ほぼ真円だね。\n手の中にコンパスある？":
    reverse>.12 || excess>.18?"ちょっぴり寄り道したね。\n一方向にすーっと描こう。":
    laps>1.12?"ちょっと回りすぎたね。\nひと回りで止めてみよう。":
    laps<.86?"あと少し、ぐるっと回って\n出発点まで戻ってみよう！":
    gap>.1?"最後のひと押し！\nつなぎ目をよく見てね。":
    score>=82?"いいまるだね！\n赤いお手本まであと少し。":
    "のびのび描けたね！\n赤い線と比べてみよう。";
  return {center,radius,score,shape:Math.round(shape*100)+"%",join,laps: (+laps.toFixed(2))+"周",comment};
}
