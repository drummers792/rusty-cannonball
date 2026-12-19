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
const KEYMAP={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',Space:'J',KeyE:'A',Enter:'A',Escape:'X',KeyM:'M'};
addEventListener('keydown',e=>{const k=KEYMAP[e.code];if(k){if(!K[k])pressed[k]=true;K[k]=true;e.preventDefault();}});
addEventListener('keyup',e=>{const k=KEYMAP[e.code];if(k){K[k]=false;e.preventDefault();}});
addEventListener('blur',()=>{for(const k in K)K[k]=false;pressed={};document.querySelectorAll('[data-k].on').forEach(b=>b.classList.remove('on'));});
document.querySelectorAll('[data-k]').forEach(b=>{
  const k=b.dataset.k;
  const dn=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!K[k])pressed[k]=true;K[k]=true;b.classList.add('on')};
  const up=e=>{e.preventDefault();K[k]=false;b.classList.remove('on')};
  b.addEventListener('pointerdown',dn);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up);
});
cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*W/r.width,my=(e.clientY-r.top)*(H+HUD)/r.height;
  if(G.mode==='menu'){const i=menuHit(mx,my);if(i>=0){G.menu.sel=i;pressed.A=true;}else pressed.X=true;}
  else if(G.mode!=='play'||G.dialog.length)pressed.A=true;
});

// ---------- items ----------
const ITEMS={
  plank:{name:'a driftwood plank'},bucket:{name:'an empty bucket'},grog:{name:'a bucket of grog'},
  key:{name:'a rusty key'},rope:{name:'a coil of rope'},powder:{name:'a keg of gunpowder'},
  crowbar:{name:'a salvage crowbar'},helmet:{name:'a diving helmet'},pearl:{name:'a moon pearl'},
  springBucket:{name:'a tin pail'},water:{name:'a pail of springwater'},ember:{name:'a hot ember'},
  token:{name:'a brass signal token'},cellKey:{name:'the brig key'}
};
function drawItem(id,x,y){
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
  hatch:false,air:false,trade:false,cooled:false,beacon:false,sailed:false,locker:false,crew:false};
const R=(x,y,w,t)=>({x,y,w,t});
const floor=t=>R(0,420,W,t);
const ROOMS={
 '2,1':{name:'Shipwreck Beach',bg:'beach',plats:[R(0,420,800,'sand'),R(520,345,90,'frond'),R(650,270,90,'frond'),R(520,195,90,'frond'),R(650,120,90,'frond'),R(650,45,100,'frond')],
   coins:[[300,330],[565,300],[695,225],[565,150],[700,20]],palms:[[565,420],[695,420]]},
 '2,0':{name:'The Palm Tops',bg:'sky',plats:[R(640,455,120,'frond'),R(500,385,100,'frond'),R(360,315,100,'frond'),R(220,245,100,'frond'),R(70,175,110,'frond')],
   coins:[[550,340],[410,270],[270,200],[125,130],[700,410]]},
 '1,1':{name:'Bilge Rat Jungle',bg:'jungle',plats:[R(0,420,800,'grass'),R(600,330,130,'rock')],coins:[[150,380],[480,330],[665,240],[760,380]],
   rats:[{x:500,min:380,max:770,v:1.3}]},
 '1,0':{name:'The Old Fort',bg:'fort',plats:[R(0,380,800,'stone'),R(80,305,110,'stone')],coins:[[135,265],[420,330],[740,330]]},
 '0,1':{name:'Pitch-Black Cave',bg:'cave',dark:true,plats:[R(0,420,330,'rock'),R(430,420,370,'rock'),R(50,320,150,'rock')],
   hazards:[[330,440,100,40,'spikes']],coins:[[380,340],[250,380],[700,380],[120,280]]},
 '3,1':{name:'The Rickety Pier',bg:'pier',plats:[R(0,400,340,'wood'),R(540,400,260,'wood')],hazards:[[0,452,800,40,'water']],
   coins:[[400,300],[440,300],[480,300],[700,360]]},
 '4,1':{name:"Sal's Smuggler Tavern",bg:'tavern',plats:[floor('deck'),R(60,345,160,'shelf'),R(300,270,120,'shelf'),R(485,245,90,'shelf'),R(620,220,140,'shelf')],
   coins:[[130,305],[690,180],[360,230]]},
 '5,1':{name:"Ironclad's Flagship",bg:'deck',plats:[floor('deck'),R(100,355,130,'wood'),R(285,290,130,'wood'),R(415,220,120,'wood'),R(560,345,110,'wood')],
   coins:[[210,313],[440,180],[615,303],[60,380]],rats:[{x:420,min:120,max:760,v:1.6}]},
 '6,1':{name:"The Admiral's Cabin",bg:'cabin',plats:[floor('deck'),R(90,345,120,'shelf')],coins:[[150,305],[300,380]]},
 cliff:{name:'Gullwatch Path',bg:'cliff',plats:[floor('grass'),R(245,345,145,'rock'),R(455,280,115,'rock')],coins:[[180,375],[330,302],[510,237],[660,374]]},
 point:{name:'Windlass Point',bg:'cliff',plats:[floor('grass'),R(260,350,160,'rock'),R(490,280,105,'rock')],coins:[[155,378],[375,311],[543,244]]},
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
 brig:{name:'The Lower Brig',bg:'hold',plats:[floor('deck'),R(175,350,135,'shelf')],coins:[[240,302],[570,375],[700,375]]}
};
const LINKS=[
 ['slag','0,1'],['crater','slag'],['0,1','1,1',()=>flags.gate],['1,1','2,1'],['2,1','3,1'],['3,1','4,1'],
 ['4,1','cliff'],['cliff','point'],['point','keeper'],['keeper','lamp'],['wreck','salvage',()=>flags.hatch],
 ['tide','pearl'],['5,1','quarter'],['stores','brig']
];
const DOORS=[
 ['point',280,'wreck',100,'Wreck steps'],
 ['salvage',700,'tide',100,'Dive passage',()=>flags.air,'I need a diving helmet before I go under.'],
 ['quarter',720,'stores',525,'Below decks'],
 ['brig',525,'6,1',100,"Admiral’s cabin",()=>flags.crew,"I won't leave the crew in irons."],
 ['5,1',65,'1,0',440,"Bill’s skiff",()=>flags.sailed,"Bill hasn't brought the skiff in yet."]
];
const TOTAL_COINS=Object.values(ROOMS).reduce((a,r)=>a+(r.coins||[]).length,0);
let items=[{id:'plank',room:'2,1',x:130,y:420},{id:'key',room:'2,0',x:125,y:175},{id:'rope',room:'1,1',x:690,y:330},
 {id:'bucket',room:'3,1',x:720,y:400},{id:'powder',room:'0,1',x:110,y:320},
 {id:'crowbar',room:'point',x:160,y:420},{id:'helmet',room:'salvage',x:490,y:275},
 {id:'pearl',room:'pearl',x:655,y:420},{id:'ember',room:'crater',x:515,y:280}];
const NPCS={
 '2,1':[{id:'bill',name:'Barnacle Bill',x:260,y:420}],
 '4,1':[{id:'sal',name:'Sal',x:520,y:420}],
 '0,1':[{id:'wick',name:'Wick',x:640,y:420}],
 keeper:[{id:'bill',name:'Barnacle Bill',x:550,y:420}],
 brig:[{id:'bill',name:'the crew',x:665,y:420,crew:true},{id:'sal',name:'the crew',x:735,y:420,crew:true}],
 '6,1':[{id:'admiral',name:'Admiral Ironclad',x:690,y:420}]
};
const LADDER={x:300,w:34};
function roomWalls(key){
  const w=[];if(key==='1,1'&&!flags.gate)w.push([0,0,26,420]);
  if(key==='6,1'&&!flags.defused)w.push([640,0,160,420]);
  if(key==='brig'&&!flags.crew)w.push([620,0,20,420]);
  return w;
}
function roomPlats(key){
  const r=ROOMS[key],p=r.plats.slice();
  if(key==='3,1'&&flags.bridge)p.push(R(330,400,220,'plank'));
  if(key==='slag'&&flags.cooled)p.push(R(258,420,284,'rock'));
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
const USES=[
 {item:'plank',room:'3,1',x0:240,x1:345,fn:()=>{flags.bridge=true;say('rusty',"I wedge the plank across the gap. Sturdy enough for a cannonball... I hope.");}},
 {item:'bucket',room:'4,1',x0:430,x1:610,fn:()=>{G.inv.push('grog');flags.grogGiven=true;say('sal',"A bucket! Lovely. Hold it under me tap, dearie... There. Me strongest grog. Strong enough to drown a powder magazine, that is.");}},
 {item:'key',room:'1,1',x0:0,x1:110,fn:()=>{flags.gate=true;SFX.ok();say('rusty',"The key grinds round and the old cave gate creaks open.");}},
 {item:'rope',room:'1,1',x0:240,x1:360,fn:()=>{flags.ladder=true;say('rusty',"I lob the rope over the big branch and knot it into a ladder. Up I go!");}},
 {item:'powder',room:'1,0',x0:470,x1:720,fn:()=>{flags.loaded=true;say('rusty',"I tip the gunpowder down the barrel. This old cannon is loaded... and it's still missing a cannonball. Hmm.");}},
 {item:'grog',room:'6,1',x0:420,x1:660,fn:defuse},
 {item:'crowbar',room:'wreck',x0:675,x1:800,fn:()=>{flags.hatch=true;say('rusty',"The hatch is loose! The old salvage hold lies beyond.");}},
 {item:'helmet',room:'salvage',x0:640,x1:760,fn:()=>{flags.air=true;say('rusty',"Helmet sealed. Now I can breathe in the drowned gallery.");}},
 {item:'pearl',room:'4,1',x0:430,x1:610,fn:()=>{flags.trade=true;G.inv.push('springBucket');say('sal',"A moon pearl! I'll trade ye this tin pail. Fill it at the spring on Gullwatch Path. Seawater won't set the island slag like springwater does.");}},
 {item:'springBucket',room:'cliff',x0:115,x1:220,fn:()=>{G.inv.push('water');say('rusty',"Cold as the deep! That ought to put the slag out.");}},
 {item:'water',room:'slag',x0:535,x1:640,fn:()=>{flags.cooled=true;say('rusty',"HSSS! The slag's set into solid rock. I can cross to Cinder Crown.");}},
 {item:'ember',room:'lamp',x0:520,x1:650,fn:()=>{flags.beacon=true;G.inv.push('token');say('bill',"That's the signal! I'll follow in the skiff. Take my brass token: it'll open Ironclad's locker. I nicked the matching stamp years ago.");}},
 {item:'token',room:'stores',x0:575,x1:690,fn:()=>{flags.locker=true;G.inv.push('cellKey');say('rusty',"The stamp fits. Here's the key to the brig!");}},
 {item:'cellKey',room:'brig',x0:530,x1:610,fn:()=>{flags.crew=true;say('sal',"Rusty! Ironclad snatched us off the dock after you left. We'll get the others to Bill's skiff. Get our treasure back!");}}
];

// ---------- state ----------
const G={mode:'title',room:'2,1',coins:0,taken:{},lives:5,inv:[],t:0,dialog:[],menu:null,shake:0,cut:null,parts:[],balls:[],ballT:0};
const P={x:400,y:420,vx:0,vy:0,ground:true,face:1,climb:false,anim:'idle',fr:0,ft:0,dead:0,inv:0,act:0,actCb:null,safe:null,flying:false,coyote:0,buffer:0,jumpKey:null};
const wickC={x:0,y:0};
function rooms(){return ROOMS[G.room];}
function say(who,text){G.dialog.push({who,text});}
function defuse(){
  flags.defused=true;SFX.boom();G.shake=30;G.balls=[];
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
  if(!flags.loaded)return "That fort cannon could reach the Admiral's flagship... if it had powder. Smugglers kept kegs in the cave.";
  if(!flags.air)return "Follow the coast east of Sal's. The Kestrel carried a diving helmet. A crowbar should open her salvage hatch.";
  if(!flags.trade)return "Look for a moon pearl in the drowned gallery. Sal's been after one for years.";
  if(!flags.cooled)return "Fill Sal's tin pail at Gullwatch Path. The cave's west tunnel leads to a river of slag that needs cooling.";
  if(!flags.beacon)return "There's always a hot ember at Cinder Crown. Take one to the beacon room to light the signal.";
  if(!flags.sailed)return "The beacon's lit. Climb into the fort cannon and I'll follow in the skiff. Bring the token and that grog!";
  return "Use my token in the Purser's Hold below decks. It opens the locker with the brig key.";
}
function talk(n){
  if(n.crew){say(n.id,"We'll get everybody to the skiff. Ironclad's still got our chest in the cabin!");return;}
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
    if(!flags.wick)say('wick',"W-who's there? I'm Wick. My flame blew out and it's so dark... could you... light me?");
    else say('wick',"I'll stick right by you, Rusty. No more stumbling around in the dark!");
  }else if(n.id==='admiral'){
    if(!flags.defused)say('admiral',"A cannonball with an eyepatch? Ha! One more step and I'll blast you to gravel!");
    else say('admiral',"Hic... my powder... soggy...");
  }
}
function lightWick(){
  P.act=50;P.actCb=()=>{flags.wick=true;SFX.ok();NPCS['0,1']=[];wickC.x=P.x-40;wickC.y=P.y-60;
    say('wick',"I'm LIT! Oh, thank you! I'll come with you and light the way.");};SFX.fuse();
}
function fireCannon(){
  if(!flags.beacon){say('rusty',"The cannon's ready, but Bill can't follow until I light the lighthouse.");return;}
  G.mode='cut';G.cut={t:0};P.x=560;P.y=380;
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
  for(const n of NPCS[G.room]||[]){if(near(n.x,90)&&Math.abs(P.y-n.y)<50){
    if(n.id==='wick'&&!flags.wick)o.push({t:'Light Wick with your fuse',f:lightWick});
    o.push({t:'Talk to '+n.name,f:()=>talk(n)});}}
  if(G.room==='1,0'&&flags.loaded&&near(560,110))o.push({t:'Climb into the cannon',f:fireCannon});
  for(const d of doorsAt(G.room))if(near(d.x,56)&&Math.abs(P.y-rooms().plats[0].y)<36)o.push({t:d.label,f:()=>useDoor(d)});
  for(const it of items)if(it.room===G.room&&near(it.x,45)&&Math.abs(P.y-it.y)<60)o.push({t:'Pick up '+ITEMS[it.id].name,f:()=>{
    if(G.inv.length>=3){say('rusty',"My arms are full! I can only carry three things. Drop something first.");return;}
    items.splice(items.indexOf(it),1);G.inv.push(it.id);SFX.pick();}});
  for(const id of G.inv)o.push({t:'Use / drop '+ITEMS[id].name,f:()=>useItem(id)});
  if(!o.length){say('rusty',"Nothing here to do, and nothing in my pockets.");return;}
  G.menu={opts:o,sel:0};G.mode='menu';
}
function useItem(id){
  const u=USES.find(u=>u.item===id&&u.room===G.room&&P.x>=u.x0&&P.x<=u.x1);
  G.inv.splice(G.inv.indexOf(id),1);
  if(u){if(id!=='bucket')SFX.ok();u.fn();}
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
  const s=P.safe||{room:'2,1',x:400,y:420};G.room=s.room;P.x=s.x;P.y=s.y;P.vx=P.vy=0;P.ground=true;P.inv=120;
  P.coyote=P.buffer=0;P.jumpKey=null;P.somer=P.flying=false;setAnim('idle');enterRoom();
}
function enterRoom(){
  G.balls=[];G.ballT=60;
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
  if(P.x<0||P.x>W){
    const left=P.x<0,link=LINKS.find(l=>l[left?1:0]===G.room);
    if(link&&(!link[2]||link[2]())){
      G.room=link[left?0:1];P.x+=left?W:-W;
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
function updateEnemies(){
  const r=rooms();
  for(const rat of r.rats||[]){rat.x+=rat.v;if(rat.x<rat.min||rat.x>rat.max){rat.v=-rat.v;rat.x+=rat.v;}
    if(!P.dead&&playerHit(rat.x-11,380,22,37))die();}
  for(const h of roomHazards(G.room))if(playerHit(h[0]+4,h[1]+4,h[2]-8,h[3]-4))die();
  if(G.room==='6,1'&&!flags.defused&&G.mode==='play'){
    if(--G.ballT<=0){G.ballT=150+Math.random()*60;G.balls.push({x:630,y:410,vx:-3.4});snd(80,0.25,'sawtooth',50,0.12);G.shake=6;
      for(let i=0;i<8;i++)G.parts.push({x:640,y:380,vx:-Math.random()*2,vy:-Math.random()*1.5,l:40,c:'#999'});}
    for(const b of G.balls){b.x+=b.vx;if(playerHit(b.x-8,b.y-8,16,16))die();}
    G.balls=G.balls.filter(b=>b.x>-20);
  }
  if(G.room==='6,1'&&flags.defused&&!P.dead&&Math.abs(P.x-470)<40&&P.ground){G.mode='ending';G.scene=0;SFX.ok();}
  const cs=r.coins||[];
  cs.forEach((c,i)=>{const id=G.room+':'+i;if(!G.taken[id]&&Math.abs(P.x-c[0])<22&&Math.abs(P.y-25-c[1])<34){G.taken[id]=1;G.coins++;SFX.coin();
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
    if(!flags.gate){cx.fillStyle='#4a3420';cx.fillRect(0,250,26,170);cx.strokeStyle='#222';cx.lineWidth=3;for(let y=260;y<420;y+=20){cx.beginPath();cx.moveTo(0,y);cx.lineTo(26,y);cx.stroke();}
      cx.fillStyle='#c9a13a';cx.fillRect(16,330,8,12);}
    cx.fillStyle='#151515';cx.fillRect(0,240,8,180);
  }else if(b==='fort'){
    cx.fillStyle=grad(0,H,['#0d1838','#3a3f6a']);cx.fillRect(0,0,W,H);
    cx.fillStyle='#fff';for(let i=0;i<50;i++){cx.globalAlpha=0.4+0.6*Math.abs(Math.sin(i*7+t*0.02));cx.fillRect((i*131)%800,(i*57)%250,2,2);}cx.globalAlpha=1;
    cx.fillStyle='#f4ecc0';cx.beginPath();cx.arc(650,80,28,0,7);cx.fill();
    cx.fillStyle='#6d6a66';cx.fillRect(0,300,800,80);for(let x=0;x<800;x+=60)cx.fillRect(x,270,36,30);
    cx.strokeStyle='#4a4744';cx.lineWidth=2;for(let y=300;y<380;y+=20)for(let x=(y/20%2)*30;x<800;x+=60)cx.strokeRect(x,y,60,20);
    // cannon
    cx.save();cx.translate(560,350);cx.rotate(-0.35);cx.fillStyle='#2a2a2e';cx.fillRect(-20,-22,130,44);cx.fillStyle='#1a1a1e';cx.beginPath();cx.ellipse(110,0,8,22,0,0,7);cx.fill();
    cx.fillStyle='#3a3a40';cx.fillRect(10,-24,10,48);cx.fillRect(60,-24,10,48);cx.restore();
    cx.fillStyle='#6b4520';cx.fillRect(510,350,90,26);cx.fillStyle='#333';cx.beginPath();cx.arc(525,378,14,0,7);cx.arc(585,378,14,0,7);cx.fill();
    if(flags.loaded){cx.fillStyle='#ffcf5a';cx.font='bold 12px monospace';cx.fillText('LOADED',530,300);}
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
      cx.fillStyle='#8ab0d0';cx.fillRect(340,80,120,80);cx.strokeStyle='#2a1a10';cx.lineWidth=6;cx.strokeRect(340,80,120,80);cx.beginPath();cx.moveTo(400,80);cx.lineTo(400,160);cx.moveTo(340,120);cx.lineTo(460,120);cx.stroke();
      // chest
      cx.fillStyle='#7a4a1e';cx.fillRect(440,380,60,40);cx.fillStyle='#c9a13a';cx.fillRect(440,392,60,5);cx.fillRect(466,392,8,14);
      if(flags.defused){cx.fillStyle='#ffd84a';for(let i=0;i<6;i++){cx.beginPath();cx.arc(448+i*9,378-Math.abs(Math.sin(t*0.05+i))*4,5,0,7);cx.fill();}
        cx.fillStyle='#fff';cx.font='bold 13px monospace';cx.textAlign='center';cx.fillText('TREASURE!',470,350);cx.textAlign='left';}}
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
  for(const p of roomPlats(G.room)){
    if(painted&&p.y>=380&&p.t!=='plank'&&rooms().bg!=='sky'&&rooms().bg!=='pier'){
      cx.fillStyle='rgba(22,19,19,0.42)';cx.fillRect(p.x,p.y+2,p.w,6);
      cx.fillStyle='rgba(238,219,171,0.48)';cx.fillRect(p.x,p.y,p.w,2);continue;
    }
    const t=p.t,h=t==='sand'||t==='grass'||t==='rock'&&p.y>=400||t==='deck'||t==='stone'&&p.w>=800?H-p.y:t==='frond'?10:14;
    if(t==='sand'){cx.fillStyle='#e8cf8f';cx.fillRect(p.x,p.y,p.w,h);cx.fillStyle='#d4b670';for(let x=p.x;x<p.x+p.w;x+=23)cx.fillRect(x,p.y+10+(x%3)*8,6,3);}
    else if(t==='grass'){cx.fillStyle='#5a3e22';cx.fillRect(p.x,p.y,p.w,h);cx.fillStyle='#4f9a3a';cx.fillRect(p.x,p.y,p.w,10);}
    else if(t==='rock'){cx.fillStyle='#5a5048';cx.fillRect(p.x,p.y,p.w,h);cx.fillStyle='#7a6e62';cx.fillRect(p.x,p.y,p.w,5);}
    else if(t==='stone'){cx.fillStyle='#8a8680';cx.fillRect(p.x,p.y,p.w,h);cx.strokeStyle='#5a5650';cx.lineWidth=2;for(let x=p.x;x<p.x+p.w;x+=40)cx.strokeRect(x,p.y,40,Math.min(h,20));}
    else if(t==='frond'){
      cx.fillStyle='#29452b';cx.beginPath();cx.ellipse(p.x+p.w/2,p.y+4,p.w/2+4,8,0,0,7);cx.fill();
      cx.fillStyle='#4c863f';cx.beginPath();cx.ellipse(p.x+p.w/2,p.y+2,p.w/2,5,0,0,7);cx.fill();
      cx.strokeStyle='#85965a';cx.lineWidth=1;cx.beginPath();cx.moveTo(p.x+7,p.y+1);cx.lineTo(p.x+p.w-7,p.y+1);cx.stroke();
    }
    else if(t==='deck'){cx.fillStyle='#8a5e34';cx.fillRect(p.x,p.y,p.w,h);cx.strokeStyle='#5b3b20';for(let x=p.x;x<p.x+p.w;x+=60){cx.beginPath();cx.moveTo(x,p.y);cx.lineTo(x,H);cx.stroke();}}
    else{cx.fillStyle=t==='plank'?'#b8844c':t==='shelf'?'#7a4e2a':'#9a6a3c';cx.fillRect(p.x,p.y,p.w,12);cx.fillStyle='rgba(0,0,0,0.3)';cx.fillRect(p.x,p.y+10,p.w,3);
      cx.strokeStyle='#4a2c14';cx.lineWidth=1;for(let x=p.x+30;x<p.x+p.w;x+=30){cx.beginPath();cx.moveTo(x,p.y);cx.lineTo(x,p.y+12);cx.stroke();}}
    if(t!=='frond'){
      cx.fillStyle='rgba(251,224,161,0.45)';cx.fillRect(p.x,p.y,p.w,2);
    }
  }
  for(const h of roomHazards(G.room)){
    if(h[4]==='spikes'){cx.fillStyle='#0c0a08';cx.fillRect(h[0],h[1]-20,h[2],60);cx.fillStyle='#9a9a9a';for(let x=h[0];x<h[0]+h[2];x+=14){cx.beginPath();cx.moveTo(x,H);cx.lineTo(x+7,h[1]);cx.lineTo(x+14,H);cx.fill();}}
    if(h[4]==='water'){cx.fillStyle='rgba(30,90,140,0.85)';cx.fillRect(h[0],h[1],h[2],H-h[1]);cx.fillStyle='rgba(255,255,255,0.4)';for(let x=0;x<800;x+=30)cx.fillRect(x+(G.t%30),h[1]+2,14,2);}
    if(h[4]==='lava'){
      cx.fillStyle=grad(420,H,['#ffcf56','#cb4b23','#7f251e']);cx.fillRect(h[0],420,h[2],60);
      cx.fillStyle='#ffef81';for(let x=h[0]+12;x<h[0]+h[2]-12;x+=25)cx.fillRect(x,427+Math.sin(G.t*0.08+x)*4,12,2);
    }
  }
  const l=ladderRect(G.room);
  if(l){cx.strokeStyle='#c2a060';cx.lineWidth=4;cx.beginPath();cx.moveTo(l.x+4,l.y);cx.lineTo(l.x+4,l.y+l.h);cx.moveTo(l.x+l.w-4,l.y);cx.lineTo(l.x+l.w-4,l.y+l.h);cx.stroke();
    cx.lineWidth=3;for(let y=l.y+10;y<l.y+l.h;y+=18){cx.beginPath();cx.moveTo(l.x+4,y);cx.lineTo(l.x+l.w-4,y);cx.stroke();}}
}
function sign(text,x,y,color='#ffe4a6'){
  cx.font='bold 12px monospace';cx.textAlign='center';
  const w=cx.measureText(text).width+18;x=Math.max(w/2+4,Math.min(W-w/2-4,x));
  cx.fillStyle='rgba(21,15,16,0.84)';cx.fillRect(x-w/2,y-14,w,21);
  cx.fillStyle=color;cx.fillText(text,x,y);cx.textAlign='left';
}
function drawChest(x,y,open){
  cx.fillStyle='#211810';cx.fillRect(x-32,y-39,64,39);cx.fillStyle='#79502b';cx.fillRect(x-29,y-36,58,33);
  cx.fillStyle='#d2a34f';cx.fillRect(x-29,y-27,58,4);cx.fillRect(x-5,y-27,10,11);
  if(open){cx.fillStyle='#ffdb64';for(let i=0;i<6;i++){cx.beginPath();cx.arc(x-22+i*9,y-38-Math.abs(Math.sin(G.t*0.05+i))*4,5,0,7);cx.fill();}}
}
function drawFixtures(){
  const key=G.room,t=G.t;
  if(key==='1,0'&&paintedBG(key)){
    cx.fillStyle='#372b26';cx.fillRect(518,351,82,26);
    cx.fillStyle='#231f24';for(const x of [528,590]){cx.beginPath();cx.arc(x,367,13,0,7);cx.fill();}
    cx.save();cx.translate(560,342);cx.rotate(-0.33);cx.fillStyle='#36353a';cx.fillRect(-29,-18,125,34);cx.fillStyle='#727278';cx.fillRect(8,-19,8,36);cx.fillRect(63,-19,8,36);cx.restore();
    if(flags.loaded)sign('CANNON LOADED',560,292);
  }
  if(key==='6,1'){drawChest(470,420,flags.defused);if(flags.defused)sign('CREW TREASURE',470,357);}
  if(key==='cliff'){
    cx.fillStyle='#9edfff';cx.fillRect(159,387,9,25);cx.fillStyle='#4eb8db';cx.fillRect(141,409,58,11);
    sign('FRESH SPRING',170,374);
  }
  if(key==='wreck'&&!flags.hatch){
    cx.fillStyle='#38271f';cx.fillRect(754,329,46,91);
    cx.fillStyle='#815538';for(let x=757;x<W;x+=13)cx.fillRect(x,332,9,86);
    cx.fillStyle='#3e4548';cx.fillRect(754,349,46,7);cx.fillRect(754,395,46,7);
    sign('JAMMED HATCH',702,321);
  }
  if(key==='slag'&&!flags.cooled)sign('MOLTEN SLAG',580,362);
  if(key==='lamp'){
    if(flags.beacon){const g=cx.createRadialGradient(380,82,12,380,82,185);g.addColorStop(0,'rgba(255,222,137,0.82)');g.addColorStop(1,'rgba(255,172,66,0)');cx.fillStyle=g;cx.fillRect(190,0,380,267);}
    cx.fillStyle='#b6823d';cx.fillRect(576,373,22,47);cx.fillStyle=flags.beacon?'#ffde77':'#33242a';cx.fillRect(570,362,34,14);
    sign(flags.beacon?'BEACON LIT':'LAMP IGNITER',588,345);
  }
  if(key==='stores'){drawChest(633,420,flags.locker);sign('PURSER’S LOCKER',633,363);}
  if(key==='brig'&&!flags.crew){cx.fillStyle='#36424b';for(let x=620;x<655;x+=12)cx.fillRect(x,295,5,125);sign('LOCKED BRIG',577,348);}
  for(const d of doorsAt(key)){
    const y=rooms().plats[0].y;
    sign((Math.abs(P.x-d.x)<56&&P.ground?'[E] ':'')+d.label,d.x,y-(key==='stores'||key==='brig'?112:58));
  }
  for(const [a,b,allowed] of LINKS){
    if(allowed&&!allowed())continue;
    if(key===a)sign('›',W-20,rooms().plats[0].y-24);
    if(key===b)sign('‹',20,rooms().plats[0].y-24);
  }
}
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
  const t=G.t;drawBG(t);drawPlats();drawFixtures();
  for(const it of items)if(it.room===G.room)drawItem(it.id,it.x,it.y);
  (rooms().coins||[]).forEach((c,i)=>{if(G.taken[G.room+':'+i])return;const s=Math.abs(Math.cos(t*0.06+i));
    cx.fillStyle='#b8860b';cx.beginPath();cx.ellipse(c[0],c[1],9*s+1,9,0,0,7);cx.fill();cx.fillStyle='#ffd84a';cx.beginPath();cx.ellipse(c[0],c[1],7*s+0.5,7,0,0,7);cx.fill();});
  for(const n of NPCS[G.room]||[]){
    if(n.id==='admiral'&&flags.defused){cx.save();cx.translate(n.x,n.y);cx.rotate(0.25);cx.globalAlpha=0.85;drawImgFeet(IMG.admiral,0,0,false);cx.restore();
      cx.fillStyle='#7cc23a';cx.beginPath();cx.arc(n.x-30,n.y-110+Math.sin(t*0.1)*4,4,0,7);cx.fill();continue;}
    let bob=n.id==='wick'?Math.sin(t*0.05)*1:0;
    drawImgFeet(IMG[n.id],n.x,n.y+bob,n.id==='bill'||n.id==='sal'?P.x>n.x:false);
    if(n.id==='wick'&&!flags.wick){cx.fillStyle='rgba(0,0,0,0.45)';cx.fillRect(n.x-15,n.y-40,30,24);}
    if(Math.abs(P.x-n.x)<90&&Math.abs(P.y-n.y)<50&&G.mode==='play'){cx.fillStyle='#fff';cx.font='bold 11px monospace';cx.textAlign='center';cx.fillText('[E]',n.x,n.y-IMG[n.id].height-6);cx.textAlign='left';}
  }
  for(const rat of rooms().rats||[])drawImgFeet(IMG.rat,rat.x,420+Math.abs(Math.sin(t*0.2))*-2,rat.v>0);
  for(const b of G.balls){cx.fillStyle='#222';cx.beginPath();cx.arc(b.x,b.y,10,0,7);cx.fill();cx.fillStyle='#666';cx.beginPath();cx.arc(b.x-3,b.y-3,3,0,7);cx.fill();}
  // player
  if(G.mode!=='cut'||G.cut.t>=60){
    if(P.dead){const f=P.dead<20?1:P.dead<55?2:P.dead<90?3:4;drawRusty(P.x,P.y,'act',f,P.face<0);}
    else if(!(P.inv>0&&Math.floor(P.inv/5)%2)){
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
  cx.fillStyle='#9a8660';cx.font='11px monospace';cx.fillText('Arrows move · Space jump',618,H+30);cx.fillText('E act / use · M mute',618,H+48);
}
function wrap(text,maxW){const words=text.split(' '),lines=[];let l='';for(const w of words){const t=l?l+' '+w:w;if(cx.measureText(t).width>maxW){lines.push(l);l=w;}else l=t;}if(l)lines.push(l);return lines;}
const NAMES={rusty:'Rusty',bill:'Barnacle Bill',sal:'Sal',wick:'Wick',admiral:'Admiral Ironclad'};
function drawDialog(){
  const d=G.dialog[0];const bx=40,by=300,bw=720,bh=160;
  cx.fillStyle='rgba(20,10,4,0.92)';cx.fillRect(bx,by,bw,bh);cx.strokeStyle='#ffd84a';cx.lineWidth=4;cx.strokeRect(bx,by,bw,bh);
  cx.strokeStyle='#c0392b';cx.lineWidth=2;cx.strokeRect(bx+6,by+6,bw-12,bh-12);
  cx.save();cx.beginPath();cx.rect(bx+12,by+12,110,bh-24);cx.clip();
  if(d.who==='rusty')drawRusty(bx+67,by+bh-22,'idle',0,false);else{const im=IMG[d.who];const s=Math.min(1,(bh-30)/im.height);cx.save();cx.translate(bx+67,by+bh-14);cx.scale(s,s);cx.drawImage(im,-im.width/2,-im.height);cx.restore();}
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
  if(Math.floor(G.t/30)%2)center('Press SPACE or tap to set sail',460,22,'#fff');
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
function drawStory(ending){
  const t=G.scene,card=INTRO[Math.floor(t/SCENE_TICKS)],i=Math.floor(t/SCENE_TICKS),p=(t%SCENE_TICKS)/SCENE_TICKS;
  drawBG(t,ending?'5,1':card.room);
  const shade=grad(0,H,['rgba(12,10,22,0.83)','rgba(12,10,22,0.05)','rgba(12,10,22,0.52)']);
  cx.fillStyle=shade;cx.fillRect(0,0,W,H);
  if(ending){
    drawImgFeet(IMG.sal,214,425,false);drawImgFeet(IMG.bill,332,425,false);
    drawRusty(478,425,'idle',Math.floor(t/14)%4,true);
    drawImgFeet(IMG.wick,548,370+Math.sin(t*0.1)*5,true);drawChest(623,425,true);
    center('THE CREW SAILS AGAIN',79,34,'#ffd88c');
    cx.save();cx.beginPath();cx.rect(0,111,W,176);cx.clip();
    const lines=["The beacon brought Bill's skiff through the reef.","The crew made it out together.","Ironclad’s cannons never fired again.","And the Cannonball Crew?","They sailed home with their treasure —","and one very good story to tell."];
    lines.forEach((line,j)=>center(line,279+j*47-t*0.63,21,'#fff0cc'));cx.restore();
  }else{
    center(card.title,82,34,'#ffd88c');
    if(i===0){
      drawChest(460+p*130,422,false);drawImgFeet(IMG.admiral,533+p*130,421+Math.sin(p*18)*3,false);
      drawImgFeet(IMG.rat,375-p*150,423,true);drawImgFeet(IMG.bill,250-p*105,421,true);
    }else if(i===1){
      drawRusty(65+p*690,430-265*Math.sin(p*Math.PI),'jump',1+Math.floor(t/6)%4,false,p*22);
    }else{
      drawImgFeet(IMG.bill,314,421,false);drawRusty(148+Math.min(1,p*2)*90,421,p<0.5?'walk':'idle',Math.floor(t/10)%(p<0.5?6:4),false);
    }
    cx.fillStyle='rgba(18,12,14,0.88)';cx.fillRect(60,435,680,68);
    cx.font='20px Georgia,serif';wrap(card.line,620).forEach((line,j)=>center(line,462+j*23,19,'#fff0cc'));
  }
  cx.fillStyle='#1b120a';cx.fillRect(0,515,W,45);
  cx.fillStyle='#ce9f57';cx.fillRect(0,515,W*(ending?t/ENDING_TICKS:t/(SCENE_TICKS*INTRO.length)),2);
  center(ending?'SPACE / E / Esc / tap to continue':'SPACE / E / Esc / tap to skip',544,13,'#f6ead0','monospace');
}
function startPlay(){
  G.mode='play';
  say('rusty',"First, find Bill. Then we get our crew back. Arrows walk, hold SPACE for a higher jump, and press E to talk, pick up or use items.");
}
function updateCut(){
  const c=G.cut;c.t++;
  if(c.t===1){say('rusty',"Right then. In I go, fuse first... Three... two...");}
  if(c.t===30){SFX.boom();G.shake=35;for(let i=0;i<40;i++)G.parts.push({x:660,y:300,vx:Math.random()*4,vy:-Math.random()*3,l:60,c:i%2?'#ffb030':'#888'});}
  if(c.t===60){flags.sailed=true;G.room='5,1';P.x=10;P.y=200;P.vx=5.5;P.vy=-5;P.ground=false;P.flying=true;P.somer=true;
    P.coyote=P.buffer=0;P.jumpRising=false;P.safe={room:'5,1',x:30,y:420};enterRoom();G.mode='play';
    say('rusty',"WHEEEEEE— oof! I'm aboard Ironclad's flagship!");}
}

// ---------- main loop ----------
function reset(){location.reload();}
function step(){
  G.t++;
  if(G.shake>0)G.shake--;
  if(pressed.M){window.MUTE=!window.MUTE;}
  if(G.dialog.length&&G.mode!=='title'){
    if(pressed.A||pressed.J||pressed.X){G.dialog.shift();SFX.talk();}
  }else if(G.mode==='title'){if(pressed.A||pressed.J){G.mode='intro';G.scene=0;SFX.ok();}}
  else if(G.mode==='intro'||G.mode==='ending'){
    const ending=G.mode==='ending',duration=ending?ENDING_TICKS:SCENE_TICKS*INTRO.length;
    if(++G.scene>=duration||pressed.A||pressed.J||pressed.X){if(ending)G.mode='win';else startPlay();}
  }
  else if(G.mode==='menu'){
    const m=G.menu;if(pressed.U)m.sel=(m.sel+m.opts.length-1)%m.opts.length;if(pressed.D)m.sel=(m.sel+1)%m.opts.length;
    if(pressed.X)G.mode='play';else if(pressed.A||pressed.J){G.mode='play';m.opts[m.sel].f();}
  }else if(G.mode==='play'){
    if(pressed.A&&!P.dead&&!P.act)openMenu();
    else{updatePlayer();animStep();updateEnemies();}
  }else if(G.mode==='cut'){updateCut();updateEnemies();}
  else if(G.mode==='win'||G.mode==='over'){if((pressed.A||pressed.J)&&G.t>30)reset();}
  pressed={};
}
function render(){
  cx.fillStyle='#100c0c';cx.fillRect(0,0,W,H+HUD);
  cx.save();
  if(G.shake>0&&G.mode!=='ending'&&G.mode!=='win')cx.translate((Math.random()-.5)*G.shake*0.6,(Math.random()-.5)*G.shake*0.6);
  if(G.mode==='title')drawTitle();
  else if(G.mode==='intro'||G.mode==='ending')drawStory(G.mode==='ending');
  else if(G.mode==='win'||G.mode==='over')drawEnd(G.mode==='win');
  else{drawWorld();drawHUD();if(G.mode==='menu')drawMenu();}
  if(G.dialog.length&&G.mode!=='title')drawDialog();
  cx.restore();
}
const _snd=snd;
let acc=0,last=performance.now();
function loop(now){acc+=Math.min(100,now-last);last=now;while(acc>=1000/60){step();acc-=1000/60;}render();requestAnimationFrame(loop);}
requestAnimationFrame(loop);
window.__G=G;window.__P=P;window.__flags=flags;window.__items=items;
