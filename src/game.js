'use strict';
const W=800,H=480,HUD=80;
const cv=document.getElementById('game'),cx=cv.getContext('2d');
cv.width=W;cv.height=H+HUD;
const IMG={};
for(const k in ASSETS){const i=new Image();i.src=ASSETS[k];IMG[k]=i;}
const CW=70,CH=67,ANIM={idle:[0,4],walk:[1,6],jump:[2,6],act:[3,5]};

// ---------- audio ----------
let AC=null;
function snd(f,d,type='square',f2=null,vol=0.08){if(window.MUTE)return;
  try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,AC.currentTime+d);
  g.gain.value=vol;g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);
  o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}
}
function noise(d,vol=0.25){if(window.MUTE)return;
  try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();
  const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length);
  const s=AC.createBufferSource(),g=AC.createGain();g.gain.value=vol;s.buffer=b;s.connect(g);g.connect(AC.destination);s.start();}catch(e){}
}
const SFX={jump:()=>snd(220,0.18,'square',440),coin:()=>{snd(988,0.07);setTimeout(()=>snd(1319,0.12),70)},
pick:()=>snd(660,0.1,'triangle',880),drop:()=>snd(330,0.1,'triangle',220),boom:()=>{noise(0.8,0.4);snd(120,0.6,'sawtooth',40,0.15)},
talk:()=>snd(500,0.04,'square',null,0.04),fuse:()=>noise(0.4,0.08),ok:()=>{snd(523,0.1);setTimeout(()=>snd(659,0.1),100);setTimeout(()=>snd(784,0.2),200)}};

// ---------- input ----------
const K={};let pressed={};
const KEYMAP={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',Space:'J',KeyE:'A',Enter:'A',Escape:'X',KeyM:'V',KeyN:'M',KeyC:'C',Tab:'V'};
addEventListener('keydown',e=>{const k=KEYMAP[e.code];if(k){if(!K[k])pressed[k]=true;K[k]=true;e.preventDefault();}});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k){K[k]=false;e.preventDefault();}});
addEventListener('blur',()=>{for(const k in K)K[k]=false;pressed={};document.querySelectorAll('[data-k].on').forEach(b=>b.classList.remove('on'));});
document.querySelectorAll('[data-k]').forEach(b=>{
  const k=b.dataset.k;
  const dn=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!K[k])pressed[k]=true;K[k]=true;b.classList.add('on')};
  const up=e=>{e.preventDefault();K[k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
});
// pinch/double-tap zoom is easy to trigger by accident on tablets and hard to undo in-game
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault();},{passive:false});
let lastTap=0;
document.addEventListener('touchend',e=>{const n=performance.now();if(n-lastTap<350)e.preventDefault();lastTap=n;},{passive:false});
cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*W/r.width,my=(e.clientY-r.top)*(H+HUD)/r.height;
  if(G.mode==='menu'){const i=menuHit(mx,my);if(i>=0){G.menu.sel=i;pressed.A=true;}else pressed.X=true;}
  else if(G.mode==='map')G.mode='play';
  else if(G.mode!=='play'||G.dialog.length)pressed.A=true;
});

// ---------- items ----------
const ITEMS={
  plank:{name:'a driftwood plank'},bucket:{name:'an empty bucket'},grog:{name:'a bucket of grog'},
  key:{name:'a rusty key'},rope:{name:'a coil of rope'},powder:{name:'a keg of gunpowder'},
  crowbar:{name:'a salvage crowbar'},helmet:{name:'a diving helmet'},pearl:{name:'a moon pearl'},
  springBucket:{name:'a tin pail'},water:{name:'a pail of springwater'},ember:{name:'a hot ember'},
  token:{name:'a brass signal token'},cellKey:{name:'the brig key'},
  fish:{name:'a shiny fish'},purse:{name:'a coin purse'},crackers:{name:'a twist of crackers'},
  spectacles:{name:'the Mayor’s spectacles'},lever:{name:'a crane lever'},waxmould:{name:'a wax key mould'},
  chapelKey:{name:'a little bronze key'},bellrope:{name:'a bell rope'},
  machete:{name:'a jungle machete'},banana:{name:'a ripe banana'},idol:{name:'the golden idol'},
  mirrorshard:{name:'a mirror shard'},sunmedallion:{name:'the Sun Medallion'},bellows:{name:'the smith’s bellows'},
  ironore:{name:'a lump of iron ore'},firemedallion:{name:'the Fire Medallion'},heatboots:{name:'heat-proof boots'},
  lampoil:{name:'a flask of lamp oil'},lenscloth:{name:'a lens cloth'},crank:{name:'a crank handle'},
  telescope:{name:'a brass spyglass'}
};
const ITEMW={plank:46,bucket:30,grog:30,key:26,rope:36,powder:32,crowbar:38,helmet:34,pearl:22,springBucket:28,water:28,ember:20,token:24,cellKey:26,fish:36,purse:26,crackers:26,spectacles:26,lever:32,waxmould:30,chapelKey:22,bellrope:34,machete:38,banana:30,idol:30,mirrorshard:32,sunmedallion:28,bellows:34,ironore:28,firemedallion:28,heatboots:32,lampoil:22,lenscloth:30,crank:32,telescope:36};
const ITEMSPMAP={bellrope:'rope'};
function drawItem(id,x,y){
  const sp=IMG['sp_'+(ITEMSPMAP[id]||id)];
  if(sp&&sp.width){
    const w=ITEMW[id]||30,h=w*sp.height/sp.width;
    cx.fillStyle='rgba(10,18,10,0.28)';cx.beginPath();cx.ellipse(x,y+2,w*0.42,3.5,0,0,7);cx.fill();
    cx.drawImage(sp,x-w/2,y-h,w,h);return;
  }
  cx.save();cx.translate(x,y);
  const st=(c)=>{cx.strokeStyle='#1a1008';cx.lineWidth=2;cx.fillStyle=c;};
  if(id==='plank'){st('#a8743c');cx.fillRect(-24,-10,48,10);cx.strokeRect(-24,-10,48,10);cx.fillStyle='#6b4520';cx.fillRect(-20,-6,6,2);cx.fillRect(8,-7,8,2);}
  else if(['bucket','grog','springBucket','water'].includes(id)){st(id==='bucket'||id==='grog'?'#8a6a44':'#a7b9b8');cx.beginPath();cx.moveTo(-12,-22);cx.lineTo(12,-22);cx.lineTo(9,0);cx.lineTo(-9,0);cx.closePath();cx.fill();cx.stroke();
    cx.fillStyle='#555';cx.fillRect(-12,-16,24,3);cx.fillRect(-10,-6,20,3);
    cx.beginPath();cx.arc(0,-22,12,Math.PI,0);cx.stroke();
    if(id==='water'){cx.fillStyle='#6ee1ff';cx.fillRect(-11,-23,22,4);}
    if(id==='grog'){cx.fillStyle='#7cc23a';cx.fillRect(-11,-23,22,4);cx.fillStyle='#c8f080';cx.beginPath();cx.arc(-4,-26,3,0,7);cx.arc(4,-27,2,0,7);cx.fill();}}
  else if(id==='key'||id==='cellKey'){st(id==='key'?'#c9a13a':'#c1dce2');cx.beginPath();cx.arc(-10,-8,7,0,7);cx.fill();cx.stroke();cx.fillRect(-4,-10,22,4);cx.strokeRect(-4,-10,22,4);cx.fillRect(12,-8,4,7);cx.fillRect(6,-8,3,5);
    cx.fillStyle='#1a1008';cx.beginPath();cx.arc(-10,-8,3,0,7);cx.fill();}
  else if(id==='rope'){cx.strokeStyle='#c2a060';cx.lineWidth=4;for(let i=0;i<3;i++){cx.beginPath();cx.ellipse(0,-9-i*2,16-i*3,7-i,0,0,7);cx.stroke();}
    cx.strokeStyle='#6b5428';cx.lineWidth=1;cx.beginPath();cx.ellipse(0,-9,16,7,0,0,7);cx.stroke();}
  else if(id==='powder'){st('#7b4f26');cx.beginPath();cx.ellipse(0,-14,13,15,0,0,7);cx.fill();cx.stroke();cx.fillStyle='#333';cx.fillRect(-13,-22,26,3);cx.fillRect(-13,-8,26,3);
    cx.fillStyle='#f0e0b0';cx.font='bold 9px monospace';cx.textAlign='center';cx.fillText('XXX',0,-11);}
  else if(id==='crowbar'){cx.strokeStyle='#a6c7d3';cx.lineWidth=5;cx.beginPath();cx.moveTo(-17,-3);cx.lineTo(12,-21);cx.quadraticCurveTo(22,-23,22,-15);cx.stroke();}
  else if(id==='helmet'){st('#bc7845');cx.beginPath();cx.arc(0,-15,15,0,7);cx.fill();cx.stroke();st('#72c9cc');cx.beginPath();cx.arc(0,-15,8,0,7);cx.fill();cx.stroke();cx.fillStyle='#d5ffff';cx.fillRect(-4,-20,5,2);}
  else if(id==='pearl'||id==='token'||id==='ember'){
    st({pearl:'#e3dafa',token:'#e5ac40',ember:'#f76532'}[id]);cx.beginPath();cx.arc(0,-10,10,0,7);cx.fill();cx.stroke();
    cx.fillStyle='#fff2af';cx.fillRect(-4,-15,6,3);
  }
  cx.restore();
}

// ---------- world ----------
const flags={bridge:false,gate:false,ladder:false,wick:false,loaded:false,defused:false,grogGiven:false,metAdmiral:false,metBill:false,
  hatch:false,air:false,trade:false,cooled:false,beacon:false,sailed:false,locker:false,crew:false,
  catGone:false,pollyFed:false,chapelOpen:false,bell:false,specs:false,cell2:false,crane:false,wickMet:false,
  vinesGone:false,moHelp:false,templeOpen:false,tilesOK:false,mirror:false,forgeLit:false,forged:false,
  crankIn:false,oiled:false,lensClean:false,spotted:false,boots:false,sunMed:false,fireMed:false};
const R=(x,y,w,t)=>({x,y,w,t});
const floor=t=>R(0,420,W,t);
const ROOMS={
 '2,1':{name:'Shipwreck Beach',bg:'beach',plats:[R(0,420,800,'sand'),R(520,345,90,'frond'),R(650,270,90,'frond'),R(520,195,90,'frond'),R(650,120,90,'frond'),R(650,45,100,'frond')],
   coins:[[300,330],[565,300],[695,225],[565,150],[700,20]],palms:[[565,420],[695,420]]},
 '2,0':{name:'The Palm Tops',bg:'sky',plats:[R(640,455,120,'frond'),R(500,385,100,'frond'),R(360,315,100,'frond'),R(220,245,100,'frond'),R(70,175,110,'frond')],
   coins:[[550,340],[410,270],[270,200],[125,130],[700,410]]},
 '1,1':{name:'Bilge Rat Jungle',bg:'jungle',plats:[R(0,420,800,'grass'),R(600,330,130,'rock')],coins:[[150,380],[480,330],[665,240],[760,380]],
   rats:[{x:500,min:400,max:700,v:0.9}]},
 '1,0':{name:'The Old Fort',bg:'fort',plats:[R(0,380,800,'stone'),R(80,305,110,'stone')],coins:[[135,265],[420,330],[740,330]]},
 '0,1':{name:'Pitch-Black Cave',bg:'cave',dark:true,plats:[R(0,420,330,'rock'),R(430,420,370,'rock'),R(50,320,150,'rock')],
   hazards:[[330,440,100,40,'spikes']],coins:[[380,340],[250,380],[700,380],[120,280]]},
 '3,1':{name:'The Rickety Pier',bg:'pier',plats:[R(0,400,340,'wood'),R(540,400,260,'wood')],hazards:[[0,452,800,40,'water']],
   coins:[[400,300],[440,300],[480,300],[700,360]]},
 '4,1':{name:"Sal's Smuggler Tavern",bg:'tavern',plats:[floor('deck'),R(60,345,160,'shelf'),R(300,270,120,'shelf'),R(485,245,90,'shelf'),R(620,220,140,'shelf')],
   coins:[[130,305],[690,180],[360,230]]},
 '5,1':{name:"Ironclad's Flagship",bg:'deck',plats:[floor('deck'),R(100,355,130,'wood'),R(285,290,130,'wood'),R(415,220,120,'wood'),R(560,345,110,'wood')],
   coins:[[210,313],[440,180],[615,303],[60,380]],rats:[{x:420,min:250,max:600,v:1.3}]},
 '6,1':{name:"The Admiral's Cabin",bg:'cabin',plats:[floor('deck'),R(90,345,120,'shelf')],coins:[[150,305],[300,380]]},
 cliff:{name:'Gullwatch Path',bg:'cliff',plats:[floor('grass'),R(245,345,145,'rock'),R(455,280,115,'rock')],coins:[[180,375],[330,302],[510,237],[660,374]],enemies:[{type:'seagull',x:400,base:140,min:150,max:650,v:1.2}]},
 point:{name:'Windlass Point',bg:'cliff',plats:[floor('grass'),R(260,350,160,'rock'),R(490,280,105,'rock')],coins:[[155,378],[375,311],[543,244]],enemies:[{type:'seagull',x:300,base:130,min:120,max:600,v:-1.1}]},
 keeper:{name:"The Keeper’s Quarters",bg:'lighthouse',plats:[floor('stone'),R(75,352,140,'stone'),R(190,285,140,'stone'),R(270,215,290,'stone')],coins:[[180,374],[352,175]]},
 lamp:{name:'The Beacon Room',bg:'lighthouse',plats:[floor('stone'),R(75,352,140,'stone'),R(190,285,140,'stone'),R(270,215,290,'stone')],coins:[[144,311],[435,173],[690,375]]},
 wreck:{name:'The Broken Kestrel',bg:'wreck',plats:[floor('deck'),R(290,345,160,'wood')],coins:[[185,375],[370,304],[680,375]]},
 salvage:{name:'The Salvage Hold',bg:'wreck',plats:[floor('deck'),R(235,345,120,'wood'),R(430,275,130,'wood')],coins:[[300,308],[500,230],[685,375]]},
 tide:{name:'The Drowned Gallery',bg:'grotto',plats:[floor('rock'),R(250,345,140,'rock'),R(460,275,135,'rock')],coins:[[320,303],[530,232],[690,375]]},
 pearl:{name:'The Moonpool',bg:'grotto',plats:[floor('rock'),R(295,350,135,'rock')],coins:[[195,368],[360,303],[655,360]]},
 slag:{name:'The Slag Run',bg:'volcano',plats:[R(0,420,265,'rock'),R(535,420,265,'rock')],coins:[[140,373],[400,373],[665,373]]},
 crater:{name:'Cinder Crown',bg:'volcano',plats:[floor('rock'),R(245,350,140,'rock'),R(445,280,145,'rock')],coins:[[155,375],[310,306],[515,237]]},
 quarter:{name:'The Quarterdeck',bg:'deck',plats:[floor('deck'),R(230,345,150,'wood'),R(480,300,125,'wood')],coins:[[320,306],[548,256],[685,375]],rats:[{x:460,min:350,max:755,v:1.4}]},
 stores:{name:"The Purser’s Hold",bg:'hold',plats:[floor('deck'),R(170,345,145,'shelf')],coins:[[225,305],[370,375]]},
 brig:{name:'The Lower Brig',bg:'hold',plats:[floor('deck'),R(175,350,135,'shelf')],coins:[[240,302],[570,375],[700,375]]},
 // ---- Stage B: Gullwatch Town + beach extension ----
 dockside:{name:'Gullwatch Dockside',bg:'dock',plats:[floor('deck'),R(340,330,110,'wood'),R(600,270,120,'wood')],coins:[[395,290],[655,230],[80,375],[730,375]]},
 roofs:{name:'Dockside Roofs',bg:'dock',plats:[floor('deck'),R(80,300,130,'wood'),R(300,230,130,'wood'),R(520,300,130,'wood')],coins:[[140,260],[360,190],[580,260],[700,375],[60,375]]},
 tsquare:{name:'Gullwatch Square',bg:'market',plats:[floor('stone'),R(250,340,120,'stone'),R(560,340,120,'stone')],coins:[[305,300],[615,300],[90,375],[710,375]]},
 tmarket:{name:'Market Row',bg:'market',plats:[floor('stone'),R(120,335,130,'shelf'),R(480,335,130,'shelf')],coins:[[180,295],[545,295],[700,375]]},
 tdock:{name:'The Old Dock',bg:'dock',plats:[floor('deck'),R(500,335,110,'wood')],coins:[[80,375],[550,295],[700,230],[350,375]]},
 tchapel:{name:'Gullwatch Chapel',bg:'chapel',plats:[floor('stone'),R(600,330,110,'stone')],coins:[[150,375],[655,290],[400,375]]},
 tjail:{name:'The Lockup',bg:'jail',plats:[floor('stone'),R(90,340,120,'stone')],coins:[[145,300],[700,375],[560,375]]},
 twall:{name:'The Town Wall',bg:'fort',plats:[floor('stone'),R(200,320,120,'stone')],coins:[[255,280],[90,375],[700,375]]},
 lookout:{name:'The Lookout',bg:'cliff',plats:[floor('grass'),R(300,330,140,'rock')],coins:[[365,290],[90,375],[700,375],[500,375]]},
 cove:{name:"Smuggler's Cove",bg:'beach',plats:[floor('sand'),R(250,340,110,'sand'),R(520,300,110,'sand')],coins:[[300,300],[570,260],[90,375],[700,375]]},
 dunes:{name:'The Dunes',bg:'beach',plats:[floor('sand'),R(350,335,120,'sand')],coins:[[405,295],[90,375],[700,375]]},
 shallows:{name:'The Shallows',bg:'beach',plats:[floor('sand'),R(200,345,110,'sand'),R(500,345,110,'sand')],coins:[[250,305],[550,305],[400,375]],enemies:[{type:'crab',x:350,min:150,max:550,v:0.9},{type:'seagull',x:500,base:150,min:200,max:700,v:-1.3}]},
 rockpool:{name:'The Rock Pools',bg:'grotto',plats:[floor('rock'),R(280,340,120,'rock')],coins:[[335,300],[90,375],[700,375]],enemies:[{type:'crab',x:500,min:430,max:700,v:-1.0}]},
 tcellar:{name:"Sal's Cellar",bg:'hold',plats:[floor('deck'),R(300,340,130,'shelf')],coins:[[360,300],[90,375],[700,375]]},
 // ---- Stage C: jungle ruins, volcano depths, lighthouse ----
 jdeep:{name:'The Deep Jungle',bg:'jungle',plats:[floor('grass'),R(260,330,130,'frond'),R(520,300,120,'frond')],coins:[[320,290],[580,260],[90,375],[700,375]],
   enemies:[{type:'snake',x:250,base:180,min:120,max:330,v:0}]},
 templegate:{name:'The Temple Gate',bg:'temple',plats:[floor('grass'),R(120,335,120,'stone'),R(560,335,120,'stone')],coins:[[180,295],[620,295],[400,375],[700,375]],
   enemies:[{type:'snake',x:200,base:170,min:140,max:330,v:0}]},
 thall:{name:'The Temple Hall',bg:'temple',plats:[floor('stone'),R(240,320,110,'stone'),R(480,320,110,'stone')],coins:[[295,280],[535,280],[90,375],[700,375]],
   enemies:[{type:'bat',x:300,base:150,min:100,max:700,v:1.8},{type:'bat',x:550,base:210,min:100,max:700,v:-1.4}]},
 tmural:{name:'The Mural Room',bg:'temple',plats:[floor('stone'),R(330,330,140,'stone')],coins:[[400,290],[90,375],[700,375]]},
 tmirror:{name:'The Mirror Chamber',bg:'temple',plats:[floor('stone'),R(140,330,110,'stone'),R(560,330,110,'stone')],coins:[[195,290],[615,290],[400,375]],
   enemies:[{type:'bat',x:400,base:160,min:100,max:700,v:1.6}]},
 tsanctum:{name:'The Sun Sanctum',bg:'temple',plats:[floor('stone'),R(330,300,140,'stone')],coins:[[200,375],[600,375],[400,240]]},
 ashfield:{name:'The Ash Flats',bg:'volcano',plats:[floor('rock'),R(300,330,130,'rock')],coins:[[365,290],[90,375],[700,375],[500,375]],
   enemies:[{type:'lavablob',x:430,min:400,max:480,v:0.9}]},
 vents:{name:'The Steam Vents',bg:'volcano',plats:[floor('rock'),R(240,335,115,'rock'),R(480,335,115,'rock')],coins:[[300,295],[540,295],[700,375]],
   enemies:[{type:'lavablob',x:300,min:270,max:340,v:-0.9}]},
 forge:{name:'The Volcano Forge',bg:'forge',plats:[floor('rock'),R(120,335,120,'rock'),R(560,335,120,'rock')],coins:[[180,295],[620,295],[400,375]]},
 lhbase:{name:'The Lighthouse Base',bg:'lighthouse',plats:[floor('stone'),R(150,335,120,'stone')],coins:[[210,295],[90,375],[700,375]]},
 jriver:{name:'The Jungle River',bg:'river',plats:[floor('grass'),R(280,335,120,'rock'),R(520,300,120,'rock')],coins:[[340,295],[580,260],[90,375],[700,375]],
   enemies:[{type:'snake',x:450,base:160,min:380,max:560,v:0}]},
 jshrine:{name:'The Jungle Shrine',bg:'temple',plats:[floor('grass'),R(340,330,120,'stone')],coins:[[400,290],[200,375],[600,375],[90,375]]},
 overlook:{name:'The Caldera Rim',bg:'volcano',plats:[floor('rock'),R(300,320,130,'rock')],coins:[[365,280],[90,375],[700,375],[500,375]],
   enemies:[{type:'lavablob',x:420,min:390,max:470,v:0.9}]},
 lhmid:{name:'The Lens Room',bg:'lamproom',plats:[floor('stone'),R(300,330,130,'stone'),R(520,300,120,'stone')],coins:[[365,290],[580,260],[90,375]]}
};
const LINKS=[
 ['slag','0,1'],['crater','slag'],['0,1','1,1',()=>flags.gate],['1,1','2,1'],['2,1','3,1'],
 ['3,1','dockside'],['dockside','tsquare'],['tsquare','tmarket'],['tmarket','4,1'],['cove','dunes'],['dunes','shallows'],
 ['4,1','cliff'],['cliff','point'],['point','keeper'],['keeper','lamp'],['wreck','salvage',()=>flags.hatch],
 ['tide','pearl'],['5,1','quarter'],['stores','brig'],
 ['jdeep','jriver'],['jriver','templegate'],['vents','ashfield'],['ashfield','crater']
];
const DOORS=[
 ['2,0',700,'jdeep',90,'Deep jungle trail'],
 ['templegate',150,'jshrine',650,'Shrine alcove'],
 ['templegate',620,'thall',90,'Temple entrance',()=>flags.templeOpen,'The great stone door is sealed. The statue beside it is missing something.'],
 ['thall',120,'tmural',400,'Mural room'],
 ['thall',680,'tmirror',90,'Inner door',()=>flags.tilesOK,'A stone door carved with a sun, a moon and stars. It will not budge.'],
 ['tmirror',680,'tsanctum',400,'Sanctum door',()=>flags.mirror,'Sealed tight. A shaft of light falls on an empty bronze bracket beside the door.'],
 ['vents',620,'forge',90,'Forge door'],
 ['ashfield',80,'overlook',700,'Caldera rim path'],
 ['keeper',150,'lhbase',90,'Lighthouse door'],
 ['lhbase',700,'lhmid',90,'Ride the lift',()=>flags.crankIn&&flags.oiled,'The lift is dead — the crank shaft is missing its handle and the gears look bone dry.'],
 ['lhmid',700,'lamp',90,'Up to the beacon'],
 ['point',280,'wreck',100,'Wreck steps'],
 ['salvage',700,'tide',100,'Dive passage',()=>flags.air,'I need a diving helmet before I go under.'],
 ['quarter',720,'stores',525,'Below decks'],
 ['brig',525,'6,1',100,"Admiral’s cabin",()=>flags.crew,"I won't leave the crew in irons."],
 ['5,1',65,'1,0',440,"Bill’s skiff",()=>flags.sailed,"Bill hasn't brought the skiff in yet."],
 ['dockside',390,'roofs',390,'Catnip ladder',()=>flags.catGone,"That fat cat is sat right on the ladder. It's not moving for less than a fish."],
 ['tsquare',400,'tchapel',120,'Chapel door',()=>flags.chapelOpen,'The chapel door is locked. A little bronze key would fit.'],
 ['tsquare',620,'tjail',120,'The lockup'],
 ['tmarket',620,'tdock',150,'Down to the old dock'],
 ['dockside',90,'twall',90,'Town wall'],
 ['twall',700,'lookout',80,'Wall walk',()=>flags.bell,'The curfew guard blocks the wall walk. Something about a bell.'],
 ['lookout',700,'cliff',80,'Cliff path'],
 ['2,1',120,'cove',650,'Cove path'],
 ['cove',200,'rockpool',620,'Down to the rock pools'],
 ['4,1',80,'tcellar',400,'Cellar hatch']
];
const TOTAL_COINS=Object.values(ROOMS).reduce((a,r)=>a+(r.coins||[]).length,0);
let items=[{id:'plank',room:'2,1',x:130,y:420},{id:'key',room:'2,0',x:125,y:175},{id:'rope',room:'1,1',x:690,y:330},
 {id:'bucket',room:'3,1',x:720,y:400},{id:'powder',room:'0,1',x:110,y:320},
 {id:'crowbar',room:'point',x:160,y:420},{id:'helmet',room:'salvage',x:490,y:275},
 {id:'pearl',room:'pearl',x:655,y:420},{id:'ember',room:'crater',x:515,y:280},
 {id:'fish',room:'rockpool',x:340,y:420},{id:'purse',room:'shallows',x:250,y:420},{id:'spectacles',room:'cove',x:560,y:420},
 {id:'lever',room:'dunes',x:400,y:420},{id:'waxmould',room:'tcellar',x:500,y:420},{id:'bellrope',room:'tchapel',x:620,y:330},
 {id:'machete',room:'2,0',x:700,y:455},{id:'banana',room:'2,1',x:700,y:420},{id:'mirrorshard',room:'tmural',x:500,y:420},
 {id:'bellows',room:'1,0',x:200,y:380},{id:'ironore',room:'slag',x:140,y:420},{id:'crank',room:'tdock',x:350,y:420},
 {id:'lampoil',room:'tdock',x:120,y:420},{id:'lenscloth',room:'roofs',x:200,y:420},{id:'telescope',room:'lhbase',x:210,y:335},
 {id:'sunmedallion',room:'tsanctum',x:400,y:420}];
const NPCS={
 '2,1':[{id:'bill',name:'Barnacle Bill',x:260,y:420}],
 '4,1':[{id:'sal',name:'Sal',x:520,y:420}],
 '0,1':[{id:'wick',name:'Wick',x:640,y:420}],
 keeper:[{id:'bill',name:'Barnacle Bill',x:550,y:420}],
 brig:[{id:'bill',name:'the crew',x:665,y:420,crew:true},{id:'sal',name:'the crew',x:735,y:420,crew:true}],
 '6,1':[{id:'admiral',name:'Admiral Ironclad',x:690,y:420}],
 dockside:[{id:'granny',name:'Granny Gull',x:170,y:420},{id:'cat',name:'the dock cat',x:390,y:420,hide:'catGone'}],
 tsquare:[{id:'mayor',name:'Mayor Pumice',x:200,y:420},{id:'polly',name:'Polly the parrot',x:500,y:420}],
 tmarket:[{id:'cobbler',name:'Cobbler Crabbe',x:400,y:420}],
 twall:[{id:'guard',name:'Guard Snoozle',x:640,y:420}],
 jdeep:[{id:'monkey',name:'Monkey Mo',x:560,y:420}],
 forge:[{id:'smith',name:'Smith Ember',x:350,y:420}],
 lhbase:[{id:'keepern',name:'Keeper Lumen',x:400,y:420}]
};
const LADDER={x:300,w:34};
function roomWalls(key){
  const w=[];if(key==='1,1'&&!flags.gate)w.push([0,0,26,420]);
  if(key==='6,1'&&!flags.defused)w.push([640,0,160,420]);
  if(key==='brig'&&!flags.crew)w.push([620,0,20,420]);
  if(key==='tjail'&&!flags.cell2)w.push([640,0,20,420]);
  if(key==='jdeep'&&!flags.vinesGone)w.push([740,0,60,480]);
  return w;
}
function roomPlats(key){
  const r=ROOMS[key],p=r.plats.slice();
  if(key==='3,1'&&flags.bridge)p.push(R(330,400,220,'plank'));
  if(key==='slag'&&flags.cooled)p.push(R(258,420,284,'rock'));
  if(key==='tdock'&&flags.crane)p.push(R(620,270,140,'wood'));
  return p;
}
function roomHazards(key){
  return key==='slag'&&!flags.cooled?[[265,425,270,55,'lava']]:ROOMS[key].hazards||[];
}
function ladderRect(key){
  if(!flags.ladder)return null;
  if(key==='1,1')return {x:LADDER.x-LADDER.w/2,y:-10,w:LADDER.w,h:430};
  if(key==='1,0')return {x:LADDER.x-LADDER.w/2,y:380,w:LADDER.w,h:110};
  return null;
}
// Data-driven puzzle rules: when {item used in room within x0..x1} then run effects.
// Effects: set=flag, grant=item into inventory, say=[who,text] lines, cut=cutscene, sfx=ok, fn=special script.
const USES=[
 {item:'plank',room:'3,1',x0:240,x1:345,set:'bridge',say:[['rusty',"I wedge the plank across the gap. Sturdy enough for a cannonball... I hope."]]},
 {item:'bucket',room:'4,1',x0:430,x1:610,set:'grogGiven',grant:'grog',say:[['sal',"A bucket! Lovely. Hold it under me tap, dearie... There. Me strongest grog. Strong enough to drown a powder magazine, that is."]]},
 {item:'key',room:'1,1',x0:0,x1:110,set:'gate',sfx:1,say:[['rusty',"The key grinds round and the old cave gate creaks open."]]},
 {item:'rope',room:'1,1',x0:240,x1:360,set:'ladder',say:[['rusty',"I lob the rope over the big branch and knot it into a ladder. Up I go!"]]},
 {item:'powder',room:'1,0',x0:470,x1:720,set:'loaded',say:[['rusty',"I tip the gunpowder down the barrel. This old cannon is loaded... and it's still missing a cannonball. Hmm."]]},
 {item:'grog',room:'6,1',x0:420,x1:660,fn:defuse},
 {item:'crowbar',room:'wreck',x0:675,x1:800,set:'hatch',say:[['rusty',"The hatch is loose! The old salvage hold lies beyond."]]},
 {item:'helmet',room:'salvage',x0:640,x1:760,set:'air',say:[['rusty',"Helmet sealed. Now I can breathe in the drowned gallery."]]},
 {item:'pearl',room:'4,1',x0:430,x1:610,set:'trade',grant:'springBucket',say:[['sal',"A moon pearl! I'll trade ye this tin pail. Fill it at the spring on Gullwatch Path. Seawater won't set the island slag like springwater does."]]},
 {item:'springBucket',room:'cliff',x0:115,x1:220,grant:'water',say:[['rusty',"Cold as the deep! That ought to put the slag out."]]},
 {item:'water',room:'slag',x0:535,x1:640,set:'cooled',say:[['rusty',"HSSS! The slag's set into solid rock. I can cross to Cinder Crown."]]},
 {item:'ember',room:'lamp',x0:520,x1:650,set:'beacon',grant:'token',cut:'beacon'},
 {item:'token',room:'stores',x0:575,x1:690,set:'locker',grant:'cellKey',say:[['rusty',"The stamp fits. Here's the key to the brig!"]]},
 {item:'cellKey',room:'brig',x0:530,x1:610,set:'crew',cut:'rescue'},
 // ---- Stage B: Gullwatch + beach chain ----
 {item:'fish',room:'dockside',x0:320,x1:460,set:'catGone',say:[['rusty',"Here kitty kitty... yes, that's a prime fish. Off ye go now!"],['granny',"Fed, is he? About time. Up the ladder with ye — mind the roof tiles!"]]},
 {item:'purse',room:'tmarket',x0:300,x1:520,grant:'crackers',say:[['cobbler',"Coin is coin, friend! One twist of Polly-crackers, fresh from the seed barrel. The parrot in the square can't resist 'em."]]},
 {item:'crackers',room:'tsquare',x0:430,x1:580,grant:'chapelKey',set:'pollyFed',say:[['polly',"CRACKERS! Pretty Polly! *squawk* Pieces of eight, pieces of eight!"],['rusty',"She's dropped something shiny — a little bronze key! Looks like it fits a chapel door."]]},
 {item:'chapelKey',room:'tsquare',x0:360,x1:460,set:'chapelOpen',sfx:1,say:[['rusty',"The little key turns sweetly. The chapel door swings open."]]},
 {item:'bellrope',room:'tchapel',x0:480,x1:720,set:'bell',sfx:1,say:[['rusty',"I knot the rope onto the bell and pull with all my weight. DONG! DONG! The curfew is lifted!"],['mayor',"The bell! Blessed be — the town is free of the curfew. The wall walk is open again."]]},
 {item:'spectacles',room:'tsquare',x0:120,x1:280,set:'specs',say:[['mayor',"My spectacles! At last I can read the charts. Listen well, lad: Ironclad's vault needs the Three Medallions — Sun, Moon and Fire. And mind ye, smugglers whisper of a wax key-mould hidden in Sal's cellar..."]]},
 {item:'waxmould',room:'tjail',x0:400,x1:620,set:'cell2',sfx:1,say:[['rusty',"I press the wax mould round the lockup key and file a copy... click! The cell is open."]]},
 {item:'lever',room:'tdock',x0:300,x1:520,set:'crane',sfx:1,fn:()=>items.push({id:'heatboots',room:'tdock',x:550,y:335}),say:[['rusty',"The lever seats with a clunk. The crane creaks round and lowers the big crate — a step up to the high ledges!"]]},
 {item:'machete',room:'jdeep',x0:500,x1:790,set:'vinesGone',sfx:1,say:[['rusty',"Hah! Take that, you green spaghetti. The way east is clear."]]},
 {item:'banana',room:'jdeep',x0:480,x1:660,grant:'idol',set:'moHelp',say:[['monkey',"Ook! Banana! You are a friend of Mo. Here — shiny statue thing. Mo found it, Mo trades it!"],['rusty',"A golden idol... this looks like it belongs somewhere grand."]]},
 {item:'idol',room:'templegate',x0:330,x1:500,set:'templeOpen',sfx:1,say:[['rusty',"The idol slots into the statue's empty hands. Stone grinds on stone — the temple door is open!"]]},
 {item:'mirrorshard',room:'tmirror',x0:330,x1:520,set:'mirror',sfx:1,say:[['rusty',"The shard wedges into the bronze bracket. Light bounces across the chamber — the sanctum door grinds open!"]]},
 {item:'bellows',room:'forge',x0:180,x1:430,set:'forgeLit',sfx:1,say:[['smith',"My bellows! Pump them at the hearth, lad — feel that roar! The forge lives again!"]]},
 {item:'ironore',room:'forge',x0:180,x1:430,cond:()=>flags.forgeLit,grant:'firemedallion',set:'forged',sfx:1,say:[['smith',"Into the crucible with it... Hammer and heat, lad, hammer and heat. Behold — the Fire Medallion, fresh from the flame!"]]},
 {item:'crank',room:'lhbase',x0:600,x1:780,set:'crankIn',sfx:1,say:[['rusty',"The crank handle seats onto the lift shaft. Now, these gears still sound bone dry..."]]},
 {item:'lampoil',room:'lhbase',x0:600,x1:780,set:'oiled',sfx:1,say:[['rusty',"A good glug of oil and the gears purr. The lift should run now!"]]},
 {item:'lenscloth',room:'lhmid',x0:280,x1:640,set:'lensClean',sfx:1,say:[['rusty',"Polish, polish... there! The great lens shines like a fresh doubloon."]]},
 {item:'telescope',room:'lamp',x0:240,x1:720,set:'spotted',say:[['rusty',"Out beyond the reef — that's Ironclad's flagship, anchored in the hidden cove. I can see the powder hatches. One day soon, Admiral..."]]}
];
function runRule(u){
  if(u.set)flags[u.set]=true;
  if(u.grant==='firemedallion'){flags.fireMed=true;}
  else if(u.grant)G.inv.push(u.grant);
  if(u.sfx)SFX.ok();
  for(const line of u.say||[])say(line[0],line[1]);
  if(u.cut)startCut(u.cut);
  if(u.fn)u.fn();
}

// ---------- state ----------
const G={mode:'title',room:'2,1',coins:0,taken:{},lives:5,inv:[],t:0,dialog:[],menu:null,shake:0,cut:null,parts:[],balls:[],ballT:0,visited:{},hasSave:false};
const P={x:400,y:420,vx:0,vy:0,ground:true,face:1,climb:false,anim:'idle',fr:0,ft:0,dead:0,inv:0,act:0,actCb:null,safe:null,flying:false,coyote:0,buffer:0,jumpKey:null};
const wickC={x:0,y:0};
function rooms(){return ROOMS[G.room];}
function roomNPCs(){return (NPCS[G.room]||[]).filter(n=>(!n.crew||!flags.crew)&&!(n.hide&&flags[n.hide]));}
function say(who,text){G.dialog.push({who,text});}
function defuse(){
  flags.defused=true;noise(0.35,0.19);snd(180,0.22,'triangle',70);G.shake=12;G.balls=[];
  for(let i=0;i<20;i++)G.parts.push({x:642,y:384,vx:(Math.random()-0.5)*6,vy:-Math.random()*4,l:28,c:i%2?'#cad991':'#8fad53'});
  say('rusty',"SPLOOSH! I hurl the whole bucket of grog straight down the Admiral's barrel!");
  say('admiral',"Blub! My powder! My precious powder! You've... hic... soaked my magazine, you rusty little...");
  say('rusty',"Not so explosive now, are ye, Admiral? Stand aside — that treasure belongs to the Cannonball Crew!");
}
function hint(){
  if(!flags.bridge)return "That gap in the pier'll swallow ye whole. There's a plank washed up right here on the sand — use it, lad.";
  if(!G.inv.includes('grog')&&!flags.grogGiven)return "Sal's tavern is past the pier. She brews grog fierce enough to flood a powder keg. Bring her something to pour it in.";
  if(!flags.gate)return "The old cave gate's west through the jungle. A parrot dropped a key up in the palm tops — climb the fronds!";
  if(!flags.wick)return "Something's been whimpering in that cave for days. Poor soul's lost his light.";
  if(!flags.ladder)return "The old fort sits up above the jungle. A good rope over that big branch would get ye up there.";
  if(!flags.loaded&&!flags.sailed)return "That fort cannon could reach the Admiral's flagship... if it had powder. Smugglers kept kegs in the cave.";
  if(!flags.air)return "Follow the coast east of Sal's. The Kestrel carried a diving helmet. A crowbar should open her salvage hatch.";
  if(!flags.trade)return "Look for a moon pearl in the drowned gallery. Sal's been after one for years.";
  if(!flags.cooled)return "Fill Sal's tin pail at Gullwatch Path. The cave's west tunnel leads to a river of slag that needs cooling.";
  if(!flags.beacon)return "There's always a hot ember at Cinder Crown. Take one to the beacon room to light the signal.";
  if(!flags.sailed)return "The beacon's lit. Climb into the fort cannon and I'll follow in the skiff. Bring the token and that grog!";
  return "Use my token in the Purser's Hold below decks. It opens the locker with the brig key.";
}
function talk(n){
  if(n.crew){say(n.id,"Ironclad locked the brig. The purser keeps the key!");return;}
  if(n.id==='bill'){
    if(G.room==='keeper'){
      say('bill',flags.beacon?"The signal's flying. I'll have the skiff alongside by the time you hit the deck.":"Light the lamp in the next room with a live ember. Once I see the beam, I'll sail the skiff out to meet you.");
      say('bill',hint());return;
    }
    if(!flags.metBill){flags.metBill=true;
      say('bill',"Rusty! Thank the tides. Admiral Ironclad stole the Cannonball Crew's treasure and sailed it out to his flagship!");
      say('bill',"Nobody can reach that ship. Nobody... except maybe a cannonball. Have a look around the island, lad.");}
    say('bill',hint());
  }else if(n.id==='sal'){
    if(flags.grogGiven&&!flags.trade)say('sal',"Beyond the clifftop is a wreck that leads to a drowned gallery. Bring me a moon pearl and I'll trade ye a tin pail. Keep that grog for the Admiral.");
    else if(flags.grogGiven)say('sal',"Sweet water from Gullwatch in the tin pail. Fiery grog for the Admiral. Don't get 'em mixed up!");
    else say('sal',"Me tap's drippin' grog all over the floor and I've nothing to catch it in. Fetch me a bucket and it's yours.");
  }else if(n.id==='wick'){
    flags.wickMet=true;
    if(!flags.wick)say('wick',"W-who's there? I'm Wick. My flame blew out and it's so dark... could you... light me?");
    else say('wick',"I'll stick right by you, Rusty. No more stumbling around in the dark!");
  }else if(n.id==='admiral'){
    if(!flags.defused)say('admiral',"A cannonball with an eyepatch? Ha! One more step and I'll blast you to gravel!");
    else say('admiral',"Hic... my powder... soggy...");
  }else if(n.id==='granny'){
    if(!flags.catGone)say('granny',"That blasted cat has been sat on the fish ladder all week. Bring him a shiny fish and he'll move, sure as tides. Try the rock pools past the cove.");
    else say('granny',"Up the roofs with ye, lad. The gulls drop all manner of sparkle up there.");
  }else if(n.id==='mayor'){
    if(!flags.specs)say('mayor',"I am blind as a bat without my spectacles — lost them somewhere in the confusion of the curfew. The town needs me to read the Admiral's charts!");
    else say('mayor',"The Three Medallions, lad — Sun in the jungle temple, Moon in the drowned reef, Fire in the volcano forge. That's how ye open Ironclad's vault, mark me.");
  }else if(n.id==='polly'){
    say('polly',flags.pollyFed?"*squawk* Pretty Polly! Pieces of eight!":"*squawk* CRACKERS? Got crackers? Polly wants a cracker!");
  }else if(n.id==='cobbler'){
    if(!G.inv.includes('crackers')&&!flags.pollyFed)say('cobbler',"Crackers for the parrot, shoes for the walker, leather for the asking. Nothing's free in curfew times — but a coin purse talks.");
    else say('cobbler',"Mind how ye go, cannonball.");
  }else if(n.id==='guard'){
    if(!flags.bell)say('guard',"Halt! Curfew's on by order of the Mayor. Nobody walks the wall till the chapel bell rings us free.");
    else say('guard',"The bell! Blessed sound. Wall walk's open, lad — mind the drop.");
  }else if(n.id==='monkey'){
    if(!flags.moHelp)say('monkey',"Ook ook! Mo is HUNGRY. Mo trades shiny things for yellow bendy fruit. The temple statue wants its treasure back, ook!");
    else say('monkey',"Banana friend! The temple eats explorers, ook. Mind the tiles — the wall-pictures tell the steps.");
  }else if(n.id==='smith'){
    if(!flags.forgeLit)say('smith',"The forge is cold as a fish's handshake. My bellows were taken by the fort folk up the coast. Without a draught I cannot light her.");
    else if(!flags.forged)say('smith',"She burns! Now bring me iron ore — the slag heap outside is full of it — and I'll forge what ye need.");
    else say('smith',"The Fire Medallion is yours, lad. One of three, if the old songs are true.");
  }else if(n.id==='keepern'){
    if(!flags.crankIn||!flags.oiled)say('keepern',"The lift's been dead since the storm took the crank handle. And even with a handle, those gears will need oil. I keep the beacon regardless — leg by leg.");
    else if(!flags.lensClean)say('keepern',"The lift runs! Up top the great lens is grimy as a gull's conscience. Gulls steal anything shiny — check the roofs if ye need a cloth.");
    else say('keepern',"A clean lens and a lit lamp. Use my spyglass up there — see what Ironclad is plotting on the horizon.");
  }else if(n.id==='cat'){
    say('cat',"Mrrrow? *the cat eyes you with deep suspicion*");
  }
}
function lightWick(){
  P.act=50;P.actCb=()=>{flags.wick=true;SFX.ok();NPCS['0,1']=[];wickC.x=P.x-40;wickC.y=P.y-60;
    say('wick',"I'm LIT! Oh, thank you! I'll come with you and light the way.");};SFX.fuse();
}
function fireCannon(){
  if(!flags.beacon){say('rusty',"The cannon's ready, but Bill can't follow until I light the lighthouse.");return;}
  P.x=560;P.y=380;startCut('launch');
}
function doorsAt(room){
  return DOORS.flatMap(([a,x,b,y,label,allowed,why])=>room===a?[{x,to:b,at:y,label,allowed,why}]:
    room===b?[{x:y,to:a,at:x,label:'Back: '+ROOMS[a].name,allowed,why}]:[]);
}
function useDoor(d){
  if(d.allowed&&!d.allowed()){say('rusty',d.why);return;}
  G.room=d.to;P.x=d.at;P.y=rooms().plats[0].y;P.vx=P.vy=0;P.safe={room:G.room,x:P.x,y:P.y};enterRoom();
}

// ---------- menu ----------
function openMenu(){
  if(!P.ground||P.climb)return;
  const o=[];const near=(x,d=70)=>Math.abs(P.x-x)<d;
  for(const n of roomNPCs()){if(near(n.x,90)&&Math.abs(P.y-n.y)<50){
    if(n.id==='wick'&&!flags.wick&&flags.wickMet)o.push({t:'Light Wick with your fuse',f:lightWick});
    o.push({t:'Talk to '+n.name,f:()=>talk(n)});}}
  if(G.room==='1,0'&&flags.loaded&&near(560,110))o.push({t:'Climb into the cannon',f:fireCannon});
  for(const d of doorsAt(G.room))if(near(d.x,56)&&Math.abs(P.y-rooms().plats[0].y)<36)o.push({t:d.label,f:()=>useDoor(d)});
  for(const it of items)if(it.room===G.room&&near(it.x,45)&&Math.abs(P.y-it.y)<60)o.push({t:'Pick up '+ITEMS[it.id].name,f:()=>{
    if(G.inv.length>=3&&it.id!=='sunmedallion'){say('rusty',"My arms are full! I can only carry three things. Drop something first.");return;}
    items.splice(items.indexOf(it),1);
    if(it.id==='sunmedallion'){flags.sunMed=true;SFX.ok();say('rusty',"The Sun Medallion! Warm as a summer noon. One of three — the Mayor was right. It hums against my shell.");}
    else{G.inv.push(it.id);SFX.pick();}}});
  for(const id of G.inv)o.push({t:'Use / drop '+ITEMS[id].name,f:()=>useItem(id)});
  if(!o.length){say('rusty',"Nothing here to do, and nothing in my pockets.");return;}
  G.menu={opts:o,sel:0};G.mode='menu';
}
function useItem(id){
  if(id==='heatboots'){G.inv.splice(G.inv.indexOf(id),1);flags.boots=true;SFX.ok();
    say('rusty',"On go the heat-proof boots. Heavy as a cannonball's mother-in-law, but my feet are fireproof now.");return;}
  const u=USES.find(u=>u.item===id&&u.room===G.room&&P.x>=u.x0&&P.x<=u.x1&&(!u.cond||u.cond()));
  G.inv.splice(G.inv.indexOf(id),1);
  if(u){if(id!=='bucket')SFX.ok();runRule(u);}
  else{items.push({id,room:G.room,x:P.x,y:P.y});SFX.drop();}
}
function menuBox(){const n=G.menu.opts.length;const h=50+n*30;return {x:180,y:(H-h)/2,w:440,h};}
function menuHit(mx,my){const b=menuBox();for(let i=0;i<G.menu.opts.length;i++){const y=b.y+46+i*30;if(mx>b.x&&mx<b.x+b.w&&my>y-20&&my<y+6)return i;}return -1;}

// ---------- player ----------
function setAnim(a){if(P.anim!==a){P.anim=a;P.fr=0;P.ft=0;}}
function die(){if(P.dead||P.inv>0||G.mode!=='play')return;P.dead=1;P.vx=0;P.vy=0;P.climb=false;SFX.boom();G.shake=20;}
function respawn(){
  G.lives--;P.dead=0;
  if(G.lives<=0){G.mode='over';return;}
  const s=P.safe||{room:'2,1',x:400,y:420};G.room=s.room;P.x=Math.max(60,Math.min(W-60,s.x));P.y=s.y;P.vx=P.vy=0;P.ground=true;P.inv=120;
  if(G.room==='vents'){P.x=s.x<400?90:700;P.y=420;}
  if(G.room==='ashfield'){P.x=s.x<400?70:720;P.y=420;}
  P.coyote=P.buffer=0;P.jumpKey=null;P.somer=P.flying=false;setAnim('idle');enterRoom();
}
const SAVEKEY='rusty-save-v1';
function saveGame(){
  if(G.mode==='title'||G.mode==='intro')return;
  try{localStorage.setItem(SAVEKEY,JSON.stringify({flags,items,inv:G.inv,coins:G.coins,taken:G.taken,lives:G.lives,room:G.room,x:P.x,y:P.y,visited:G.visited,npcs:Object.fromEntries(Object.entries(NPCS).map(([k,v])=>[k,v.filter(n=>!n.crew||!flags.crew).length])),wick:flags.wick}));G.hasSave=true;}catch(e){}
}
function loadSave(){
  try{const d=JSON.parse(localStorage.getItem(SAVEKEY));if(!d)return false;
  Object.assign(flags,d.flags);items.length=0;for(const it of d.items)items.push(it);
  G.inv=d.inv;G.coins=d.coins;G.taken=d.taken;G.lives=d.lives;G.visited=d.visited||{};
  G.room=d.room;P.x=Math.max(60,Math.min(W-60,d.x));P.y=d.y;P.vx=P.vy=0;P.ground=true;P.safe={room:d.room,x:P.x,y:d.y};
  if(flags.wick){NPCS['0,1']=[];wickC.x=P.x-40;wickC.y=P.y-60;}
  return true;}catch(e){return false;}
}
function enterRoom(){
  G.balls=[];G.ballT=60;
  if(flags.wick){wickC.x=P.x-P.face*36;wickC.y=P.y-56;}
  G.visited[G.room]=1;saveGame();
  if(G.room==='6,1'&&!flags.metAdmiral){flags.metAdmiral=true;
    say('admiral',"So, the little cannonball comes calling! Welcome aboard, Rusty — your last voyage!");
    say('admiral',"My powder magazine is bursting. Dodge THIS!");}
  if(G.room==='0,1'&&!flags.wick&&!G.cave){G.cave=1;say('rusty',"It's pitch black in here! I can barely see past the end of my fuse.");}
}
const HW=10,PH=48,GRACE=6;
const approach=(a,b,n)=>a<b?Math.min(a+n,b):Math.max(a-n,b);
function overlap(ax,ay,aw,ah,bx,by,bw,bh){return ax<bx+bw&&ax+aw>bx&&ay<by+bh&&ay+ah>by;}
function playerHit(x,y,w,h){return overlap(P.x-9,P.y-42,18,39,x,y,w,h);}
function updatePlayer(){
  if(P.inv>0)P.inv--;
  if(P.dead){P.dead++;if(P.dead>130)respawn();return;}
  if(P.act>0){P.act--;setAnim('act');P.fr=0;if(P.act===0&&P.actCb){const c=P.actCb;P.actCb=null;c();}return;}
  const key=G.room,lad=ladderRect(key);
  const onLad=lad&&P.x>lad.x-6&&P.x<lad.x+lad.w+6&&P.y>lad.y-2&&P.y<=lad.y+lad.h+2;
  if(P.climb){
    if(!onLad){P.climb=false;}
    else{
      P.vx=0;P.vy=0;
      if(K.U)P.y-=2.4;if(K.D)P.y+=2.4;
      setAnim('walk');if(!(K.U||K.D))P.ft--;
      P.x+= (lad.x+lad.w/2-P.x)*0.3;
      if(key==='1,0'&&P.y<=380&&K.U){P.y=380;P.climb=false;P.ground=true;}
      if(key==='1,1'&&P.y>=420&&K.D){P.y=420;P.climb=false;P.ground=true;}
      if(pressed.J&&(K.L||K.R)){P.climb=false;P.vy=-6;P.vx=K.L?-3:3;P.ground=false;P.somer=true;}
      edges();return;
    }
  }
  if(onLad&&P.ground&&((K.U&&key==='1,1')||(K.D&&key==='1,0'))){P.climb=true;P.ground=false;P.coyote=P.buffer=0;return;}
  const dir=Number(!!K.R)-Number(!!K.L);
  if(pressed.J||pressed.U){P.buffer=GRACE+1;P.jumpKey=pressed.J?'J':'U';}
  if(P.ground){
    P.coyote=GRACE+1;
    P.vx=approach(P.vx,dir*3.6,dir?0.62:0.82);
    if(dir)P.face=dir;
  }else if(dir&&!P.flying){
    P.vx=approach(P.vx,dir*(P.somer?4.15:3.25),P.somer?0.22:0.36);
    P.face=dir;
  }
  if(P.buffer&&P.coyote){
    P.jumpOrigin=P.y;P.vy=-9.75;P.ground=false;P.somer=!!dir;P.coyote=P.buffer=0;P.jumpRising=true;
    if(dir)P.vx=dir*4.15;
    SFX.jump();setAnim('jump');
  }
  if(P.jumpRising&&P.vy<0&&!K[P.jumpKey]){P.vy=Math.max(P.vy,-4.5);P.jumpRising=false;}
  P.coyote=Math.max(0,P.coyote-1);P.buffer=Math.max(0,P.buffer-1);
  P.vy=Math.min(P.vy+0.45,9);
  let nx=P.x+P.vx;
  for(const w of roomWalls(key)){if(P.vx&&overlap(nx-HW,P.y-PH,HW*2,PH,w[0],w[1],w[2],w[3])){nx=P.vx>0?w[0]-HW:w[0]+w[2]+HW;P.vx=0;}}
  P.x=nx;
  const ny=P.y+P.vy;let landed=false;
  if(P.vy>=0)for(const p of roomPlats(key)){
    if(P.x+HW>p.x&&P.x-HW<p.x+p.w&&P.y<=p.y+0.01&&ny>=p.y){P.y=p.y;landed=true;}
  }
  if(landed){if(!P.ground&&P.vy>3)snd(90,0.05,'triangle');P.vy=0;P.ground=true;P.flying=P.jumpRising=false;}
  else{P.y=ny;P.ground=false;}
  if(P.ground)setAnim(Math.abs(P.vx)>0.1?'walk':'idle');
  else setAnim('jump');
  edges();
  if(P.ground&&!P.dead)P.safe={room:G.room,x:P.x,y:P.y};
}
function edges(){
  const inGate=G.room==='1,1'&&flags.gate&&P.vx<0&&P.x<55;
  if(P.x<0||P.x>W||inGate){
    const left=P.x<0||inGate,link=LINKS.find(l=>l[left?1:0]===G.room);
    if(link&&(!link[2]||link[2]())){
      const from=G.room;G.room=link[left?0:1];
      P.x=inGate?W-8:from==='0,1'&&G.room==='1,1'?62:P.x+(left?W:-W);
      const next=roomPlats(G.room).find(p=>left?p.x+p.w===W:p.x===0);
      if(next&&P.y>=next.y&&(P.ground||P.y-next.y<24)){P.y=next.y;P.ground=true;P.vy=0;}
      enterRoom();
    }else{P.x=left?0:W;P.vx=0;}
  }
  if(P.climb){
    if(G.room==='1,1'&&P.y<0){G.room='1,0';P.y+=H;enterRoom();}
    else if(G.room==='1,0'&&P.y>H){G.room='1,1';P.y-=H;enterRoom();}
    return;
  }
  if(G.room==='2,1'&&P.jumpOrigin<=46&&P.y<26&&P.vy<0&&P.x>=625&&P.x<=765){G.room='2,0';P.x=Math.max(645,Math.min(755,P.x));P.y=450;P.vy=0;enterRoom();}
  else if(P.y<26&&P.vy<0){P.y=26;P.vy=0;}
  if(P.y>H+10&&P.vy>=0){
    if(G.room==='2,0'){G.room='2,1';P.y=P.x>=640?28:85;P.vy=1;enterRoom();}
    else die();
  }
}
function animStep(){
  const a=ANIM[P.anim];P.ft++;
  const sp=P.anim==='idle'?14:P.anim==='walk'?7:P.anim==='jump'?6:8;
  if(P.anim==='jump'){
    if(!P.somer){P.fr=P.vy<0?0:5;}
    else P.fr=1+Math.floor(P.ft/sp)%4;
  }else if(P.ft>=sp){P.ft=0;P.fr=(P.fr+1)%a[1];}
}

// ---------- enemies ----------
function enemyList(r){
  if(!r)return[];
  if(!r._en){r._en=[...(r.rats||[]).map(rat=>({type:'rat',...rat})),...(r.enemies||[]).map(e=>({...e}))];}
  return r._en;
}
function updateEnemies(){
  const r=rooms();
  for(const e of enemyList(r)){
    if(e.type==='rat'||e.type==='crab'){
      e.x+=e.v;if(e.x<e.min||e.x>e.max){e.v=-e.v;e.x+=e.v;}
      const w=e.type==='crab'?16:11,h=e.type==='crab'?20:37,yb=e.type==='crab'?404:380;
      if(!P.dead&&playerHit(e.x-w,yb,w*2,h))die();
    }else if(e.type==='bat'){
      e.x+=e.v;if(e.x<e.min||e.x>e.max){e.v=-e.v;e.x+=e.v;}
      e.y=e.base+Math.sin(e.x*0.045)*26;
      if(!P.dead&&playerHit(e.x-13,e.y-10,26,20))die();
    }else if(e.type==='seagull'){
      if(e.dive===undefined){e.dive=0;e.y=e.base;}
      if(e.dive===0){
        e.x+=e.v;if(e.x<e.min||e.x>e.max){e.v=-e.v;e.x+=e.v;}
        e.y=e.base+Math.sin(e.x*0.03)*14;
        if(!P.dead&&Math.abs(P.x-e.x)<70&&P.y>e.y)e.dive=1;
      }else if(e.dive===1){
        if(e.dx===undefined){const dx=P.x-e.x,dy=(P.y-20)-e.y,d=Math.max(1,Math.hypot(dx,dy));e.dx=dx/d*3.4;e.dy=dy/d*3.4;}
        e.x+=e.dx;e.y+=e.dy;
        if(Math.abs(P.x-e.x)<26&&Math.abs(P.y-20-e.y)<30){e.dive=2;e.dx=undefined;}
        if(e.y>P.y){e.dive=2;e.dx=undefined;}
      }else{
        e.y-=3.2;e.x+=e.v*0.4;
        if(e.y<=e.base){e.dive=0;e.y=e.base;}
      }
      if(!P.dead&&playerHit(e.x-14,e.y-10,28,20))die();
    }else if(e.type==='snake'){
      if(e.st===undefined){e.st='coil';e.y=e.base;e.tm=0;}
      if(e.st==='coil'){
        e.y=e.base;
        if(!P.dead&&Math.abs(P.x-e.x)<46&&P.y>e.y+60)e.st='drop';
      }else if(e.st==='drop'){
        e.y+=5;if(e.y>=400){e.y=400;e.st='hunt';e.tm=90;}
      }else if(e.st==='hunt'){
        e.x+=P.x>e.x?0.8:-0.8;e.x=Math.max(e.min-70,Math.min(e.max+70,e.x));
        if(--e.tm<=0)e.st='up';
      }else{
        e.y-=3;if(e.y<=e.base){e.y=e.base;e.st='coil';}
      }
      if(!P.dead&&playerHit(e.x-12,e.y-30,24,30))die();
    }else if(e.type==='lavablob'){
      if(e.hop===undefined){e.hop=0;e.y=420;}
      e.x+=e.v;if(e.x<e.min||e.x>e.max){e.v=-e.v;e.x+=e.v;}
      e.hop=(e.hop+0.014)%1;
      e.y=420-Math.sin(e.hop*Math.PI)*46;
      if(!P.dead&&playerHit(e.x-14,e.y-26,28,26))die();
    }
  }
  for(const h of roomHazards(G.room))if(playerHit(h[0]+4,h[1]+4,h[2]-8,h[3]-4))die();
  if(G.room==='6,1'&&!flags.defused&&G.mode==='play'){
    if(--G.ballT<=0){G.ballT=150+Math.random()*60;G.balls.push({x:630,y:410,vx:-3.4});snd(80,0.25,'sawtooth',50,0.12);G.shake=6;
      for(let i=0;i<8;i++)G.parts.push({x:640,y:380,vx:-Math.random()*2,vy:-Math.random()*1.5,l:40,c:'#999'});}
    for(const b of G.balls){b.x+=b.vx;if(playerHit(b.x-8,b.y-8,16,16))die();}
    G.balls=G.balls.filter(b=>b.x>-20);
  }
  if(G.room==='6,1'&&flags.defused&&!P.dead&&Math.abs(P.x-470)<40&&P.ground){G.mode='ending';G.scene=0;SFX.ok();}
  // temple floor-tile puzzle: step sun, moon, stars in the mural's order
  if(G.room==='thall'&&P.ground&&!P.dead){
    const tiles=[[250,320,'sun'],[380,440,'moon'],[510,570,'stars']];
    for(const [x0,x1,id] of tiles){
      if(P.x>=x0&&P.x<=x1&&G.lastTile!==id){
        G.lastTile=id;
        if(!G.tileSeq)G.tileSeq=[];
        if(!flags.tilesOK&&G.tileSeq[G.tileSeq.length-1]!==id){
          G.tileSeq.push(id);SFX.pick();
          if(G.tileSeq.length>=3){
            if(G.tileSeq.join()===['sun','moon','stars'].join()){
              flags.tilesOK=true;G.tileSeq=[];SFX.ok();
              say('rusty',"Sun... moon... stars! Deep in the temple, stone grinds — the inner door is open!");
            }else{
              G.tileSeq=[];G.shake=8;snd(90,0.3,'sawtooth',60,0.1);
              say('rusty',"The tiles sink and reset with a grinding clunk. Wrong order — the mural must hold the answer.");
            }
          }
        }
      }
    }
    if((P.x<250||P.x>570||(P.x>320&&P.x<380)||(P.x>440&&P.x<510)))G.lastTile=null;
  }
  // hot ash floor: lethal after a moment unless the boots are worn
  if(G.room==='ashfield'&&P.ground&&!P.dead&&P.y>=415){
    if(flags.boots){G.ashT=0;}
    else{
      G.ashT=(G.ashT||0)+1;
      if(G.ashT===20)say('rusty',"OW! The ash is burning through my boots — I mean, through my FEET!");
      if(G.ashT>55)die();
    }
  }else G.ashT=0;
  // steam vents: timed eruptions
  if(G.room==='vents'&&!P.dead){
    for(const vx of [190,420,650]){
      if((G.t+vx)%180<68&&playerHit(vx-17,290,34,130))die();
    }
  }
  const cs=r.coins||[];
  cs.forEach((c,i)=>{const id=G.room+':'+i;if(!G.taken[id]&&Math.abs(P.x-c[0])<22&&Math.abs(P.y-25-c[1])<34){G.taken[id]=1;G.coins++;SFX.coin();if(G.coins%10===0){G.lives++;snd(880,0.18,'triangle',60);snd(1320,0.25,'triangle',50);}
    for(let k=0;k<6;k++)G.parts.push({x:c[0],y:c[1],vx:(Math.random()-.5)*3,vy:-Math.random()*3,l:25,c:'#ffd84a'});}});
  for(const p of G.parts){p.x+=p.vx;p.y+=p.vy;p.vy+=0.08;p.l--;}
  G.parts=G.parts.filter(p=>p.l>0);
}

// ---------- drawing ----------
function grad(y0,y1,stops){const g=cx.createLinearGradient(0,y0,0,y1);stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;}
function seaBand(y,t){cx.fillStyle=grad(y,H,['#2f7fae','#164a70']);cx.fillRect(0,y,W,H-y);
  cx.strokeStyle='rgba(255,255,255,0.35)';cx.lineWidth=2;for(let i=0;i<6;i++){cx.beginPath();for(let x=0;x<=W;x+=20){const yy=y+12+i*14+Math.sin(x*0.03+t*0.04+i)*3;x?cx.lineTo(x,yy):cx.moveTo(x,yy);}cx.stroke();}}
function cloud(x,y,s){cx.fillStyle='rgba(255,255,255,0.85)';cx.beginPath();cx.arc(x,y,18*s,0,7);cx.arc(x+20*s,y-8*s,22*s,0,7);cx.arc(x+44*s,y,17*s,0,7);cx.fill();}
function palm(x,base,h){cx.strokeStyle='#6b4a2a';cx.lineWidth=12;cx.beginPath();cx.moveTo(x,base);cx.quadraticCurveTo(x-20,base-h/2,x,base-h);cx.stroke();
  cx.strokeStyle='#3b2a18';cx.lineWidth=2;for(let y=base-10;y>base-h;y-=14){cx.beginPath();cx.moveTo(x-7,y);cx.lineTo(x+6,y-4);cx.stroke();}}
function paintedBG(key){
  const im=IMG['bg_'+ROOMS[key].bg];
  return im?.complete&&im.naturalWidth?im:null;
}
function drawBG(t,key=G.room){
  const r=ROOMS[key],b=r.bg,im=paintedBG(key);
  if(im){
    const lift=b==='lighthouse'?22:b==='fort'?14:0;
    cx.drawImage(im,0,-lift,W,H);
    if(lift)cx.drawImage(im,0,H-lift,W,lift,0,H-lift,W,lift);
    return;
  }
  if(b==='beach'||b==='pier'||b==='sky'){
    cx.fillStyle=grad(0,H,b==='sky'?['#5fb0e8','#a9dcf5']:['#6cc0ee','#cdeefc']);cx.fillRect(0,0,W,H);
    cloud((t*0.15)%900-100,70,1);cloud((t*0.1+400)%900-100,130,0.7);
    if(b==='sky'){cx.fillStyle='#fff6c0';cx.beginPath();cx.arc(130,80,30,0,7);cx.fill();cloud((t*0.08+200)%900-100,300,1.2);}
    if(b==='beach'){seaBand(300,t);cx.fillStyle='#4f6f3a';cx.beginPath();cx.moveTo(0,300);cx.lineTo(0,240);cx.quadraticCurveTo(60,220,120,250);cx.lineTo(160,300);cx.fill();
      for(const p of r.palms)palm(p[0],p[1],400);}
    if(b==='pier'){seaBand(260,t);cx.fillStyle='#5b3b20';for(let x=20;x<800;x+=80){if(x>340&&x<540)continue;cx.fillRect(x,400,12,80);}
      cx.fillStyle='#333a44';cx.beginPath();cx.moveTo(620,260);cx.lineTo(700,200);cx.lineTo(780,260);cx.fill();}
  }else if(b==='jungle'){
    cx.fillStyle=grad(0,H,['#1e4a2c','#3d7a3e']);cx.fillRect(0,0,W,H);
    for(let i=0;i<14;i++){cx.fillStyle=i%2?'#2a5e33':'#24502c';cx.beginPath();cx.arc((i*67)%800,60+(i*37)%120,70,0,7);cx.fill();}
    for(let x=40;x<800;x+=140){cx.fillStyle='#3a2a1a';cx.fillRect(x,120,18,300);}
    cx.fillStyle='#2b2f2a';cx.fillRect(0,0,800,40);cx.fillStyle='#5a3a20';cx.fillRect(180,30,260,16);
  }else if(b==='fort'){
    cx.fillStyle=grad(0,H,['#0d1838','#3a3f6a']);cx.fillRect(0,0,W,H);
    cx.fillStyle='#fff';for(let i=0;i<50;i++){cx.globalAlpha=0.4+0.6*Math.abs(Math.sin(i*7+t*0.02));cx.fillRect((i*131)%800,(i*57)%250,2,2);}cx.globalAlpha=1;
    cx.fillStyle='#f4ecc0';cx.beginPath();cx.arc(650,80,28,0,7);cx.fill();
    cx.fillStyle='#6d6a66';cx.fillRect(0,300,800,80);for(let x=0;x<800;x+=60)cx.fillRect(x,270,36,30);
    cx.strokeStyle='#4a4744';cx.lineWidth=2;for(let y=300;y<380;y+=20)for(let x=(y/20%2)*30;x<800;x+=60)cx.strokeRect(x,y,60,20);
  }else if(b==='cave'){
    cx.fillStyle='#1d1814';cx.fillRect(0,0,W,H);
    for(let i=0;i<30;i++){cx.fillStyle=i%2?'#2a221c':'#251e18';cx.beginPath();cx.arc((i*97)%800,(i*53)%420,40+(i%4)*15,0,7);cx.fill();}
    cx.fillStyle='#120e0b';for(let x=0;x<800;x+=50){cx.beginPath();cx.moveTo(x,0);cx.lineTo(x+25,30+(x%7)*6);cx.lineTo(x+50,0);cx.fill();}
  }else if(b==='tavern'){
    cx.fillStyle='#5a3a22';cx.fillRect(0,0,W,H);
    for(let x=0;x<800;x+=40){cx.fillStyle=x%80?'#61402a':'#553620';cx.fillRect(x,0,40,420);}
    cx.fillStyle='#3a2414';cx.fillRect(0,0,W,24);for(let x=60;x<800;x+=200)cx.fillRect(x,0,16,420);
    cx.fillStyle='#ffd27a';cx.globalAlpha=0.12;cx.beginPath();cx.arc(400,90,200,0,7);cx.fill();cx.globalAlpha=1;
    for(const [x,y] of [[120,300],[690,230],[350,180]]){cx.fillStyle='#2d6a3a';cx.fillRect(x-18,y-24,10,24);cx.fillStyle='#7a3a2a';cx.fillRect(x+4,y-20,10,20);}
    cx.fillStyle='#4a2c16';cx.fillRect(250,360,160,60);cx.fillStyle='#6b4524';cx.fillRect(240,350,180,12);
  }else if(b==='deck'||b==='cabin'){
    if(b==='deck'){cx.fillStyle=grad(0,H,['#2a3550','#7a6a7a']);cx.fillRect(0,0,W,H);
      cx.fillStyle='#4a3420';cx.fillRect(320,0,18,420);cx.fillRect(640,0,14,420);cx.fillStyle='#e8dcc0';cx.globalAlpha=0.9;cx.fillRect(230,40,200,140);cx.fillRect(560,70,170,110);cx.globalAlpha=1;
      cx.fillStyle='#1a1a1a';cx.font='bold 40px serif';cx.fillText('☠',305,130);
      cx.fillStyle='#5b3b20';cx.fillRect(0,380,800,40);cx.fillStyle='#3a2414';for(let x=0;x<800;x+=50)cx.fillRect(x,380,8,40);}
    else{cx.fillStyle='#4a2e1c';cx.fillRect(0,0,W,H);for(let x=0;x<800;x+=50){cx.fillStyle=x%100?'#50321e':'#45291a';cx.fillRect(x,0,50,420);}
      cx.fillStyle='#8ab0d0';cx.fillRect(340,80,120,80);cx.strokeStyle='#2a1a10';cx.lineWidth=6;cx.strokeRect(340,80,120,80);cx.beginPath();cx.moveTo(400,80);cx.lineTo(400,160);cx.moveTo(340,120);cx.lineTo(460,120);cx.stroke();}
  }else{
    const tones={cliff:['#8d6e83','#273c54'],lighthouse:['#332e3b','#807157'],wreck:['#463b3a','#826850'],
      grotto:['#0d5572','#153746'],volcano:['#4c2228','#a44924'],hold:['#291e21','#533928']};
    cx.fillStyle=grad(0,H,tones[b]);cx.fillRect(0,0,W,H);
  }
}
function drawPlats(){
  const painted=paintedBG(G.room);
  if(rooms().bg==='pier'&&painted){
    cx.fillStyle='#463227';
    for(let x=24;x<W;x+=66)if(x<340||x>540)cx.fillRect(x,400,12,80);
  }
  const PLATSP={sand:'sp_sand',grass:'sp_grass',rock:'sp_rock',stone:'sp_stone',frond:'sp_frond',deck:'sp_deck',wood:'sp_wood',shelf:'sp_shelf',plank:'sp_wood'};
  for(const p of roomPlats(G.room)){
    if(PLATSP[p.t]&&IMG[PLATSP[p.t]]&&IMG[PLATSP[p.t]].width&&!(G.room==='slag'&&p.x===258)){
      const sp=IMG[PLATSP[p.t]];
      const floorish=p.y>=395&&p.w>=700;
      const sc=p.w+10;
      const dh=floorish?H-p.y+8:Math.min(sc*sp.height/sp.width,34);
      const srch=Math.min(sp.height,sp.width*dh/sc);
      if(!floorish){cx.fillStyle='rgba(10,16,10,0.22)';cx.beginPath();cx.ellipse(p.x+p.w/2,p.y+dh-3,p.w/2,4,0,0,7);cx.fill();}
      cx.drawImage(sp,0,0,sp.width,srch,p.x-5,p.y-5,sc,dh);
      continue;
    }
    const t=p.t,h=t==='sand'||t==='grass'||t==='rock'&&p.y>=400||t==='deck'||t==='stone'&&p.w>=800?H-p.y:t==='frond'?10:14;
    if(t==='sand'){cx.fillStyle='#e8cf8f';cx.fillRect(p.x,p.y,p.w,h);cx.fillStyle='#d4b670';for(let x=p.x;x<p.x+p.w;x+=23)cx.fillRect(x,p.y+10+(x%3)*8,6,3);}
    else if(t==='grass'){cx.fillStyle='#5a3e22';cx.fillRect(p.x,p.y,p.w,h);cx.fillStyle='#4f9a3a';cx.fillRect(p.x,p.y,p.w,10);}
    else if(t==='rock'){
      if(G.room==='slag'&&p.x===258){drawCooledSlag(p);continue;}
      cx.fillStyle='#5a5048';cx.fillRect(p.x,p.y,p.w,h);cx.fillStyle='#7a6e62';cx.fillRect(p.x,p.y,p.w,5);
    }
    else if(t==='stone'){cx.fillStyle='#8a8680';cx.fillRect(p.x,p.y,p.w,h);cx.strokeStyle='#5a5650';cx.lineWidth=2;for(let x=p.x;x<p.x+p.w;x+=40)cx.strokeRect(x,p.y,40,Math.min(h,20));}
    else if(t==='frond'){
      cx.fillStyle='#29452b';cx.beginPath();cx.ellipse(p.x+p.w/2,p.y+4,p.w/2+4,8,0,0,7);cx.fill();
      cx.fillStyle='#4c863f';cx.beginPath();cx.ellipse(p.x+p.w/2,p.y+2,p.w/2,5,0,0,7);cx.fill();
      cx.strokeStyle='#85965a';cx.lineWidth=1;cx.beginPath();cx.moveTo(p.x+7,p.y+1);cx.lineTo(p.x+p.w-7,p.y+1);cx.stroke();
    }
    else if(t==='deck'){cx.fillStyle='#8a5e34';cx.fillRect(p.x,p.y,p.w,h);cx.strokeStyle='#5b3b20';for(let x=p.x;x<p.x+p.w;x+=60){cx.beginPath();cx.moveTo(x,p.y);cx.lineTo(x,H);cx.stroke();}}
    else{cx.fillStyle=t==='plank'?'#b8844c':t==='shelf'?'#7a4e2a':'#9a6a3c';cx.fillRect(p.x,p.y,p.w,12);cx.fillStyle='rgba(0,0,0,0.3)';cx.fillRect(p.x,p.y+10,p.w,3);
      cx.strokeStyle='#4a2c14';cx.lineWidth=1;for(let x=p.x+30;x<p.x+p.w;x+=30){cx.beginPath();cx.moveTo(x,p.y);cx.lineTo(x,p.y+12);cx.stroke();}}
    if(t==='plank'){
      cx.fillStyle='#49332a';cx.fillRect(p.x+6,p.y+10,12,12);cx.fillRect(p.x+p.w-18,p.y+10,12,12);
      cx.fillStyle='#d6b37d';for(const x of [p.x+9,p.x+p.w-16])for(let i=0;i<3;i++)cx.fillRect(x+i*3,p.y-1,2,15);
    }
    if(t!=='frond'){
      cx.fillStyle='rgba(251,224,161,0.45)';cx.fillRect(p.x,p.y,p.w,2);
    }
  }
  for(const h of roomHazards(G.room)){
    if(h[4]==='spikes'){cx.fillStyle='#0c0a08';cx.fillRect(h[0],h[1]-20,h[2],60);cx.fillStyle='#9a9a9a';for(let x=h[0];x<h[0]+h[2];x+=14){cx.beginPath();cx.moveTo(x,H);cx.lineTo(x+7,h[1]);cx.lineTo(x+14,H);cx.fill();}}
    if(h[4]==='water'){cx.fillStyle='rgba(30,90,140,0.85)';cx.fillRect(h[0],h[1],h[2],H-h[1]);cx.fillStyle='rgba(255,255,255,0.4)';for(let x=0;x<800;x+=30)cx.fillRect(x+(G.t%30),h[1]+2,14,2);}
    if(h[4]==='lava'){
      cx.fillStyle=grad(420,H,['#ffcf56','#cb4b23','#7f251e']);cx.fillRect(h[0],420,h[2],60);
      for(let i=0;i<23;i++){
        const x=h[0]+(i*53+G.t*0.35)%(h[2]-14),y=424+(i*13)%50;
        cx.fillStyle=i%3?'rgba(255,178,66,0.48)':'#ffef81';
        cx.fillRect(x,y+Math.sin(G.t*0.08+i)*3,4+i%11,2);
      }
    }
  }
  const l=ladderRect(G.room);
  if(l){cx.strokeStyle='#c2a060';cx.lineWidth=4;cx.beginPath();cx.moveTo(l.x+4,l.y);cx.lineTo(l.x+4,l.y+l.h);cx.moveTo(l.x+l.w-4,l.y);cx.lineTo(l.x+l.w-4,l.y+l.h);cx.stroke();
    cx.lineWidth=3;for(let y=l.y+10;y<l.y+l.h;y+=18){cx.beginPath();cx.moveTo(l.x+4,y);cx.lineTo(l.x+l.w-4,y);cx.stroke();}}
}
function drawCooledSlag(p){
  cx.fillStyle=grad(p.y,H,['#786778','#352f3b','#1b1924']);cx.fillRect(p.x,p.y,p.w,H-p.y);
  const im=paintedBG('slag');
  if(im){cx.globalAlpha=0.8;cx.drawImage(im,2,429,255,51,p.x,p.y+7,p.w,H-p.y-7);cx.globalAlpha=1;}
  cx.fillStyle='#aea0a5';cx.fillRect(p.x,p.y,p.w,3);
  cx.strokeStyle='#231d29';cx.lineWidth=2;
  for(let i=1;i<12;i++){
    const x=p.x+i*23,y=p.y+17+(i*13)%24;
    cx.beginPath();cx.moveTo(x,p.y+3);cx.lineTo(x-9,y-8);cx.lineTo(x+4,y);
    cx.lineTo(x-6,H);cx.moveTo(x+4,y);cx.lineTo(x+19,y+5);cx.stroke();
  }
}
function sign(text,x,y,color='#ffe4a6'){
  if(G.mode==='cut')return;
  cx.font='bold 12px monospace';cx.textAlign='center';
  const w=cx.measureText(text).width+18;x=Math.max(w/2+4,Math.min(W-w/2-4,x));
  cx.fillStyle='rgba(21,15,16,0.84)';cx.fillRect(x-w/2,y-14,w,21);
  cx.fillStyle=color;cx.fillText(text,x,y);cx.textAlign='left';
}
function shape(points,color){
  cx.beginPath();cx.moveTo(...points[0]);for(const p of points.slice(1))cx.lineTo(...p);cx.closePath();
  if(color){cx.fillStyle=color;cx.fill();}
}
function drawCaveGate(){
  const im=paintedBG('1,1');
  if(im&&!flags.gate){sign('LOCKED CAVE GATE',90,166);return;}
  const arch=[[20,247],[20,217],[30,199],[43,185],[63,183],[81,193],[96,213],[104,238],[104,375],[92,399],[81,417],[47,417],[35,397],[25,361],[20,314]];
  shape(arch,grad(188,420,['#111716','#181d13','#2b2721']));
  cx.save();cx.clip();
  if(im){
    cx.globalAlpha=0.42;cx.imageSmoothingEnabled=false;cx.drawImage(im,126,345,50,70,20,185,86,235);cx.globalAlpha=1;
  }
  if(flags.gate){
    shape([[30,212],[55,196],[75,207],[85,237],[83,374],[76,409],[44,410],[31,362]],'#141915');
    shape([[41,405],[77,400],[85,419],[38,419]],'#3b4130');
    if(im)cx.drawImage(im,38,220,55,180,87,216,14,178);
    else shape([[87,215],[103,230],[103,377],[87,396]],'#695137');
  }else{
    for(let x=20;x<105;x+=13){cx.fillStyle=x%2?'#5a432e':'#473523';cx.fillRect(x,185,10,235);}
    cx.fillStyle='#292b23';cx.fillRect(21,267,83,8);cx.fillRect(21,346,83,8);
  }
  cx.restore();
  sign(flags.gate?'‹ INTO THE CAVE':'LOCKED CAVE GATE',90,166);
}
function drawBrigGate(){
  const im=paintedBG('brig');
  if(flags.crew){
    cx.save();
    shape([[630,159],[766,92],[766,400],[630,412]]);cx.clip();
    cx.fillStyle=grad(100,420,['#17171a','#27242a','#353039']);cx.fillRect(628,92,140,330);
    if(im){
      cx.imageSmoothingEnabled=false;
      cx.globalAlpha=0.68;cx.drawImage(im,350,108,87,172,629,94,140,290);
      cx.globalAlpha=0.6;cx.drawImage(im,626,413,140,40,628,374,140,40);
    }
    cx.restore();
    shape([[765,93],[789,112],[790,397],[765,401]],'#262b33');
    for(const x of [767,775,782,788]){cx.fillStyle='#687181';cx.fillRect(x,113,2,287);}
    sign('CELL OPEN',699,292);
  }else{
    if(!im)for(let x=628;x<W;x+=14){cx.fillStyle='#5b6170';cx.fillRect(x,100,5,320);}
    sign('LOCKED BRIG',577,348);
  }
}
function drawChest(x,y,open){
  if(open){
    shape([[x-31,y-29],[x-25,y-61],[x+28,y-61],[x+34,y-31]],'#211810');
    shape([[x-26,y-31],[x-21,y-56],[x+24,y-56],[x+29,y-31]],'#654022');
    cx.fillStyle='#24191a';cx.fillRect(x-29,y-34,58,8);cx.fillStyle='#ffdb64';
    for(let i=0;i<6;i++){cx.beginPath();cx.arc(x-21+i*9,y-36-Math.abs(Math.sin(G.t*0.05+i))*4,4,0,7);cx.fill();}
  }
  cx.fillStyle='#211810';cx.fillRect(x-32,y-(open?29:39),64,open?29:39);
  cx.fillStyle=grad(y-39,y,['#b07a44','#654026','#3c251b']);cx.fillRect(x-29,y-(open?27:36),58,open?24:33);
  cx.fillStyle='#a9793d';
  for(const dx of [-23,19])cx.fillRect(x+dx,y-(open?27:36),4,31-(open?9:0));
  cx.fillRect(x-29,y-27,58,3);cx.fillRect(x-5,y-27,10,11);
  cx.fillStyle='#3a2a23';cx.fillRect(x-1,y-23,2,4);
}
function drawCannon(x,y,angle,flip,wet){
  cx.save();cx.translate(x,y);if(flip)cx.scale(-1,1);
  cx.fillStyle='#63442d';cx.fillRect(-37,-25,76,24);
  for(const dx of [-27,28]){cx.fillStyle='#242226';cx.beginPath();cx.arc(dx,-9,12,0,7);cx.fill();cx.fillStyle='#78543a';cx.fillRect(dx-3,-12,6,6);}
  cx.translate(0,-29);cx.rotate(angle);
  shape([[-33,-16],[75,-13],[89,-15],[89,15],[75,13],[-33,18]],grad(-16,18,wet?['#657271','#374446','#262b31']:['#777780','#3f4049','#222229']));
  cx.fillStyle='#8d7a5a';cx.fillRect(-24,-17,6,34);cx.fillRect(43,-14,5,28);cx.fillRect(76,-16,8,32);
  cx.fillStyle='#171619';cx.beginPath();cx.ellipse(88,0,6,13,0,0,7);cx.fill();
  cx.restore();
}
function drawLens(x,y,r,t,on,angle){
  const pulse=0.75+Math.sin(t*0.075)*0.17;
  if(on){
    cx.save();cx.translate(x,y);cx.rotate(angle);cx.globalAlpha=pulse;
    const ray=cx.createLinearGradient(0,0,610,0);ray.addColorStop(0,'rgba(255,243,177,0.68)');ray.addColorStop(1,'rgba(255,208,117,0)');
    shape([[0,-r/3],[620,-r-16],[620,r+16],[0,r/3]],ray);cx.restore();
  }
  const halo=cx.createRadialGradient(x,y,2,x,y,r*(on?2:1));
  halo.addColorStop(0,on?'rgba(255,253,221,0.97)':'rgba(17,22,32,0.74)');
  halo.addColorStop(1,on?'rgba(255,172,66,0)':'rgba(17,22,32,0)');
  cx.fillStyle=halo;cx.fillRect(x-r*2,y-r*2,r*4,r*4);
}
function drawFixtures(){
  const key=G.room,t=G.t;
  const beaconOn=flags.beacon&&!(G.mode==='cut'&&G.cut.kind==='beacon'&&G.cut.t<55);
  if(key==='1,1')drawCaveGate();
  if(key==='1,0'){
    drawCannon(560,380,-0.33,false,false);
    if(paintedBG(key))sign('SEALED ARCH',68,170);
    if(flags.loaded||flags.sailed)sign(flags.loaded?'CANNON LOADED':'CANNON SPENT',560,292);
  }
  if(key==='6,1'){
    drawCannon(727,420,-0.17,true,flags.defused);
    if(flags.defused){
      cx.fillStyle='rgba(125,154,82,0.65)';cx.beginPath();cx.ellipse(641,417,26,4,0,0,7);cx.fill();
      sign('CREW TREASURE',470,339);
    }
    drawChest(470,420,flags.defused);
  }
  if(key==='cliff'){
    cx.fillStyle='#9edfff';cx.fillRect(159,387,9,25);cx.fillStyle='#4eb8db';cx.fillRect(141,409,58,11);
    sign('FRESH SPRING',170,374);
  }
  if(key==='wreck'){
    const im=paintedBG(key);
    cx.fillStyle='#4a3228';cx.fillRect(730,322,70,98);cx.fillStyle='#20191b';cx.fillRect(737,331,63,89);
    if(im){
      cx.imageSmoothingEnabled=false;
      cx.drawImage(im,598,248,9,74,730,322,7,98);cx.drawImage(im,606,245,74,8,737,322,63,9);
      cx.imageSmoothingEnabled=true;
    }
    if(flags.hatch){
      cx.save();shape([[739,334],[757,344],[757,410],[739,418]],'#976542');cx.clip();
      if(im)cx.drawImage(im,602,247,24,85,739,333,18,86);
      cx.restore();
      shape([[757,413],[800,407],[800,420],[742,420]],'#624639');
    }else{
      cx.fillStyle='#815538';for(let x=739;x<W;x+=13)cx.fillRect(x,333,10,85);
      if(im){cx.globalAlpha=0.53;cx.drawImage(im,610,257,62,65,737,331,63,89);cx.globalAlpha=1;}
      cx.fillStyle='#3e4548';cx.fillRect(737,350,63,7);cx.fillRect(737,395,63,7);
    }
    sign(flags.hatch?'OPEN SALVAGE HATCH ›':'JAMMED HATCH',711,306);
  }
  if(key==='slag')sign(flags.cooled?'SOLID SLAG':'MOLTEN SLAG',465,352);
  if(key==='cliff'||key==='point'){if(beaconOn)drawLens(665,27,15,t,true,2.96+Math.sin(t*0.018)*0.12);}
  if(key==='lamp'||key==='keeper'){
    drawLens(396,53,beaconOn?66:91,t,beaconOn,0.12+Math.sin(t*0.022)*0.26);
  }
  if(key==='lamp'){
    cx.fillStyle='#b6823d';cx.fillRect(576,373,22,47);cx.fillStyle=beaconOn?'#ffde77':'#33242a';cx.fillRect(570,362,34,14);
    sign(beaconOn?'BEACON LIT':'LAMP IGNITER',588,345);
  }
  if(key==='jdeep'&&!flags.vinesGone){
    cx.strokeStyle='#2e6b2a';cx.lineWidth=7;
    for(let x=745;x<800;x+=14){
      cx.beginPath();cx.moveTo(x,0);cx.quadraticCurveTo(x+(x%3?12:-10),240,x,480);cx.stroke();
    }
    cx.lineWidth=4;
    for(let y=30;y<480;y+=46){cx.beginPath();cx.moveTo(742,y);cx.quadraticCurveTo(770,y+18,799,y+4);cx.stroke();}
    sign('THICK VINES',770,200);
  }
  if(key==='templegate'){
    if(IMG.sp_statue&&IMG.sp_statue.complete){
      cx.save();cx.globalAlpha=0.25;cx.fillStyle='#000';
      cx.beginPath();cx.ellipse(415,418,34,7,0,0,7);cx.fill();cx.restore();
      drawImgFeet(IMG.sp_statue,415,420,false);
    }
    if(flags.templeOpen){drawItem('idol',414,344);sign('THE DOOR STANDS OPEN',415,240);}
    else sign("THE STATUE HAS EMPTY HANDS",415,240);
  }
  if(key==='thall'){
    const glyphs=[['sun',285,'#ffd84a'],['moon',410,'#c8d8e8'],['stars',540,'#a8b8ff']];
    const order=G.tileSeq||[];
    glyphs.forEach(([g,gx,col],gi)=>{
      const lit=flags.tilesOK||order.includes(g);
      cx.fillStyle=lit?'#5a5444':'#4a463c';cx.fillRect(gx-32,404,64,16);
      cx.strokeStyle=lit?col:'#6a6658';cx.lineWidth=2;cx.strokeRect(gx-32,404,64,16);
      cx.fillStyle=lit?col:'#7a7666';cx.font='bold 13px monospace';cx.textAlign='center';
      cx.fillText(g==='sun'?'☀':g==='moon'?'☾':'✦',gx,417);cx.textAlign='left';
    });
    sign(flags.tilesOK?'THE INNER DOOR IS OPEN':'SUN · MOON · STARS — IN WHAT ORDER?',410,380);
  }
  if(key==='tmirror'){
    cx.strokeStyle='rgba(255,240,180,0.5)';cx.lineWidth=10;
    cx.beginPath();cx.moveTo(120,60);cx.lineTo(flags.mirror?660:400,flags.mirror?200:330);cx.stroke();
    cx.fillStyle='#8a6a20';cx.fillRect(392,330,18,40);
    if(flags.mirror){cx.strokeStyle='rgba(255,240,180,0.45)';cx.lineWidth=7;cx.beginPath();cx.moveTo(400,330);cx.lineTo(660,240);cx.stroke();}
    sign(flags.mirror?'LIGHT REACHES THE SANCTUM DOOR':'THE BRACKET IS EMPTY',400,300);
  }
  if(key==='forge'){
    if(flags.forgeLit){
      cx.fillStyle='#ff9a30';cx.beginPath();cx.arc(300,370,34,0,7);cx.fill();
      cx.fillStyle='#ffd84a';cx.beginPath();cx.arc(300,376,20,0,7);cx.fill();
      sign(flags.forged?'THE FIRE MEDALLION IS FORGED':'THE FORGE ROARS',300,300);
    }else sign('THE FORGE IS COLD — NO DRAUGHT',300,300);
  }
  if(key==='lhbase'){
    cx.strokeStyle='#5a4a34';cx.lineWidth=5;
    cx.beginPath();cx.moveTo(700,60);cx.lineTo(700,flags.crankIn&&flags.oiled?300:180);cx.stroke();
    cx.fillStyle='#6a5a44';const ly=flags.crankIn&&flags.oiled?280:150;
    cx.fillRect(660,ly,80,14);cx.strokeRect(660,ly,80,14);
    sign(flags.crankIn&&flags.oiled?'THE LIFT RUNS':'LIFT — SEIZED AND HANDLELESS',700,120);
  }
  if(key==='lhmid'){
    cx.fillStyle=flags.lensClean?'rgba(255,250,220,0.9)':'rgba(150,150,140,0.7)';
    cx.beginPath();cx.arc(460,200,52,0,7);cx.fill();
    cx.strokeStyle='#8a6a20';cx.lineWidth=4;cx.stroke();
    sign(flags.lensClean?'THE LENS SHINES':'THE GREAT LENS IS GRIMY',460,300);
  }
  if(key==='vents'){
    for(const vx of [190,420,650]){
      const on=(t+vx)%180<68;
      cx.fillStyle='#5a5650';cx.fillRect(vx-20,410,40,12);
      if(on){
        const grad=cx.createLinearGradient(vx,290,vx,420);
        grad.addColorStop(0,'rgba(240,240,240,0.05)');grad.addColorStop(1,'rgba(240,240,240,0.75)');
        cx.fillStyle=grad;cx.fillRect(vx-15,290,30,120);
      }
    }
    sign('THE VENTS BREATHE ON A RHYTHM',400,120);
  }
  if(key==='ashfield'){
    cx.fillStyle='rgba(255,120,30,0.25)';cx.fillRect(0,414,800,8);
    sign(flags.boots?'THE ASH IS HARMLESS IN THESE BOOTS':'THE ASH GLOWS — BARE FEET BEWARE',400,300);
  }
  if(key==='tdock'){
    cx.strokeStyle='#3a2a18';cx.lineWidth=5;cx.beginPath();cx.moveTo(420,60);cx.lineTo(420,flags.crane?250:140);cx.stroke();
    const cy=flags.crane?250:140;
    cx.fillStyle='#7a5a34';cx.fillRect(396,cy,48,42);
    cx.fillStyle='#8a6a42';for(let i=0;i<4;i++)cx.fillRect(398,cy+3+i*10,44,4);
    cx.strokeStyle='#4a3018';cx.lineWidth=2;cx.strokeRect(396,cy,48,42);
    cx.beginPath();cx.moveTo(396,cy);cx.lineTo(444,cy+42);cx.moveTo(444,cy);cx.lineTo(396,cy+42);cx.stroke();
    cx.fillStyle='rgba(0,0,0,0.25)';cx.fillRect(396,cy+32,48,10);
    sign(flags.crane?'CRATE LOWERED':'CRANE — NO LEVER',420,120);
  }
  if(key==='tchapel'){
    cx.fillStyle='#c8a030';cx.strokeStyle='#8a6a20';cx.lineWidth=2;
    cx.beginPath();cx.moveTo(592,96);cx.quadraticCurveTo(592,64,610,62);cx.quadraticCurveTo(628,64,628,96);cx.closePath();cx.fill();cx.stroke();
    cx.fillRect(588,94,44,7);cx.strokeRect(588,94,44,7);
    cx.fillStyle='#8a6a20';cx.beginPath();cx.arc(610,105,4,0,7);cx.fill();
    cx.strokeStyle='#c2a060';cx.lineWidth=3;
    if(flags.bell){cx.beginPath();cx.moveTo(610,108);cx.lineTo(610,190);cx.stroke();}
    sign(flags.bell?'THE CURFEW IS LIFTED':'THE CHAPEL BELL — NO ROPE',610,300);
  }
  if(key==='tjail'){
    if(!flags.cell2){cx.fillStyle='#3a3f44';for(let x=646;x<700;x+=12)cx.fillRect(x,270,5,150);cx.fillRect(640,270,66,8);
      sign('LOCKED CELL',668,250);}
    else sign('CELL OPEN — EMPTY NOW, LUCKILY',668,250);
  }
  if(key==='stores'){drawChest(633,420,flags.locker);sign(flags.locker?'LOCKER OPEN':'PURSER’S LOCKER',633,flags.locker?345:363);}
  if(key==='brig')drawBrigGate();
  for(const d of doorsAt(key)){
    const y=rooms().plats[0].y;
    const near=Math.abs(P.x-d.x)<56&&P.ground,locked=d.allowed&&!d.allowed();
    sign((near?'[E] ':'')+d.label+(locked?' · LOCKED':''),d.x,y-(key==='stores'||key==='brig'?112:58),locked?'#dfad91':'#ffe4a6');
  }
  for(const [a,b,allowed] of LINKS){
    if(allowed&&!allowed())continue;
    if(key===a&&key!=='wreck')sign('›',W-20,rooms().plats[0].y-24);
    if(key===b&&key!=='1,1')sign('‹',20,rooms().plats[0].y-24);
  }
}
const NPCFACE={granny:'L',mayor:'R',cobbler:'L',polly:'L',guard:'L',cat:'L',bill:'L',sal:'L',monkey:'L',smith:'L',keepern:'L'};
const NPCIMG={granny:'npc_granny_gull',mayor:'npc_mayor_pumice',polly:'npc_polly_parrot',cobbler:'npc_cobbler_crabbe',guard:'npc_guard_snoozle',cat:'npc_cat',monkey:'npc_monkey_mo',smith:'npc_smith_ember',keepern:'npc_keeper_lumen'
};
function drawImgFeet(img,x,y,flip,alpha=1){if(!img.complete)return;cx.save();cx.globalAlpha=alpha;cx.translate(x,y);if(flip)cx.scale(-1,1);cx.drawImage(img,-img.width/2,-img.height);cx.restore();}
function drawRusty(x,y,anim,fr,flip,rot=0,underwater=false){
  const s=IMG.rusty;if(!s.complete)return;const row=ANIM[anim][0];
  cx.save();cx.translate(x,y);if(flip)cx.scale(-1,1);if(rot){cx.translate(0,-30);cx.rotate(rot);cx.translate(0,30);}
  cx.drawImage(s,fr*CW,row*CH,CW,CH,-CW/2,-CH+2,CW,CH);
  if(underwater){
    cx.beginPath();cx.ellipse(1,-29,21,24,0,0,7);
    cx.fillStyle='rgba(103,220,242,0.18)';cx.fill();
    cx.strokeStyle='#e5b87f';cx.lineWidth=2;cx.stroke();
  }
  cx.restore();
}
function drawWorld(){
  const t=G.t,playing=G.mode!=='cut';drawBG(t);drawPlats();drawFixtures();
  if(playing){
    for(const it of items)if(it.room===G.room)drawItem(it.id,it.x,it.y);
    (rooms().coins||[]).forEach((c,i)=>{if(G.taken[G.room+':'+i])return;const s=Math.abs(Math.cos(t*0.06+i));
      if(IMG.sp_coin&&IMG.sp_coin.width){const cw=Math.max(3,19*s),ch=19;cx.drawImage(IMG.sp_coin,c[0]-cw/2,c[1]-ch/2,cw,ch);}
      else{cx.fillStyle='#b8860b';cx.beginPath();cx.ellipse(c[0],c[1],9*s+1,9,0,0,7);cx.fill();cx.fillStyle='#ffd84a';cx.beginPath();cx.ellipse(c[0],c[1],7*s+0.5,7,0,0,7);cx.fill();}});
  }
  for(const n of roomNPCs()){
    if(n.id==='admiral'&&flags.defused){cx.save();cx.translate(n.x,n.y);cx.rotate(0.25);cx.globalAlpha=0.85;drawImgFeet(IMG.admiral,0,0,false);cx.restore();
      cx.fillStyle='#7cc23a';cx.beginPath();cx.arc(n.x-30,n.y-110+Math.sin(t*0.1)*4,4,0,7);cx.fill();continue;}
    let bob=n.id==='wick'?Math.sin(t*0.05)*1:0;
    const nf=NPCFACE[n.id];
    drawImgFeet(IMG[NPCIMG[n.id]||n.id],n.x,n.y+bob,nf?(nf==='R'?P.x<n.x:P.x>n.x):false);
    if(n.id==='wick'&&!flags.wick){cx.fillStyle='rgba(0,0,0,0.45)';cx.fillRect(n.x-15,n.y-40,30,24);}
    if(Math.abs(P.x-n.x)<90&&Math.abs(P.y-n.y)<50&&G.mode==='play'){const ni=IMG[NPCIMG[n.id]||n.id];cx.fillStyle='#fff';cx.font='bold 11px monospace';cx.textAlign='center';cx.fillText('[E]',n.x,n.y-(ni?ni.height:60)-6);cx.textAlign='left';}
  }
  for(const e of enemyList(rooms())){cx.fillStyle='rgba(8,14,8,0.25)';cx.beginPath();cx.ellipse(e.x,423,14,4,0,0,7);cx.fill();}
  for(const e of enemyList(rooms())){
    if(e.type==='rat')drawImgFeet(IMG.rat,e.x,420+Math.abs(Math.sin(t*0.2))*-2,e.v>0);
    else if(e.type==='crab')drawImgFeet(IMG.enemy_crab,e.x,418+Math.abs(Math.sin(t*0.3))*-2,e.v<0);
    else if(e.type==='bat')drawImgFeet(IMG.enemy_bat,e.x,e.y+16,e.v<0);
    else if(e.type==='seagull')drawImgFeet(IMG.enemy_seagull,e.x,e.y+20,e.v>0);
    else if(e.type==='snake')drawImgFeet(IMG.enemy_snake,e.x,e.y+28,false);
    else if(e.type==='lavablob')drawImgFeet(IMG.enemy_lavablob,e.x,e.y+2,e.v<0);
  }
  for(const b of G.balls){cx.fillStyle='#222';cx.beginPath();cx.arc(b.x,b.y,10,0,7);cx.fill();cx.fillStyle='#666';cx.beginPath();cx.arc(b.x-3,b.y-3,3,0,7);cx.fill();}
  if(playing){
    if(P.dead){const f=P.dead<20?1:P.dead<55?2:P.dead<90?3:4;drawRusty(P.x,P.y,'act',f,P.face<0);}
    else if(!(P.inv>0&&Math.floor(P.inv/5)%2)){
      if(P.ground){cx.fillStyle='rgba(8,14,8,0.30)';cx.beginPath();cx.ellipse(P.x,P.y+3,17,4.5,0,0,7);cx.fill();}
      const rot=P.flying?G.t*0.3:0;drawRusty(P.x,P.y,P.anim,P.fr,P.face<0,rot,rooms().bg==='grotto');}
  }
  if(flags.wick&&G.mode!=='title'){wickC.x+=(P.x-P.face*40-wickC.x)*0.06;wickC.y+=(P.y-50+Math.sin(t*0.07)*6-wickC.y)*0.06;drawImgFeet(IMG.wick,wickC.x,wickC.y+26,P.face<0);}
  for(const p of G.parts){cx.fillStyle=p.c;cx.globalAlpha=Math.min(1,p.l/20);cx.fillRect(p.x,p.y,3,3);}cx.globalAlpha=1;
  if(rooms().dark&&!flags.wick){
    const g=cx.createRadialGradient(P.x,P.y-30,30,P.x,P.y-30,110);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0.97)');cx.fillStyle=g;cx.fillRect(0,0,W,H);
  }else if(rooms().dark){const g=cx.createRadialGradient(wickC.x,wickC.y,60,wickC.x,wickC.y,520);g.addColorStop(0,'rgba(255,180,60,0.12)');g.addColorStop(1,'rgba(0,0,0,0.55)');cx.fillStyle=g;cx.fillRect(0,0,W,H);}
}
function drawHUD(){
  cx.fillStyle='#1b120a';cx.fillRect(0,H,W,HUD);cx.strokeStyle='#c9a13a';cx.lineWidth=3;cx.strokeRect(2,H+2,W-4,HUD-4);
  cx.fillStyle='#f3e2b3';cx.font='bold 16px Georgia,serif';cx.fillText(rooms().name,14,H+26);
  cx.font='bold 14px monospace';cx.fillStyle='#ffd84a';cx.fillText('Doubloons '+G.coins+'/'+TOTAL_COINS,14,H+52);
  if(IMG.rusty.complete)for(let i=0;i<G.lives;i++)cx.drawImage(IMG.rusty,0,0,CW,CH,200+i*24,H+46,26,25);
  cx.fillStyle='#f3e2b3';cx.font='12px monospace';cx.fillText('CARRYING',372,H+18);
  for(let i=0;i<3;i++){const x=370+i*80;cx.strokeStyle='#7a5a2a';cx.lineWidth=2;cx.strokeRect(x,H+24,70,48);if(G.inv[i])drawItem(G.inv[i],x+35,H+62);}
  cx.fillStyle='#9a8660';cx.font='11px monospace';cx.fillText('Arrows move · Space jump',618,H+30);cx.fillText('E act/use · M map · N mute'+(window.MUTE?' [MUTED]':''),618,H+48);
}
function wrap(text,maxW){const words=text.split(' '),lines=[];let l='';for(const w of words){const t=l?l+' '+w:w;if(cx.measureText(t).width>maxW){lines.push(l);l=w;}else l=t;}if(l)lines.push(l);return lines;}
const NAMES={rusty:'Rusty',bill:'Barnacle Bill',sal:'Sal',wick:'Wick',admiral:'Admiral Ironclad',granny:'Granny Gull',mayor:'Mayor Pumice',polly:'Polly',cobbler:'Cobbler Crabbe',guard:'Guard Snoozle',cat:'The dock cat',monkey:'Monkey Mo',smith:'Smith Ember',keepern:'Keeper Lumen'};
function drawDialog(){
  const d=G.dialog[0];const bx=40,by=300,bw=720,bh=160;
  cx.fillStyle='rgba(20,10,4,0.92)';cx.fillRect(bx,by,bw,bh);cx.strokeStyle='#ffd84a';cx.lineWidth=4;cx.strokeRect(bx,by,bw,bh);
  cx.strokeStyle='#c0392b';cx.lineWidth=2;cx.strokeRect(bx+6,by+6,bw-12,bh-12);
  cx.save();cx.beginPath();cx.rect(bx+12,by+12,110,bh-24);cx.clip();
  if(d.who==='rusty')drawRusty(bx+67,by+bh-22,'idle',0,false);else{const im=IMG[NPCIMG[d.who]||d.who];const s=Math.min(1,(bh-30)/im.height);cx.save();cx.translate(bx+67,by+bh-14);cx.scale(s,s);cx.drawImage(im,-im.width/2,-im.height);cx.restore();}
  cx.restore();
  cx.fillStyle='#ffd84a';cx.font='bold 18px Georgia,serif';cx.fillText(NAMES[d.who],bx+135,by+34);
  cx.fillStyle='#f6ead0';cx.font='16px Georgia,serif';wrap(d.text,bw-160).forEach((l,i)=>cx.fillText(l,bx+135,by+60+i*22));
  cx.fillStyle='#9a8660';cx.font='12px monospace';cx.fillText('E / Space ▶',bx+bw-100,by+bh-14);
}
function drawMenu(){
  const b=menuBox();cx.fillStyle='rgba(20,10,4,0.94)';cx.fillRect(b.x,b.y,b.w,b.h);cx.strokeStyle='#ffd84a';cx.lineWidth=4;cx.strokeRect(b.x,b.y,b.w,b.h);
  cx.fillStyle='#ffd84a';cx.font='bold 15px Georgia,serif';cx.fillText('What shall Rusty do?',b.x+16,b.y+22);
  G.menu.opts.forEach((o,i)=>{const y=b.y+46+i*30;if(i===G.menu.sel){cx.fillStyle='#c0392b';cx.fillRect(b.x+8,y-20,b.w-16,26);}
    cx.fillStyle='#f6ead0';cx.font='16px Georgia,serif';cx.fillText(o.t,b.x+22,y);});
}
function center(text,y,size,col,font='Georgia,serif'){cx.fillStyle='rgba(0,0,0,0.6)';cx.font='bold '+size+'px '+font;cx.textAlign='center';cx.fillText(text,W/2+3,y+3);cx.fillStyle=col;cx.fillText(text,W/2,y);cx.textAlign='left';}
function drawTitle(){
  const sv=G.room;G.room='2,1';drawBG(G.t);drawPlats();G.room=sv;
  cx.fillStyle='rgba(0,0,0,0.35)';cx.fillRect(0,0,W,H+HUD);
  center('RUSTY',90,72,'#ffd84a');center('THE PIRATE CANNONBALL',135,30,'#f6ead0');
  const cast=['bill','sal','wick','admiral','rat'];let x=170;
  drawRusty(110,400,'idle',Math.floor(G.t/14)%4,false);
  for(const c of cast){drawImgFeet(IMG[c],x+30,400,false);x+=120;}
  if(G.hasSave||localStorage.getItem(SAVEKEY)){
    if(Math.floor(G.t/30)%2)center('Press SPACE for a new voyage · C to continue your saved one',460,20,'#fff');
  }else if(Math.floor(G.t/30)%2)center('Press SPACE or tap to set sail',460,22,'#fff');
  center('A Dizzy-inspired adventure · find the treasure · collect the doubloons',520,14,'#e8d8b0','monospace');
}
function drawEnd(win){
  drawWorld();cx.fillStyle='rgba(0,0,0,0.7)';cx.fillRect(0,0,W,H+HUD);
  if(win){center('TREASURE RECLAIMED!',150,46,'#ffd84a');center('Rusty sails home a hero of the Cannonball Crew.',210,20,'#f6ead0');
    center('Doubloons: '+G.coins+' / '+TOTAL_COINS+(G.coins===TOTAL_COINS?'  — every last one!':''),260,22,'#ffd84a');}
  else{center('GAME OVER',180,56,'#e74c3c');center('Rusty has gone to gravel.',240,22,'#f6ead0');}
  drawRusty(W/2,380,win?'idle':'act',win?Math.floor(G.t/14)%4:4,false);
  center('Press SPACE or tap to play again',450,18,'#fff');
}

// ---------- cutscene ----------
const INTRO=[
  {room:'5,1',title:'THE NIGHT OF THE RAID',line:"Under a blood-red sky, Admiral Ironclad boarded the Cannonball Crew's ship. By dawn their treasure was gone."},
  {room:'3,1',title:'ONE LAST SHOT',line:"Rusty leapt into the last working cannon. The blast threw him clear of the wreck and toward a strange island."},
  {room:'2,1',title:'A CANNONBALL ASHORE',line:"Barnacle Bill found Rusty on the beach. The crew was still in danger. They had one chance to bring them and the treasure home."}
];
const SCENE_TICKS=290,ENDING_TICKS=710;
const CUTS={launch:188,beacon:190,rescue:202};
const unit=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const u=unit(v);return u*u*(3-2*u);};
function sceneCamera(zoom,x,y,draw){
  cx.save();cx.beginPath();cx.rect(0,0,W,H);cx.clip();
  cx.translate(-unit(x)*W*(zoom-1),-unit(y)*H*(zoom-1));cx.scale(zoom,zoom);
  draw();cx.restore();
}
function sceneShade(alpha){
  if(alpha<=0)return;
  cx.fillStyle='rgba(12,9,17,'+unit(alpha)+')';cx.fillRect(0,0,W,H);
}
function sceneFrame(title,line,t,duration,skip='skip',captionTime=t){
  cx.fillStyle='#100c11';cx.fillRect(0,0,W,43);cx.fillRect(0,431,W,H+HUD-431);
  cx.fillStyle='#b78c51';cx.fillRect(0,43,W,1);cx.fillRect(0,431,W,1);
  cx.fillStyle='#eec376';cx.fillRect(0,H+HUD-2,W*unit(t/duration),2);
  center(title,29,19,'#f5d58f','Georgia,serif');
  if(line){
    cx.font='19px Georgia,serif';cx.fillStyle='#fff0cc';
    let visible=Math.floor(Math.max(0,captionTime-9)*1.15);
    for(const [i,text] of wrap(line,620).entries()){
      cx.fillText(text.slice(0,Math.max(0,visible)),90,461+i*23);
      visible-=text.length;
    }
  }
  center('SPACE / E / ESC / TAP  ·  '+skip.toUpperCase(),536,12,'#d4bca0','monospace');
}
function motes(t,x,y,kind){
  const smoke=kind==='smoke';
  for(let i=0;i<(smoke?19:23);i++){
    const age=(t+i*13)%67,dx=(i%7-3)*2.6;
    const px=x+dx*age*(smoke?0.24:0.42),py=y-age*(0.6+(i%5)*0.14)+(smoke?0:age*age*0.008);
    cx.globalAlpha=(1-age/67)*(smoke?0.31:0.87);
    cx.fillStyle=smoke?'#c0adc0':i%3?'#ffbb56':'#fff3a3';
    if(smoke){cx.beginPath();cx.ellipse(px,py,8+age*0.22,5+age*0.2,0,0,7);cx.fill();}
    else cx.fillRect(px,py,i%3+2,i%2+2);
  }
  cx.globalAlpha=1;
}
function drawStory(ending){
  const t=G.scene,i=Math.floor(t/SCENE_TICKS),card=INTRO[i],beat=t%SCENE_TICKS,p=beat/SCENE_TICKS;
  sceneCamera(ending?1.04:1.07,ending?ease(t/ENDING_TICKS):0.1+ease(p)*0.8,0.92,()=>{
    drawBG(t,ending?'5,1':card.room);
    cx.fillStyle=grad(0,H,['rgba(10,8,20,0.69)','rgba(10,8,20,0.03)','rgba(10,8,20,0.19)']);cx.fillRect(0,0,W,H);
    if(ending){
      drawImgFeet(IMG.sal,214,421+Math.sin(t*0.07)*2,false);drawImgFeet(IMG.bill,332,421+Math.cos(t*0.067)*2,false);
      drawRusty(478,421,'idle',Math.floor(t/14)%4,true);
      drawImgFeet(IMG.wick,548,366+Math.sin(t*0.1)*5,true);drawChest(623,421,true);
      motes(t,620,382,'spark');
    }else if(i===0){
      drawChest(460+p*130,419,false);drawImgFeet(IMG.admiral,533+p*130,418+Math.sin(t*0.15)*3,false);
      drawImgFeet(IMG.rat,375-p*150,419+Math.sin(t*0.2)*3,true);drawImgFeet(IMG.bill,250-p*105,418,true);
      motes(t,132,388,'smoke');
    }else if(i===1){
      const x=53+p*681,y=420-256*Math.sin(p*Math.PI);
      motes(t,x-38,y,'smoke');drawRusty(x,y,'jump',1+Math.floor(t/6)%4,false,p*22);
    }else{
      drawImgFeet(IMG.bill,314,418+Math.sin(t*0.08)*1.4,false);
      drawRusty(148+ease(p*2)*90,418,p<0.5?'walk':'idle',Math.floor(t/10)%(p<0.5?6:4),false);
    }
  });
  if(ending){
    cx.save();
    const lines=["The beacon brought Bill's skiff through the reef.","The crew made it out together.","Ironclad’s cannons never fired again.","They sailed home with their treasure —","and one very good story to tell."];
    lines.forEach((line,j)=>{
      const y=268+j*48-t*0.54;
      cx.globalAlpha=unit(Math.min((y-71)/26,(299-y)/27));
      if(cx.globalAlpha)center(line,y,21,'#fff0cc');
    });cx.restore();
    sceneShade(1-ease(t/30));sceneFrame('THE CREW SAILS AGAIN',null,t,ENDING_TICKS,'continue');
  }else{
    sceneShade(Math.max(1-ease(beat/28),ease((beat-SCENE_TICKS+26)/26)));
    sceneFrame(card.title,card.line,t,SCENE_TICKS*INTRO.length,'skip',beat);
  }
}
function startPlay(){
  G.mode='play';
  G.visited={};enterRoom();
  say('rusty',"First, find Bill. Then we get our crew back. Arrows walk, hold SPACE for a higher jump, and press E to talk, pick up or use items.");
}
function startCut(kind){G.mode='cut';G.cut={kind,t:0};}
function drawCut(){
  const {kind,t}=G.cut;
  let title,line,local=t;
  if(kind==='launch'){
    title='THE FORT CANNON';
    line=t<88?"Wick, light me up. I’ll see you on the other side!":"That’s the flagship below. Time to stick the landing!";
    if(t>=88)local=t-88;
    if(t<88)sceneCamera(1+ease(t/60)*0.15,0.76,0.91,()=>{
      drawWorld();
      if(t<60){
        drawRusty(481+ease(t/55)*77,379-ease((t-29)/26)*23,t<29?'walk':'act',Math.floor(t/9)%(t<29?6:5),false);
        if(t>=32)motes(t,524,341,'spark');
      }else{
        motes(t-60,645,321,'smoke');motes(t-60,646,320,'spark');
        drawRusty(645+(t-60)*5.1,331-(t-60)*5.7,'jump',1+Math.floor(t/6)%4,false,t*0.19);
      }
    });
    else{
      const p=unit((t-88)/100),key=p<0.57?'3,1':'5,1';
      sceneCamera(1.12,1-p,0.38,()=>{
        drawBG(t,key);
        const x=80+p*610,y=294-195*Math.sin(p*Math.PI);
        motes(t,x-34,y+3,'smoke');drawRusty(x,y,'jump',1+Math.floor(t/6)%4,false,t*0.21);
      });
      sceneShade(0.7*(1-ease((t-88)/12))+0.68*(1-ease(Math.abs(t-145)/10)));
    }
    if(t>=60&&t<71){cx.fillStyle='rgba(255,227,152,'+((71-t)/12)+')';cx.fillRect(0,43,W,388);}
  }else if(kind==='beacon'){
    title='A LIGHT THROUGH THE REEF';
    line=t<104?"The ember catches. Send that light out over the water!":"Bill sees the signal. The skiff will meet us at the flagship.";
    if(t>=104)local=t-104;
    if(t<104)sceneCamera(1+ease(t/90)*0.12,0.55,1-ease(t/100)*0.72,()=>{
      drawWorld();drawRusty(P.x,P.y,'act',Math.floor(t/11)%5,false);
      if(t>=42)motes(t,587,365,'spark');
    });
    else sceneCamera(1.09,0.8,0.05,()=>{
      cx.translate(0,24);drawBG(t,'point');drawLens(665,27,28,t,true,2.96+Math.sin(t*0.025)*0.19);
    });
    sceneShade(0.7*(1-ease(Math.abs(t-104)/13)));
  }else{
    title='THE LOWER BRIG';
    line="We’ll take the ladder to Bill’s skiff. Rusty, the treasure’s still in Ironclad’s cabin!";
    sceneCamera(1+ease(t/110)*0.08,0.9-ease(t/195)*0.29,0.98,()=>{
      drawWorld();drawRusty(P.x,P.y,'act',t<40?Math.floor(t/8)%5:0,true);
      for(const [i,id] of ['bill','sal'].entries()){
        const start=665+i*70,move=unit((t-i*16-25)/103),climb=ease((t-125-i*14)/70);
        drawImgFeet(IMG[id],start+(526-start)*ease(move),420-410*climb+(move>0&&move<1?Math.sin(t*0.25+i)*4:0),true);
      }
      if(t<53)motes(t,631,319,'spark');
    });
  }
  sceneShade(Math.max(0.65*(1-ease(t/19)),ease((t-CUTS[kind]+16)/16)));
  sceneFrame(title,line,t,CUTS[kind],'skip',local);
}
function finishCut(){
  const kind=G.cut.kind;G.cut=null;G.mode='play';
  if(kind==='launch'){
    flags.sailed=true;flags.loaded=false;G.room='5,1';P.x=10;P.y=200;P.vx=5.5;P.vy=-5;P.ground=false;P.flying=true;P.somer=true;
    P.coyote=P.buffer=0;P.jumpRising=false;P.safe={room:'5,1',x:30,y:420};enterRoom();G.mode='play';
    say('rusty',"WHEEEEEE— oof! I'm aboard Ironclad's flagship!");
  }else if(kind==='beacon')say('bill',"Take my brass token. Its stamp opens Ironclad’s locker. I’ll meet you in the skiff!");
  else say('rusty',"Crew clear. Now for Ironclad and our chest.");
}
function updateCut(skip){
  const {kind}=G.cut,t=++G.cut.t;
  if(skip||t>=CUTS[kind]){finishCut();return;}
  if(kind==='launch'){if(t===31)SFX.fuse();if(t===60)SFX.boom();}
  if(kind==='beacon'&&t===55)SFX.ok();
  if(kind==='rescue'&&t===23){snd(155,0.28,'triangle',72);SFX.ok();}
}


// ---------- map ----------
const MAPPOS={'crater':[2,0],'slag':[2,2],'0,1':[4,2],'1,0':[6,0],'1,1':[6,2],'2,0':[8,0],'2,1':[8,2],'3,1':[10,2],'dockside':[11,2],'tsquare':[12,1],'tmarket':[13,2],'4,1':[14,1],'cliff':[15,2],'point':[16,2],'keeper':[16,0],'lamp':[18,0],'wreck':[15,4],'salvage':[17,4],'tide':[19,4],'pearl':[21,4],'5,1':[15,6],'quarter':[17,6],'stores':[19,6],'brig':[21,6],'6,1':[23,6],'roofs':[11,0],'tdock':[13,4],'tchapel':[12,4],'tjail':[10,4],'twall':[9,1],'lookout':[14,0],'cove':[8,4],'dunes':[7,4],'shallows':[6,4],'rockpool':[9,5],'tcellar':[14,4],'jdeep':[6,4],'templegate':[5,5],'thall':[4,5],'tmural':[4,7],'tmirror':[3,5],'tsanctum':[2,5],'ashfield':[0,2],'vents':[0,4],'forge':[0,6],'lhbase':[16,3],'lhmid':[17,1],'jriver':[5,4],'jshrine':[5,7],'overlook':[1,1]};
const MAPLINKS=[['crater','slag'],['slag','0,1'],['0,1','1,1'],['1,0','1,1'],['1,1','2,1'],['2,0','2,1'],['2,1','3,1'],['3,1','dockside'],['dockside','tsquare'],['tsquare','tmarket'],['tmarket','4,1'],['dockside','roofs'],['tsquare','tchapel'],['tsquare','tjail'],['tmarket','tdock'],['dockside','twall'],['twall','lookout'],['lookout','cliff'],['2,1','cove'],['cove','dunes'],['dunes','shallows'],['cove','rockpool'],['4,1','tcellar'],['4,1','cliff'],['cliff','point'],['point','keeper'],['keeper','lamp'],['point','wreck'],['wreck','salvage'],['salvage','tide'],['tide','pearl'],['5,1','quarter'],['quarter','stores'],['stores','brig'],['brig','6,1'],['2,0','jdeep'],['jdeep','templegate'],['templegate','thall'],['thall','tmural'],['thall','tmirror'],['tmirror','tsanctum'],['crater','ashfield'],['ashfield','vents'],['vents','forge'],['keeper','lhbase'],['lhbase','lhmid'],['lhmid','lamp'],['jdeep','jriver'],['jriver','templegate'],['templegate','jshrine'],['ashfield','overlook']];
function drawMap(){
  cx.fillStyle='#2a1c10';cx.fillRect(0,0,W,H+HUD);
  cx.fillStyle='#e8d8ae';cx.fillRect(30,26,740,420);
  cx.strokeStyle='#8a6a3a';cx.lineWidth=4;cx.strokeRect(30,26,740,420);
  const gx=c=>46+c*30,gy=r=>50+r*54;
  cx.strokeStyle='#a8895a';cx.lineWidth=2;
  for(const [a,b] of MAPLINKS){
    if(!G.visited[a]||!G.visited[b])continue;
    const pa=MAPPOS[a],pb=MAPPOS[b];
    cx.beginPath();cx.moveTo(gx(pa[0])+24,gy(pa[1])+13);cx.lineTo(gx(pb[0])+24,gy(pb[1])+13);cx.stroke();
  }
  cx.textAlign='center';
  for(const k in MAPPOS){
    if(!G.visited[k])continue;
    const p=MAPPOS[k],x=gx(p[0]),y=gy(p[1]),cur=k===G.room;
    cx.fillStyle=cur?'#c0392b':'#5a4020';cx.fillRect(x,y,48,26);
    cx.strokeStyle=cur?'#ffd84a':'#8a6a3a';cx.lineWidth=cur?3:1;cx.strokeRect(x,y,48,26);
    cx.fillStyle='#f6ead0';cx.font='8px monospace';
    const nm=ROOMS[k].name.replace(/^The /,'');
    cx.fillText(nm.length>10?nm.slice(0,10):nm,x+24,y+16);
  }
  cx.textAlign='left';
  cx.fillStyle='#4a3517';cx.font='bold 13px Georgia';cx.fillText('CHART — rooms ye have visited',48,44);
  cx.font='12px Georgia';
  const obj="Objective: "+hint();
  cx.fillText(obj.length>110?obj.slice(0,110)+'…':obj,44,428);
  cx.fillStyle='#7a5a2a';cx.font='11px monospace';cx.fillText('M / tap to close',640,44);
}
// ---------- main loop ----------
function reset(){location.reload();}
function step(){
  G.t++;
  if(G.shake>0)G.shake--;
  if(pressed.M){window.MUTE=!window.MUTE;}
  if(pressed.V&&(G.mode==='play'||G.mode==='map')){G.mode=G.mode==='map'?'play':'map';SFX.talk();}
  if(G.dialog.length&&G.mode!=='title'){
    if(pressed.A||pressed.J||pressed.X){G.dialog.shift();SFX.talk();}
  }else if(G.mode==='title'){
    if(pressed.C&&localStorage.getItem(SAVEKEY)){if(loadSave()){G.mode='play';SFX.ok();enterRoom();}}
    else if(pressed.A||pressed.J){G.mode='intro';G.scene=0;SFX.ok();}
  }
  else if(G.mode==='intro'||G.mode==='ending'){
    const ending=G.mode==='ending',duration=ending?ENDING_TICKS:SCENE_TICKS*INTRO.length;
    if(++G.scene>=duration||pressed.A||pressed.J||pressed.X){if(ending)G.mode='win';else startPlay();}
    else if(!ending&&G.scene===SCENE_TICKS)SFX.fuse();
    else if(!ending&&G.scene===2*SCENE_TICKS)SFX.ok();
  }
  else if(G.mode==='menu'){
    const m=G.menu;if(pressed.U)m.sel=(m.sel+m.opts.length-1)%m.opts.length;if(pressed.D)m.sel=(m.sel+1)%m.opts.length;
    if(pressed.X)G.mode='play';else if(pressed.A||pressed.J){G.mode='play';m.opts[m.sel].f();}
  }else if(G.mode==='play'){
    if(pressed.A&&!P.dead&&!P.act)openMenu();
    else{updatePlayer();animStep();updateEnemies();}
  }else if(G.mode==='map'){}else if(G.mode==='cut')updateCut(pressed.A||pressed.J||pressed.X);
  else if(G.mode==='win'||G.mode==='over'){if((pressed.A||pressed.J)&&G.t>30)reset();}
  pressed={};
}
function render(){
  cx.fillStyle='#100c0c';cx.fillRect(0,0,W,H+HUD);
  cx.save();
  if(G.shake>0&&G.mode!=='ending'&&G.mode!=='win')cx.translate((Math.random()-.5)*G.shake*0.6,(Math.random()-.5)*G.shake*0.6);
  if(G.mode==='title')drawTitle();
  else if(G.mode==='intro'||G.mode==='ending')drawStory(G.mode==='ending');
  else if(G.mode==='cut')drawCut();
  else if(G.mode==='win'||G.mode==='over')drawEnd(G.mode==='win');
  else if(G.mode==='map'){drawWorld();drawMap();}
  else{drawWorld();drawHUD();if(G.mode==='menu')drawMenu();}
  if(G.dialog.length&&G.mode!=='title')drawDialog();
  cx.restore();
}
const _snd=snd;
let acc=0,last=performance.now();
function loop(now){acc+=Math.min(100,now-last);last=now;while(acc>=1000/60){step();acc-=1000/60;}render();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
window.__G=G;window.__P=P;window.__flags=flags;window.__items=items;
