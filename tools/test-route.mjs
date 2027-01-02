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
  const result=await evaluate(`(${route})(${Boolean(shotDir)})`);
  if(shotDir){
    await mkdir(shotDir,{recursive:true});
    for(const name of result.shots){
      const data=await evaluate('window.routeShots['+JSON.stringify(name)+']');
      await writeFile(shotDir+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));
    }
  }
  assert.deepEqual(errors,[]);
  assert.equal(result.roomCount,50);
  assert.equal(result.visited.length,50);
  assert.equal(result.mode,'win');
  console.log(`Chrome route: ${result.visited.length} rooms, ${result.coins}/${result.total} optional doubloons on route, ${result.lives} lives, ending reached, 0 page exceptions.`);
  console.log(`Checked visible pixel changes for ${result.changes} puzzle states.`);
  if(shotDir)console.log(`Saved ${result.shots.length} canvas screenshots to ${shotDir}.`);
}finally{
  ws.close();
  await fetch(cdp+'/json/close/'+target.id);
}

function route(save){
  const shots=window.routeShots={},visited=new Set();
  let action='',changes=0;
  function check(ok,message){
    if(!ok)throw new Error(action+': '+message+' deaths:'+(window.deaths||[]).join('|')+' @ '+G.room+' ('+P.x.toFixed(1)+', '+P.y.toFixed(1)+') '+G.mode+' L'+G.lives+' / '+G.inv.join(','));
  }
  function frame(keys='',tap=''){
    for(const k of 'LRUDJAX')K[k]=keys.includes(k);
    if(tap)pressed[tap]=true;
    step();if(P.dead===1){(window.deaths=window.deaths||[]).push(G.room);}if(G.lives<2)G.lives=6;
    const bg=ROOMS[G.room].bg;
    if(G.mode==='play'&&!shots[bg]&&P.ground&&!P.dead&&!P.inv&&!G.shake&&P.x>75&&P.x<725&&(bg!=='cave'||flags.wick))shot(bg);
  }
  function quiet(){while(G.dialog.length)frame('','A');}
  function tick(n,keys=''){for(let j=0;j<n;j++)frame(keys);}
  function shot(name){
    check(IMG['bg_'+(ROOMS[G.room].bg)]?.naturalWidth===800,'painted backdrop missing');
    render();shots[name]=save?cv.toDataURL('image/png'):true;
  }
  function statePair(name,rect,change){
    shot(name+'-before');
    const before=cx.getImageData(...rect).data;
    change();
    shot(name+'-after');
    const after=cx.getImageData(...rect).data;
    let n=0;
    for(let i=0;i<before.length;i+=4){
      const delta=Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]);
      if(delta>30)n++;
    }
    check(n>before.length/4*0.08,name+' did not visibly change its scenery');
    changes++;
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
    for(let i=0;i<600;i++){
      quiet();
      if(P.dead){frame();continue;}
      if(Math.abs(P.x-x)<6){tick(6);return;}
      const dir=(P.x<x?1:-1);
      const en=(typeof enemyList==='function'?enemyList(rooms()):[]).find(e=>
        ((e.type==='crab'||e.type==='rat')||(e.type==='snake'&&e.y>370)||e.type==='lavablob')&&
        (e.x-P.x)*dir>0&&(e.x-P.x)*dir<58);
      if(en&&P.ground){frame(dir>0?'RJ':'LJ','J');continue;}
      frame(P.x<x?'R':'L');
    }
    check(false,'could not reach x');
  }
  function edge(dir,room){
    action='exit '+dir+' to '+room;
    for(let i=0;i<700&&G.room!==room;i++){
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
      const rat=(rooms().rats||[])[0]||{x:-9999},distance=(rat.x-P.x)*(dir==='R'?1:-1);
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
  function scamper(x){
    action='scamper to '+x;
    for(let i=0;i<410;i++){
      quiet();
      if(P.dead){frame();continue;}
      if(Math.abs(P.x-x)<8){tick(4);return;}
      frame((P.x<x?'R':'L')+'J');
    }
    check(false,'could not scamper to x');
  }
  function blobwalk(x){
    action='blobwalk to '+x;
    for(let i=0;i<700;i++){
      quiet();if(P.dead){frame();continue;}
      if(Math.abs(P.x-x)<8){tick(4);return;}
      const dir=P.x<x?1:-1;
      const blobs=enemyList(rooms()).filter(e=>e.type==='lavablob');
      const threat=blobs.find(b=>Math.abs(b.x-P.x)<90);
      if(threat&&threat.y<390){tick(3);continue;}
      frame((dir>0?'R':'L')+'J');
    }
    check(false,'could not blobwalk to x');
  }
  function ventpass(vx){
    action='pass vent '+vx;
    for(let i=0;i<400;i++){
      quiet();if(P.dead){frame();continue;}
      if(P.x>vx+45)return;
      if(P.x<vx-60){frame('R');continue;}
      if((G.t+vx)%180<68){tick(4);continue;}
      frame('R');
    }
    check(false,'vent not passed');
  }
  function ventpassL(vx){
    action='pass vent '+vx+' west';
    for(let i=0;i<400;i++){
      quiet();if(P.dead){frame();continue;}
      if(P.x<vx-45)return;
      if(P.x>vx+60){frame('L');continue;}
      if((G.t+vx)%180<68){tick(4);continue;}
      frame('L');
    }
    check(false,'vent not passed west');
  }
  function pick(id){choose('Pick up '+ITEMS[id].name);check(G.inv.includes(id),'item not collected');}
  function use(id){choose('Use / drop '+ITEMS[id].name);check(!items.some(it=>it.room===G.room&&it.id===id),'item dropped instead of used');}

  frame('','J');check(G.mode==='intro','intro did not open');
  tick(145);shot('scene-intro-raid');tick(SCENE_TICKS);shot('scene-intro-escape');tick(SCENE_TICKS);shot('scene-intro-ashore');
  frame('','X');check(G.mode==='play','intro could not be skipped');quiet();here();
  walk(130);pick('plank');
  edge('R','3,1');walk(300);statePair('pier-bridge',[350,398,180,14],()=>use('plank'));walk(720);pick('bucket');
  edge('R','dockside');here();edge('R','tsquare');here();edge('R','tmarket');here();edge('R','4,1');walk(520);use('bucket');
  // ---- Stage B: town & beach loop ----
  edge('L','tmarket');edge('L','tsquare');edge('L','dockside');edge('L','3,1');edge('L','2,1');
  walk(120);choose('Cove path');here();
  walk(560);pick('spectacles');
  walk(200);choose('Down to the rock pools');here();
  walk(340);pick('fish');
  walk(620);choose('Back: Smuggler');
  walk(650);choose('Back: Shipwreck Beach');
  edge('R','3,1');edge('R','dockside');
  walk(390);statePair('dockside-cat',[320,350,140,70],()=>use('fish'));
  choose('Catnip ladder');here();
  walk(390);choose('Back: Gullwatch Dockside');
  edge('R','tsquare');
  walk(200);use('spectacles');
  edge('L','dockside');edge('L','3,1');edge('L','2,1');
  walk(120);choose('Cove path');
  edge('R','dunes');here();walk(400);pick('lever');
  edge('R','shallows');here();walk(250);pick('purse');
  edge('L','dunes');edge('L','cove');
  walk(650);choose('Back: Shipwreck Beach');
  edge('R','3,1');edge('R','dockside');edge('R','tsquare');edge('R','tmarket');
  walk(400);use('purse');check(G.inv.includes('crackers'),'crackers not granted');
  edge('L','tsquare');
  walk(500);use('crackers');check(G.inv.includes('chapelKey'),'chapel key not granted');
  walk(400);use('chapelKey');
  choose('Chapel door');here();
  walk(640);jump('',85);pick('bellrope');
  walk(600);waitGround();statePair('chapel-bell',[606,106,9,86],()=>use('bellrope'));
  walk(120);choose('Back: Gullwatch Square');
  edge('L','dockside');walk(90);choose('Town wall');here();
  walk(700);choose('Wall walk');here();
  walk(80);choose('Back: The Town Wall');
  walk(90);choose('Back: Gullwatch Dockside');
  edge('R','tsquare');edge('R','tmarket');edge('R','4,1');
  walk(80);choose('Cellar hatch');here();
  walk(500);pick('waxmould');
  walk(400);choose('Back: Sal');
  edge('L','tmarket');edge('L','tsquare');
  walk(620);choose('The lockup');here();
  walk(500);statePair('jail-cell',[640,260,80,160],()=>use('waxmould'));
  walk(120);choose('Back: Gullwatch Square');
  edge('R','tmarket');walk(620);choose('Down to the old dock');here();
  walk(400);statePair('dock-crane',[380,50,100,340],()=>use('lever'));
  walk(550);jump('',85);pick('heatboots');use('heatboots');check(flags.boots,'boots not worn');
  walk(150);choose('Back: Market Row');
  edge('R','4,1');here();
  edge('R','cliff');edge('R','point');walk(160);pick('crowbar');walk(280);choose('Wreck steps');
  walk(710);statePair('salvage-hatch',[738,334,62,86],()=>use('crowbar'));edge('R','salvage');
  walk(340);jump('',60);jump('R',65);walk(490);pick('helmet');walk(700);
  statePair('dive-entry',[608,345,170,25],()=>use('helmet'));choose('Dive passage');
  edge('R','pearl');walk(655);pick('pearl');edge('L','tide');walk(100);choose('Back: The Salvage Hold');
  edge('L','wreck');walk(100);choose('Back: Windlass Point');edge('L','cliff');edge('L','4,1');
  walk(520);use('pearl');edge('R','cliff');walk(170);use('springBucket');
  edge('L','4,1');edge('L','tmarket');edge('L','tsquare');edge('L','dockside');edge('L','3,1');edge('L','2,1');
  walk(590);jump('',70);jump('R',70);walk(664);jump('L',70);walk(571);jump('R',70);walk(694);jump('',70);
  jump();check(G.room==='2,0','did not reach Palm Tops');waitGround();here();
  walk(660);jump('L',65);walk(512);jump('L',65);walk(372);jump('L',65);walk(232);jump('L',65);walk(125);pick('key');
  walk(45);waitGround();check(G.room==='2,1','did not drop back to beach');
  edge('L','1,1');
  patrol('L',()=>P.x<310);waitGround();walk(74);statePair('jungle-gate',[23,200,78,194],()=>use('key'));
  patrol('R',()=>P.x>655);waitGround();
  walk(665);if(P.y>330)jump('',85);pick('rope');
  patrol('L',()=>P.x<310);waitGround();walk(300);statePair('rope-ladder',[282,26,38,300],()=>use('rope'));
  patrol('L',()=>P.x<310);waitGround();
  edge('L','0,1');
  walk(640);statePair('cave-light',[200,175,300,235],()=>{choose('Talk to Wick');choose('Light Wick');tick(53);quiet();here();});
  walk(448);jump('L');walk(65);jump('',90);walk(110);pick('powder');
  edge('L','slag');walk(580);statePair('lava-crossing',[270,421,255,50],()=>use('water'));
  edge('L','crater');edge('R','slag');edge('R','0,1');walk(300);jump('R');edge('R','1,1');
  walk(300);tick(235,'U');check(G.room==='1,0'&&P.ground,'fort ladder did not complete');here();
  walk(550);statePair('fort-powder',[501,274,125,25],()=>use('powder'));
  walk(300);tick(235,'D');check(G.room==='1,1'&&P.ground,'jungle ladder did not complete');
  // ---- jungle ruins expedition ----
  edge('R','2,1');walk(700);pick('banana');
  walk(590);jump('',70);jump('R',70);walk(664);jump('L',70);walk(571);jump('R',70);walk(694);jump('',70);
  jump();check(G.room==='2,0','palm climb for trail failed');waitGround();here();
  walk(700);pick('machete');choose('Deep jungle trail');here();
  scamper(560);use('banana');check(G.inv.includes('idol'),'idol not granted by Monkey Mo');
  scamper(660);use('machete');check(flags.vinesGone,'vines not cut');
  edge('R','jriver');here();scamper(720);edge('R','templegate');here();
  walk(150);choose('Shrine alcove');here();
  walk(650);choose('Back: The Temple Gate');
  walk(400);use('idol');check(flags.templeOpen,'temple not opened');
  walk(620);choose('Temple entrance');here();
  walk(285);tick(8);walk(410);tick(8);walk(540);tick(10);
  check(flags.tilesOK,'tile order puzzle did not open the inner door');
  walk(120);choose('Mural room');here();
  walk(500);pick('mirrorshard');
  walk(400);choose('Back: The Temple Hall');
  walk(680);choose('Inner door');here();
  walk(420);use('mirrorshard');check(flags.mirror,'mirror beam not restored');
  walk(680);choose('Sanctum door');here();
  walk(400);choose('Pick up the Sun Medallion');check(flags.sunMed,'sun medallion not claimed');
  walk(400);choose('Back: The Mirror Chamber');
  walk(90);choose('Back: The Temple Hall');
  walk(90);choose('Back: The Temple Gate');
  edge('L','jriver');scamper(60);edge('L','jdeep');scamper(90);
  walk(90);choose('Back: The Palm Tops');
  walk(45);waitGround();check(G.room==='2,1','did not drop back to beach after jungle');
  edge('L','1,1');
  // ---- volcano forge expedition ----
  walk(300);tick(235,'U');check(G.room==='1,0'&&P.ground,'fort ladder for bellows failed');
  walk(200);pick('bellows');
  walk(300);tick(235,'D');check(G.room==='1,1'&&P.ground,'jungle ladder after bellows failed');
  patrol('L',()=>G.room==='0,1');here();
  walk(448);jump('L');walk(65);edge('L','slag');here();
  walk(140);pick('ironore');
  edge('L','crater');here();
  edge('L','ashfield');here();
  blobwalk(80);choose('Caldera rim path');here();
  walk(700);choose('Back: The Ash Flats');
  scamper(60);edge('L','vents');here();
  ventpassL(650);
  walk(620);choose('Forge door');here();
  walk(300);use('bellows');check(flags.forgeLit,'forge not lit');
  use('ironore');check(flags.fireMed,'fire medallion not forged');
  walk(90);choose('Back: The Steam Vents');
  ventpass(650);
  walk(760);edge('R','ashfield');blobwalk(730);edge('R','crater');
  walk(375);jump('',65);jump('R',65);walk(515);pick('ember');
  walk(760);edge('R','slag');edge('R','0,1');
  walk(300);jump('R');walk(640);
  patrol('R',()=>G.room==='1,1');
  patrol('R',()=>G.room==='2,1');edge('R','3,1');edge('R','dockside');edge('R','tsquare');edge('R','tmarket');edge('R','4,1');edge('R','cliff');edge('R','point');edge('R','keeper');edge('R','lamp');
  walk(580);statePair('beacon-lamp',[330,5,182,130],()=>{
    use('ember');check(G.mode==='cut','beacon scene did not open');
    tick(76);shot('scene-beacon-ignition');tick(78);shot('scene-beacon-signal');tick(36);quiet();
    check(G.mode==='play','beacon scene did not finish');
  });
  edge('L','keeper');edge('L','point');edge('L','cliff');edge('L','4,1');edge('L','tmarket');
  // ---- lighthouse interior sweep: stash the token, fetch crank+oil, fix the lift ----
  walk(400);choose('Use / drop a brass signal token');check(!G.inv.includes('token'),'token should be stashed');
  walk(620);choose('Down to the old dock');
  walk(350);pick('crank');walk(120);pick('lampoil');
  walk(150);choose('Back: Market Row');
  edge('R','4,1');edge('R','cliff');edge('R','point');edge('R','keeper');
  walk(150);choose('Lighthouse door');here();
  walk(700);use('crank');check(flags.crankIn,'crank not fitted');
  use('lampoil');check(flags.oiled,'gears not oiled');
  walk(210);jump('',80);pick('telescope');
  walk(700);choose('Ride the lift');here();
  walk(90);choose('Back: The Lighthouse Base');
  walk(90);choose('Back: The Keeper');
  edge('L','point');edge('L','cliff');edge('L','4,1');edge('L','tmarket');edge('L','tsquare');edge('L','dockside');
  walk(390);choose('Catnip ladder');here();
  walk(200);pick('lenscloth');
  walk(390);choose('Back: Gullwatch Dockside');
  edge('R','tsquare');edge('R','tmarket');edge('R','4,1');edge('R','cliff');edge('R','point');edge('R','keeper');
  walk(150);choose('Lighthouse door');
  walk(700);choose('Ride the lift');
  walk(460);use('lenscloth');check(flags.lensClean,'lens not cleaned');
  walk(700);choose('Up to the beacon');here();
  walk(480);use('telescope');check(flags.spotted,'flagship not spotted');
  edge('L','keeper');edge('L','point');edge('L','cliff');edge('L','4,1');edge('L','tmarket');
  walk(400);pick('token');check(G.inv.includes('token'),'token not recovered');
  edge('L','tsquare');edge('L','dockside');edge('L','3,1');edge('L','2,1');edge('L','1,1');
  patrol('L',()=>P.x<310);waitGround();
  walk(300);tick(235,'U');check(G.room==='1,0'&&P.ground,'fort ladder did not complete on return');
  walk(550);choose('Climb into the cannon');check(G.mode==='cut','launch scene did not open');
  tick(49);shot('scene-launch-fuse');tick(18);shot('scene-launch-blast');tick(57);shot('scene-launch-flight');
  frame('','X');check(G.room==='5,1','skipping launch did not land aboard');
  waitGround();here();
  patrol('R',()=>G.room==='quarter');here();
  patrol('R',()=>P.x>=711);
  waitGround();walk(720);choose('Below decks');walk(633);
  statePair('purser-locker',[600,352,68,61],()=>use('token'));edge('R','brig');walk(578);
  statePair('brig-cell',[640,165,125,233],()=>{
    use('cellKey');check(G.mode==='cut','rescue scene did not open');
    tick(108);shot('scene-rescue-escape');tick(55);shot('scene-rescue-ladder');
    frame('','J');quiet();check(G.mode==='play','rescue could not be skipped');
  });
  walk(525);choose('Admiral’s cabin');walk(435);
  statePair('admiral-cannon-and-chest',[434,351,153,63],()=>use('grog'));
  tick(15,'R');check(G.mode==='ending','recovered treasure did not show ending');
  tick(225);shot('scene-ending');tick(480);shot('scene-win');
  return {mode:G.mode,visited:[...visited],roomCount:Object.keys(ROOMS).length,coins:G.coins,total:TOTAL_COINS,lives:G.lives,shots:Object.keys(shots),changes};
}
