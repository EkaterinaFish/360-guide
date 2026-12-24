'use strict';
const byId=id=>document.getElementById(id);
const stage=byId('stage'), pano=byId('pano'), tray=byId('tray'), ground=byId('ground');
const notice=byId('notice'), message=byId('message'), check=byId('check');
const toggle=byId('toggle'), hint=byId('hint'), home=byId('home');
const rad=Math.PI/180, size=5;
const people=Array(size).fill(-1), moves=[];
const zones=[[210,210],[277,217],[409,210]];
const places=zones.flatMap(([x,y])=>[[x-14,y-2],[x+14,y+2]]);
const buttons=[], spots=[];
let player,heading,drawPeople,ready=false,phase=0,selected=-1,drag,hover=-1;
let W,H,frame=0,timer,hintLevel=0,guide=false,pickStart=null;
let placed=[], projected=[],targets=[],tower,activeCenters=[];
let zonesOn=true;
const wide=byId('wide'),viewSwitch=byId('view-switch');
let overview=true, general=null, generalFailed=false;
function changeView(wantWide){
  overview=wantWide&&!generalFailed;
  document.body.classList.toggle('overview',overview);
  document.body.classList.toggle('show-task',phase!==0);
  const back=people.some(p=>p>=0)?'Вернуться к группе →':'К расстановке →';
  byId('to-group').textContent=back;
  viewSwitch.textContent=overview?phase?'Вид от группы':back:'Общий план';
  home.hidden=overview?!general:!player;
  notice.hidden=overview?!!general:ready;
  notice.textContent='Загружаем панораму…';
  clearTimeout(timer);
  cancelDrag();pickStart=null;
  resize();goHome();
}
viewSwitch.onclick=()=>changeView(!overview);
byId('to-group').onclick=()=>changeView(false);
const show=(text,good=false)=>{
  message.textContent=text;
  message.classList.toggle('good',good);
};
function flash(text){
  clearTimeout(timer);
  notice.textContent=text;
  notice.hidden=false;
  timer=setTimeout(()=>notice.hidden=true,2800);
}
function drawSoon(){
  if(ready&&!frame)frame=requestAnimationFrame(draw);
}
function position(el,p){
  el.style.left=p.x+'px';
  el.style.top=p.y+'px';
}
function node(parent,cls,name){
  const button=document.createElement('button');
  button.className=cls;
  button.type='button';
  button.setAttribute('aria-label',name);
  byId(parent).append(button);
  return button;
}

// Кадр разметки площади 600 × 312, наклон −4°, вертикальное поле 80°.
// Пересчитываем лучи из кадра разметки в текущий вид Яндекс Панорам.
function projectFrame(){
  const active=overview?general?.player:player;
  if(!active)return (x,y)=>({x:W*(.5+(x-300)/420),y:H*(.48+(y-143)/425),visible:true,scale:W/420});
  const [yaw,pitch]=active.getDirection();
  const [sx,sy]=active.getSpan();
  // Общий план размечен отдельно по кадру 405 × 284 с горизонтальной камерой.
  const [cx,cy,angle,azimuth]=overview?[202.5,142,0,general.head]:[300,156,-4,heading];
  const delta=(azimuth-yaw)*rad,b=pitch*rad,a=angle*rad;
  const f=cy/Math.tan(40*rad), fx=W/2/Math.tan(sx*rad/2),fy=H/2/Math.tan(sy*rad/2);
  return (x,y)=>{
    const right=(x-cx)/f, up=(cy-y)/f;
    const z=Math.cos(a)-up*Math.sin(a), v=Math.sin(a)+up*Math.cos(a);
    const forward=z*Math.cos(delta)-right*Math.sin(delta);
    const depth=forward*Math.cos(b)+v*Math.sin(b);
    const px=W/2+fx*(right*Math.cos(delta)+z*Math.sin(delta))/depth;
    const py=H/2-fy*(v*Math.cos(b)-forward*Math.sin(b))/depth;
    return {x:px,y:py,scale:fy/f/depth,visible:depth>0&&px>=0&&px<=W&&py>=0&&py<=H};
  };
}
function goHome(){
  if(stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:'start'});
  if(overview&&general){
    const vertical=Math.min(80,Math.max(64,2*Math.atan(.98*H/W)/rad));
    const horizontal=2*Math.atan(Math.tan(vertical*rad/2)*W/H)/rad;
    general.player.setSpan([horizontal,vertical]);
    general.player.setDirection([general.head+2,7]);
  }else if(!overview&&player){
    const height=phase===1?73:80;
    const vertical=Math.max(height,2*Math.atan(.89*H/W)/rad);
    const horizontal=2*Math.atan(Math.tan(vertical*rad/2)*W/H)/rad;
    player.setSpan([horizontal,vertical]);
    player.setDirection([heading,phase===1?12:-5]);
  }
  drawSoon();
}
function resize(){
  W=stage.clientWidth;H=stage.clientHeight;
  if(overview)general?.player.fitToViewport();
  else player?.fitToViewport();
  drawSoon();
}
function polygon(project,coords,fill,stroke,dash=''){
  const pts=coords.map(p=>project(...p));
  if(pts.some(p=>p.scale<0||!Number.isFinite(p.x)))return '';
  return '<polygon points="'+pts.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2.3" stroke-dasharray="'+dash+'"/>';
}
function draw(){
  frame=0;
  const project=projectFrame();
  const target=byId('target');
  tower=overview?project(209,91):project(298,80);
  target.hidden=!(tower.visible&&(phase===2||(phase===1&&guide)));
  target.classList.toggle('hint',phase===1);
  position(target,tower);
  if(overview)return;
  projected=places.map(p=>project(...p));
  activeCenters=zones.map(p=>project(...p));
  const showZones=phase===0&&(zonesOn||drag?.moving);
  const gap=Math.min(77,(W-32)/5,H*.15), baseline=H-37;
  const dockH=Math.min(H*(H<500 ? .142 : .16),gap*1.35);
  const trayTop=baseline-dockH-6;
  Object.assign(tray.style,{left:(W-5*gap-10)/2+'px',top:trayTop+'px',width:5*gap+10+'px',height:(dockH+25)+'px'});
  tray.hidden=phase!==0||!people.includes(-1);
  let svg='';
  if(showZones&&guide){
    svg+=polygon(project,[[317,185],[374,185],[383,273],[309,273]],'#b7365259','#ffb3c2','7 6');
    const lane=project(345,225);
    if(lane.visible)svg+='<g transform="translate('+lane.x+' '+lane.y+')"><rect x="-32" y="-13" width="64" height="26" rx="13" fill="#982d48"/><text y="4" fill="white" text-anchor="middle" font-size="12" font-weight="bold">Проход</text></g>';
  }
  if(showZones)zones.forEach(([x,y],i)=>{
    const center=activeCenters[i];
    if(!center.visible&&!projected[2*i].visible&&!projected[2*i+1].visible)return;
    const outline=Array.from({length:44},(_,k)=>{
      const t=k*Math.PI/22;
      return [x+31*Math.cos(t),y+14*Math.sin(t)];
    });
    const lit=hover>=0&&Math.floor(hover/2)===i;
    svg+=polygon(project,outline,lit?'#18ce95bc':'#007b61ad',lit?'white':'#96ffda',lit?'':'7 4');
  });
  targets=projected.map((p,j)=>{
    const free=!people.includes(j);
    const spot=spots[j];
    spot.hidden=!(showZones&&free&&p.visible);
    position(spot,p);
    spot.style.width=Math.max(26,Math.min(49,27*Math.abs(p.scale)))+'px';
    if(hover===j)svg+='<circle cx="'+p.x+'" cy="'+p.y+'" r="20" fill="#fff5" stroke="white" stroke-width="2"/>';
    return {...p,free};
  });
  const dragId=drag?.moving?drag.index:-1;
  placed=people.map((slot,i)=>{
    const dock=slot<0, lifted=i===dragId;
    const point=dock?{x:W/2+(i-2)*gap,y:baseline,visible:true}:projected[slot];
    const x=lifted?drag.x:point.x,y=lifted?drag.y:point.y;
    const height=lifted?Math.min(130,H*.21):dock?dockH-5:Math.min(H*.78,(places[slot][1]-144)*point.scale*.87)*[1,.98,1.05,.95,1][i];
    const visible=(lifted||point.visible)&&phase!==2;
    const button=buttons[i];
    button.hidden=!visible||phase!==0;
    button.classList.toggle('placed',!dock);
    button.classList.toggle('dragging',lifted);
    button.setAttribute('aria-pressed',String(selected===i));
    button.style.height=(height+12)+'px';
    button.style.width=Math.max(35,Math.min(gap-4,height*.5))+'px';
    position(button,{x,y:y-height/2});
    if(!dock&&visible&&!lifted)svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+height*.23+'" ry="'+height*.053+'" fill="#11243869" stroke="'+(selected===i?'#ffd298':'#adf8d7')+'" stroke-width="2"/>';
    const angle=(dock||lifted)?[-.48,.24,-.18,.44,-.32][i]:Math.PI+(places[slot][0]-300)*.003;
    return {x,y,height,visible,angle,tilt:dock?0:-.1,depth:lifted?950:dock?760:y*.25};
  });
  ground.innerHTML=svg;
  drawPeople?.(W,H,placed);
}
function counters(){
  const n=people.filter(p=>p>=0).length;
  byId('count').textContent=n+' из 5';
  Array.from(byId('segments').children).forEach((el,i)=>el.classList.toggle('active',i<n));
  byId('undo').disabled=!moves.length||phase!==0;
  drawSoon();
}
function zoneName(j){return 'АБВ'[Math.floor(j/2)]}
function drop(i,j){
  if(j<0||j===people[i])return;
  if(people.includes(j)){flash('Место уже занято. Выберите свободное.');return}
  moves.push([...people]);
  people[i]=j;
  selected=-1;
  notice.hidden=true;
  const n=people.filter(p=>p>=0).length;
  show(n===size?'Все пятеро на местах. Осмотрите группу и проверьте расстановку.':
    'Экскурсант № '+(i+1)+' на месте. '+(n===1?'Ставьте людей рядом, чтобы они не мешали друг другу смотреть на башню.':'Продолжайте расстановку. Не занимайте проход между ёлками.'),true);
  counters();
}
function choose(i){
  if(phase)return;
  selected=selected===i?-1:i;
  if(selected>=0){
    setZones(true);
    if(!targets.some(t=>t.visible&&t.free))goHome();
    show('Выбран экскурсант № '+(i+1)+'. Нажмите на свободный плюс или перетащите фигурку.');
  }else show('Возьмите фигурку и перенесите её на свободное место.');
  drawSoon();
}
function setZones(on){
  zonesOn=on;
  toggle.setAttribute('aria-pressed',String(on));
  drawSoon();
}
function nearest(x,y,index){
  let best=-1,min=Infinity;
  targets.forEach((p,j)=>{
    if(!p.visible||(!p.free&&j!==people[index]))return;
    const distance=Math.hypot((p.x-x)/Math.max(25,21*p.scale),(p.y-y)/Math.max(26,16*p.scale));
    if(distance<1.17&&distance<min){min=distance;best=j}
  });
  if(best<0)activeCenters.forEach((p,k)=>{
    if(p.visible&&Math.abs(x-p.x)<31*p.scale&&Math.abs(y-p.y)<Math.max(23,14*p.scale)){
      best=targets.findIndex((t,j)=>t.free&&t.visible&&Math.floor(j/2)===k);
    }
  });
  return best;
}
function moveDrag(e){
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moving&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return;
  drag.moving=true;
  const rect=stage.getBoundingClientRect();
  drag.x=e.clientX-rect.left;drag.y=e.clientY-rect.top;
  hover=nearest(drag.x,drag.y,drag.index);
  drawSoon();
}
function cancelDrag(){
  drag=null;hover=-1;drawSoon();
}
for(let i=0;i<size;i++){
  const button=node('handles','person','Экскурсант № '+(i+1));
  button.innerHTML='<span>'+(i+1)+'</span>';
  buttons.push(button);
  button.onpointerdown=e=>{
    if(drag||phase||e.button!==0||!ready)return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    drag={index:i,id:e.pointerId,startX:e.clientX,startY:e.clientY,moving:false};
  };
  button.onpointermove=moveDrag;
  button.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    moveDrag(e);
    if(!drag.moving)choose(i);
    else if(hover>=0)drop(i,hover);
    else {
      const lane=projectFrame()(345,225);
      const inPath=lane.visible&&Math.abs(drag.x-lane.x)<32*lane.scale&&Math.abs(drag.y-lane.y)<50*lane.scale;
      if(inPath)guide=true;
      const note=inPath?'Оставьте проход свободным.':'Перенесите фигурку на свободный плюс в зелёной зоне.';
      flash(note);show(note+' Если зона занята, выберите соседнюю.');
    }
    cancelDrag();
  };
  button.onlostpointercapture=button.onpointercancel=()=>{if(drag?.index===i)cancelDrag()};
  button.onclick=e=>{if(e.detail===0)choose(i)};
}
places.forEach((_,j)=>{
  const button=node('zones','spot','Зона '+zoneName(j)+', место '+(j%2+1));
  button.textContent='+';
  button.onclick=()=>{
    const i=selected>=0?selected:people.indexOf(-1);
    if(i>=0)drop(i,j);
    else flash('Сначала выберите, кого переставить.');
  };
  spots.push(button);
});

function task(step){
  cancelDrag();selected=-1;guide=false;phase=step;hintLevel=0;
  byId('step').textContent=step===2?'Выполнено':step?'Задание 2 из 2':'Задание 1 из 2';
  document.querySelector('.steps i:last-child').classList.toggle('active',step>0);
  byId('eyebrow').textContent=['Работа с группой','Показ объекта','Площадь 1905 года'][step];
  byId('task').textContent=['Расставьте экскурсантов','Покажите башню','Тренировка пройдена'][step];
  byId('brief').textContent=['Перетащите пять фигурок в зоны на площади. В каждой могут стоять до двух человек. Оставьте проход к зданию свободным.',
    'Найдите башню с курантами на здании администрации и нажмите на неё. Панораму можно поворачивать и приближать.',
    'Вы разместили пятерых участников, оставили проход свободным и показали группе башню с курантами.'][step];
  byId('meter').hidden=step!==0;
  byId('undo').hidden=toggle.hidden=step!==0;
  check.textContent=['Проверить расстановку','Вернуться к расстановке','Повторить тренировку'][step];
  hint.hidden=step===2;
  hint.textContent='Дать подсказку';
  byId('restart').hidden=step===2;
  show(['Можно также выбрать фигурку, а затем нажать на свободное место в зоне.',
    'Сначала дайте группе ориентир. Например, предложите посмотреть над главным входом.',
    'Закрепите показ короткой фразой. Например, «Посмотрите на башню над центром фасада. В 1954 году на ней установили куранты».'][step],step===2);
  notice.hidden=true;
  if(step!==2)changeView(step===1&&!!general);
  else document.body.classList.add('show-task');
  if(!player)byId('step').textContent='Расстановка · схема';
  counters();
}
function reset(){
  people.fill(-1);moves.length=0;setZones(true);task(0);
}
check.onclick=()=>{
  if(phase===2){reset();return}
  if(phase===1){task(0);return}
  if(people.includes(-1)){
    setZones(true);goHome();
    const text='Осталось разместить '+people.filter(p=>p===-1).length+' из 5. Выберите свободные места со знаком «+».';
    show(text);flash(text);return;
  }
  if(!player){
    show('Группа расставлена. Для задания с башней нужна панорама Яндекса. Можно повторить упражнение на схеме или обновить страницу.',true);
    return;
  }
  task(1);
  flash('Группа собрана. Теперь покажите башню.');
};
byId('undo').onclick=()=>{
  if(!moves.length||phase)return;
  people.splice(0,5,...moves.pop());selected=-1;
  show('Последний ход отменён. Попробуйте другое расположение.');
  counters();
};
byId('restart').onclick=reset;
toggle.onclick=()=>setZones(!zonesOn);
home.onclick=goHome;
function expand(){
  const expanded=document.body.classList.toggle('expanded');
  const label=expanded?'Свернуть панораму':'На весь экран';
  byId('full').setAttribute('aria-label',label);
  byId('full').title=label;
  resize();
  if(expanded)flash('Для возврата к заданию нажмите кнопку справа вверху.');
}
byId('full').onclick=expand;
function escape(e){
  if(e.key!=='Escape')return;
  if(document.body.classList.contains('expanded'))expand();
  selected=-1;cancelDrag();
}
window.addEventListener('keydown',escape);
hint.onclick=()=>{
  goHome();
  if(!phase){
    setZones(true);
    guide=true;
    const j=people.findIndex(n=>n<0);
    if(j>=0)selected=j;
    show(j<0?'Проверьте, остался ли свободен проход между двумя рядами ёлок.':'Проход выделен бордовым. Для экскурсанта № '+(j+1)+' выберите любой свободный плюс на зелёной площадке. Можно нажать прямо на плюс.');
    hint.textContent='Подсказать следующий ход';
  } else {
    guide=++hintLevel>=2;
    show(guide?'Обратите внимание на выделенную часть башни. Нажмите на неё.':'Найдите самую высокую часть здания со светящимся шпилем. Под ним видны часы.');
    hint.textContent=guide?'Показать ещё раз':'Выделить башню';
  }
  drawSoon();
};
function pick(e){
  if(phase!==1||!pickStart||pickStart.id!==e.pointerId)return;
  const wasClick=Math.hypot(pickStart.x-e.clientX,pickStart.y-e.clientY)<7;
  pickStart=null;
  if(!wasClick||e.target.closest('a,button'))return;
  const p=projectFrame();
  const top=overview?p(209,26):p(299,29),base=overview?p(209,108):p(298,111);
  const x=e.clientX,y=e.clientY;
  if(tower.visible&&Math.abs(x-tower.x)<Math.max(19,tower.scale*(overview?12:15))&&y>top.y-6&&y<base.y+6){
    task(2);flash('Верно! Это башня с курантами.');
    if(document.body.classList.contains('expanded'))expand();
  } else {
    const text=tower.visible?'Попробуйте ещё раз. Ищите часы под шпилем.':'Башня за пределами кадра. Нажмите «Вернуть ракурс».';
    show(text);flash(text);
  }
}
function bindPlayer(data,iframe){
  data.player.events.add('directionchange',drawSoon);
  data.player.events.add('spanchange',drawSoon);
  const doc=iframe.contentDocument;
  doc.addEventListener('pointerdown',e=>{pickStart={id:e.pointerId,x:e.clientX,y:e.clientY}},true);
  doc.addEventListener('pointerup',pick,true);
  doc.addEventListener('keydown',escape);
}
function begin(data){
  if(ready&&!player)return;
  if(data&&Math.abs(data.position[0]-56.838018)<.00001&&Math.abs(data.position[1]-60.596477)<.000015){
    player=data.player;
    heading=data.head;
    bindPlayer(data,pano);
  } else {
    player=null;
    pano.hidden=true;
    byId('offline').hidden=byId('backup').hidden=false;
    if(phase)task(0);
    show('Пока Яндекс Панорама недоступна, потренируйтесь на условной схеме. Для задания с башней обновите страницу при доступе к панораме.');
    byId('step').textContent='Расстановка · схема';
  }
  ready=true;
  byId('surface').hidden=false;
  check.disabled=false;
  if(!overview)changeView(false);
  counters();
}
function noOverview(){
  generalFailed=true;
  general=null;
  viewSwitch.hidden=true;
  if(overview)changeView(false);
}
wide.addEventListener('practice-ready',({detail:data})=>{
  if(generalFailed)return;
  if(Math.abs(data.position[0]-56.838080)>.00001||Math.abs(data.position[1]-60.597438)>.000015){
    noOverview();return;
  }
  general=data;
  bindPlayer(general,wide);
  if(overview)changeView(true);
},{once:true});
wide.addEventListener('practice-error',noOverview);
byId('surface').hidden=true;
pano.addEventListener('practice-ready',e=>begin(e.detail),{once:true});
pano.addEventListener('practice-error',()=>begin(null));
new ResizeObserver(resize).observe(stage);
function flat(){
  drawPeople=null;
  byId('models').hidden=true;
  buttons.forEach(b=>b.classList.add('flat'));
}
byId('models').addEventListener('webglcontextlost',flat);
import('./visitors.js').then(({visitors})=>{
  drawPeople=visitors(byId('models'));
  drawSoon();
}).catch(flat);
wide.src='panorama/index.html?rev=training-return-183c9d5&scene=placement&lat=56.838080&lon=60.597438&title=Общий+план+площади+1905+года';
pano.src='panorama/index.html?rev=training-return-183c9d5&scene=placement&lat=56.838018&lon=60.596477&title=Площадь+1905+года';
setTimeout(()=>{
  if(!general)noOverview();
  if(!ready)begin(null);
},20000);
