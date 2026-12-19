import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const [url = 'http://127.0.0.1:8726/', shotDir] = process.argv.slice(2);
const cdp = process.env.CDP_URL || 'http://localhost:29229';
const target = await fetch(cdp+'/json/new?about:blank',{method:'PUT'}).then(r=>r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
const pending=new Map(), errors=[];
let loaded;
const finishedLoading=new Promise(resolve=>{loaded=resolve;});
let serial=0;
ws.onmessage=({data})=>{
  const msg=JSON.parse(data);
  if(msg.id)pending.get(msg.id)?.(msg);
  if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails);
  if(msg.method==='Page.loadEventFired')loaded();
};
function send(method,params={}){
  const id=++serial;
  return new Promise((resolve,reject)=>{
    pending.set(id,msg=>{
      pending.delete(id);
      if(msg.error)reject(new Error(JSON.stringify(msg.error)));else resolve(msg.result);
    });
    ws.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression){
  const result=await send('Runtime.evaluate',{expression,returnByValue:true});
  if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  return result.result.value;
}
try{
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:'window.requestAnimationFrame=()=>0;window.MUTE=true;'});
  await send('Page.navigate',{url});
  await finishedLoading;
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  const touches=await evaluate(`['R','J'].map((key,id)=>{
    const b=document.querySelector('[data-k="'+key+'"]').getBoundingClientRect();
    return {id,x:b.left+b.width/2,y:b.top+b.height/2};
  })`);
  assert(touches.every(({x,y})=>x>0&&x<390&&y>0&&y<844),'touch controls must fit on a 390px screen');
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches});
  assert.equal(await evaluate('!!(K.R&&K.J)'),true);
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await evaluate('!K.R&&!K.J'),true);
  await evaluate('pressed={}');
  await send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await send('Emulation.clearDeviceMetricsOverride');
  console.log('Chrome touch: simultaneous Right + Jump and release verified at 390px.');
  const result=await evaluate(`(${route})()`);
  if(shotDir){
    await mkdir(shotDir,{recursive:true});
    for(const [name,data] of Object.entries(result.shots))await writeFile(shotDir+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));
  }
  assert.deepEqual(errors,[]);
  assert.equal(result.roomCount,22);
  assert.equal(result.visited.length,22);
  assert.equal(result.mode,'win');
  console.log(`Chrome route: ${result.visited.length} rooms, ${result.coins}/${result.total} optional doubloons on route, ${result.lives} lives, ending reached, 0 page exceptions.`);
  if(shotDir)console.log(`Saved ${Object.keys(result.shots).length} canvas screenshots to ${shotDir}.`);
}finally{
  ws.close();
  await fetch(cdp+'/json/close/'+target.id);
}

function route(){
  const shots={},visited=new Set();
  let action='';
  function check(ok,message){
    if(!ok)throw new Error(action+': '+message+' @ '+G.room+' ('+P.x.toFixed(1)+', '+P.y.toFixed(1)+') '+G.mode+' / '+G.inv.join(','));
  }
  function frame(keys='',tap=''){
    for(const k of 'LRUDJAX')K[k]=keys.includes(k);
    if(tap)pressed[tap]=true;
    step();
    const bg=ROOMS[G.room].bg;
    if(G.mode==='play'&&!shots[bg]&&P.ground&&!P.dead&&!P.inv&&!G.shake&&P.x>75&&P.x<725&&(bg!=='cave'||flags.wick))shot(bg);
  }
  function quiet(){while(G.dialog.length)frame('','A');}
  function tick(n,keys=''){for(let j=0;j<n;j++)frame(keys);}
  function shot(name){
    check(IMG['bg_'+(ROOMS[G.room].bg)]?.naturalWidth===800,'painted backdrop missing');
    render();shots[name]=cv.toDataURL('image/png');
  }
  function here(){
    quiet();
    visited.add(G.room);
  }
  function waitGround(){
    for(let i=0;i<250&&(!P.ground||P.dead);i++){quiet();frame();}
    check(P.ground&&!P.dead,'did not land');
  }
  function walk(x){
    action='walk to '+x;
    for(let i=0;i<410;i++){
      quiet();
      if(P.dead){frame();continue;}
      if(Math.abs(P.x-x)<6){tick(6);return;}
      frame(P.x<x?'R':'L');
    }
    check(false,'could not reach x');
  }
  function edge(dir,room){
    action='exit '+dir+' to '+room;
    for(let i=0;i<300&&G.room!==room;i++){
      quiet();
      if(P.dead){frame();continue;}
      frame(dir);
    }
    check(G.room===room,'room not reached');
    here();
  }
  function patrol(dir,done){
    action='cross rat patrol '+dir;
    for(let i=0;i<455&&!done();i++){
      quiet();if(P.dead){frame();continue;}
      const rat=rooms().rats[0],distance=(rat.x-P.x)*(dir==='R'?1:-1);
      if(P.ground&&distance>0&&distance<91)frame(dir+'J','J');else frame(dir+'J');
    }
    check(done(),'rat patrol not crossed');
  }
  function jump(dir='',minHeight=0){
    action='jump '+dir;
    waitGround();const y=P.y;
    frame(dir+'J','J');tick(13,dir+'J');
    for(let i=0;i<75&&!P.ground&&!P.dead&&!G.dialog.length;i++)frame(dir+'J');
    check(!P.dead,'died during jump');
    if(minHeight)check(y-P.y>=minHeight,'landed below the target platform');
    tick(5);here();
  }
  function choose(label){
    action='choose '+label;
    quiet();waitGround();frame('','A');
    check(G.mode==='menu','menu did not open');
    const i=G.menu.opts.findIndex(o=>o.t.includes(label));
    check(i>=0,'option missing: '+G.menu.opts.map(o=>o.t).join('; '));
    for(let j=0;j<i;j++)frame('','D');
    frame('','A');quiet();here();
  }
  function pick(id){choose('Pick up '+ITEMS[id].name);check(G.inv.includes(id),'item not collected');}
  function use(id){choose('Use / drop '+ITEMS[id].name);check(!items.some(it=>it.room===G.room&&it.id===id),'item dropped instead of used');}

  frame('','J');check(G.mode==='intro','intro did not open');tick(340);shot('intro');
  frame('','X');check(G.mode==='play','intro could not be skipped');quiet();here();
  walk(130);pick('plank');
  edge('R','3,1');walk(300);use('plank');walk(720);pick('bucket');
  edge('R','4,1');walk(520);use('bucket');
  edge('R','cliff');edge('R','point');walk(160);pick('crowbar');walk(280);choose('Wreck steps');
  walk(710);use('crowbar');edge('R','salvage');
  walk(340);jump('',60);jump('R',65);walk(490);pick('helmet');walk(700);use('helmet');choose('Dive passage');
  edge('R','pearl');walk(655);pick('pearl');edge('L','tide');walk(100);choose('Back: The Salvage Hold');
  edge('L','wreck');walk(100);choose('Back: Windlass Point');edge('L','cliff');edge('L','4,1');
  walk(520);use('pearl');edge('R','cliff');walk(170);use('springBucket');
  edge('L','4,1');edge('L','3,1');edge('L','2,1');
  walk(590);jump('',70);jump('R',70);walk(664);jump('L',70);walk(571);jump('R',70);walk(694);jump('',70);
  jump();check(G.room==='2,0','did not reach Palm Tops');waitGround();here();
  walk(660);jump('L',65);walk(512);jump('L',65);walk(372);jump('L',65);walk(232);jump('L',65);walk(125);pick('key');
  walk(45);waitGround();check(G.room==='2,1','did not drop back to beach');
  edge('L','1,1');
  patrol('L',()=>P.x<310);waitGround();walk(74);use('key');
  patrol('R',()=>P.x>655);waitGround();
  walk(665);if(P.y>330)jump('',85);pick('rope');
  patrol('L',()=>P.x<310);waitGround();walk(300);use('rope');edge('L','0,1');
  walk(640);choose('Light Wick');tick(53);quiet();here();
  walk(448);jump('L');walk(65);jump('',90);walk(110);pick('powder');
  edge('L','slag');walk(580);use('water');edge('L','crater');walk(375);jump('',65);jump('R',65);walk(515);pick('ember');
  edge('R','slag');edge('R','0,1');walk(300);jump('R');edge('R','1,1');
  walk(300);tick(235,'U');check(G.room==='1,0'&&P.ground,'fort ladder did not complete');here();
  walk(550);use('powder');walk(300);tick(235,'D');check(G.room==='1,1'&&P.ground,'jungle ladder did not complete');
  patrol('R',()=>G.room==='2,1');edge('R','3,1');edge('R','4,1');edge('R','cliff');edge('R','point');edge('R','keeper');edge('R','lamp');
  walk(580);use('ember');edge('L','keeper');edge('L','point');edge('L','cliff');edge('L','4,1');edge('L','3,1');edge('L','2,1');edge('L','1,1');
  patrol('L',()=>P.x<310);waitGround();
  walk(300);tick(235,'U');check(G.room==='1,0'&&P.ground,'fort ladder did not complete on return');
  walk(550);choose('Climb into the cannon');tick(1);quiet();tick(59);check(G.room==='5,1','fort cannon did not fire');
  waitGround();here();
  patrol('R',()=>G.room==='quarter');here();
  patrol('R',()=>P.x>=711);
  waitGround();walk(720);choose('Below decks');walk(633);use('token');edge('R','brig');walk(578);use('cellKey');
  walk(525);choose('Admiral’s cabin');walk(435);use('grog');
  tick(15,'R');check(G.mode==='ending','recovered treasure did not show ending');tick(225);shot('ending');tick(480);
  render();return {mode:G.mode,visited:[...visited],roomCount:Object.keys(ROOMS).length,coins:G.coins,total:TOTAL_COINS,lives:G.lives,shots};
}
