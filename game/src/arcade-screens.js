// The poster, live HUD and scorecard frame the same orbital arena.
import {
  WIDTH, HEIGHT, INK, cutPanel, drawCourier, drawGold, drawSpikes,
  drawOrbitArena, drawSpaceBackdrop, line, orbitPoint,
} from './orbit-art.js';

const COVER = { x: 640, y: 445, rx: 417, ry: 168, objectScale: 1.10 };
const LIVE = { x: 640, y: 425, rx: 416, ry: 208, objectScale: 1.10 };
const RESULT = { x: 935, y: 433, rx: 244, ry: 140, objectScale: 0.77 };
const SANS = 'system-ui, "Arial", sans-serif';
const MONO = '"DejaVu Sans Mono", "Courier New", monospace';
const NUMBER = new Intl.NumberFormat('en-US');

function text(c, value, x, y, size, color, { weight = 700, face = SANS, align = 'left', fit } = {}) {
  c.fillStyle = color;
  c.font = weight + ' ' + size + 'px ' + face;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  if (fit) c.fillText(value,x,y,fit);
  else c.fillText(value,x,y);
}

function label(c, value, x, y, color = INK.muted, align = 'left', size = 17) {
  text(c,value,x,y,size,color,{ face: MONO, align });
}

function wordmark(c, value, x, y, size, width, inkTop, inkBottom) {
  c.save();
  c.translate(x,y);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = 'italic 950 ' + size + 'px ' + SANS;
  c.scale(width / c.measureText(value).width,1);
  c.lineJoin='round';
  c.shadowColor='#7351fc'; c.shadowBlur=32;
  c.lineWidth = 8;
  c.strokeStyle='#3e297a'; c.strokeText(value,2,7);
  c.shadowBlur=0;
  c.strokeStyle='#9778d8'; c.lineWidth = 2.1; c.strokeText(value,0,3);
  const shine = c.createLinearGradient(0,-size*0.72,0,4);
  shine.addColorStop(0,inkTop);
  shine.addColorStop(0.55,'#f0edff');
  shine.addColorStop(1,inkBottom);
  c.fillStyle=shine; c.fillText(value,0,0);
  c.lineWidth=0.9; c.strokeStyle='#fff8ffbb'; c.strokeText(value,0,0);
  c.restore();
}

function drawAction(c, x, y, width, caption, height = 59) {
  c.save();
  c.shadowColor = '#43ebd5'; c.shadowBlur = 15;
  cutPanel(c,x,y,width,height,12,'#142c36','#69ffe2',2.4);
  c.shadowBlur = 0;
  const keyWidth = Math.floor(width*0.34);
  cutPanel(c,x+8,y+7,keyWidth,height-14,7,'#78ffe2',null);
  label(c,'SPACE',x+8+keyWidth/2,y+height*0.66,'#0a2b36','center',23);
  text(c,caption,x+(width+keyWidth)/2+3,y+height*0.66,23,INK.white,{ align:'center', fit:width-keyWidth-23, weight:800 });
  c.restore();
}

function drawBorder(c) {
  c.strokeStyle='#6b7ea14d'; c.lineWidth=1; c.strokeRect(17.5,17.5,1245,765);
  for(const [x,y,sx,sy] of [[18,18,1,1],[1262,18,-1,1],[18,782,1,-1],[1262,782,-1,-1]]) {
    line(c,x,y,x+25*sx,y,'#a5bbdea2',2);
    line(c,x,y,x,y+17*sy,'#a5bbdea2',2);
  }
}

export function drawTitleScreen(c, round) {
  label(c,'ORBITAL ARCADE',52,58,INK.mint,'left',18);
  label(c,'60 SECOND SPRINT',1228,58,INK.mint,'right',18);
  line(c,52,73,377,73,'#566182');
  line(c,903,73,1228,73,'#566182');
  cutPanel(c,555,35,170,34,8,'#1c1939','#9276cf',1.15);
  label(c,'TWO ORBITS',640,58,'#dcc8ff','center',17);
  drawOrbitArena(c,COVER,round);
  wordmark(c,'RIFT',362,199,168,372,'#ffffff','#bba1ff');
  wordmark(c,'RELAY',835,199,168,509,'#ffffff','#64e8dc');
  line(c,208,222,1072,222,'#7474a680');
  line(c,607,222,673,222,INK.violet,2);
  text(c,'Swap orbits to grab gold and dodge spikes.',640,267,33,INK.white,{ align:'center', weight:700 });
  drawAction(c,472,671,336,'START');
  label(c,'OR TAP ANYWHERE',640,757,INK.muted,'center',16);
  label(c,'01 / INNER RAIL',53,742,INK.violet,'left',16);
  label(c,'02 / OUTER RAIL',1227,742,INK.mint,'right',16);
  line(c,53,754,223,754,'#58477c',2);
  line(c,1057,754,1227,754,'#355d70',2);
}

function drawScoreHud(c, round) {
  cutPanel(c,37,31,305,102,14,'#101327','#53587f',1.65);
  cutPanel(c,456,27,368,113,15,'#141329','#7880b6',1.65);
  cutPanel(c,938,31,305,102,14,'#101327','#53587f',1.65);
  label(c,'SCORE',61,61,INK.muted,'left',19);
  text(c,NUMBER.format(round.score),60,113,54,INK.white,{ weight:900, face:MONO, fit:252 });
  label(c,'TIME LEFT',640,56,INK.muted,'center',19);
  const seconds = Math.ceil(round.remaining);
  const clock = seconds === 60 ? '01:00' : '00:' + String(seconds).padStart(2,'0');
  text(c,clock,640,115,61,round.remaining <= 10 ? INK.red : INK.white,{ align:'center', weight:900, face:MONO });
  label(c,'PHASE  ' + String(round.phase).padStart(2,'0') + ' / 04',962,64,INK.muted,'left',19);
  text(c,['WARMUP','ACCEL','OVERRIDE','REDLINE'][round.phase-1],962,111,39,round.phase === 4 ? INK.red : INK.violet,{ weight:900, fit:249 });
  for(let i=0; i<4; i++) {
    const x = 39+i*303;
    const part = Math.max(0,Math.min(1,round.elapsed / 15-i));
    line(c,x,156,x+291,156,'#3d4168',5);
    if(part>0) line(c,x,156,x+291*part,156,i===3 ? INK.red : '#b593ff',5);
  }
}

function drawComboHud(c, round) {
  const lit = round.streak > 0;
  cutPanel(c,480,377,320,103,15,'#101227f5',lit ? '#8b6e49' : '#595d83',1.75);
  const x = 640;
  label(c,round.streak > 0 ? round.streak + ' IN A ROW' : 'COMBO',x,461,lit ? '#ffe7a5' : INK.muted,'center',23);
  text(c,'×' + round.multiplier,x,434,61,lit ? INK.gold : INK.white,{ align:'center',weight:900,face:MONO });
}

function drawCrossingReward(c, round) {
  const reward = round.reward;
  if (!reward) return;
  const age = round.elapsed-reward.born;
  if (age >= 0.61) return;
  const [x,y] = orbitPoint(LIVE,reward.angle,reward.lane);
  const tx = Math.max(161,Math.min(1119,x));
  const markerY = y + (y < LIVE.y ? -50 : 62) + (y < LIVE.y ? -1 : 1) * age * 16;
  const ty = Math.max(201, Math.min(680, markerY));
  const caption = reward.gold ? '+' + reward.points : 'STREAK LOST';
  c.save();
  c.globalAlpha = Math.min(1,(0.62-age)/0.19);
  const w = reward.gold ? 115 : 196;
  cutPanel(c,tx-w/2,ty-32,w,44,8,'#141329f0',reward.gold ? '#ffd878ac' : '#ff5872bd',1.75);
  text(c,caption,tx,ty,26,reward.gold ? INK.gold : INK.red,{ face:MONO,align:'center',weight:900 });
  c.restore();
}

function drawFlightLegend(c) {
  line(c,40,698,1240,698,'#5e6589',1.25);
  drawCourier(c,80,741,0,0.68);
  label(c,'YOU',113,750,INK.mint,'left',23);
  drawGold(c,260,741,17);
  label(c,'GRAB GOLD',291,750,INK.gold,'left',23);
  drawSpikes(c,502,741,16);
  label(c,'DODGE SPIKES',538,750,'#ff8499','left',23);
  drawAction(c,856,714,376,'SWAP  /  TAP',54);
}

export function drawPlayScreen(c, round) {
  drawScoreHud(c,round);
  drawOrbitArena(c,LIVE,round,0.67);
  drawComboHud(c,round);
  drawCrossingReward(c,round);
  drawFlightLegend(c);
}

function drawResultStats(c, round, best) {
  const items = [
    ['BEST SCORE',NUMBER.format(best),INK.gold],
    ['GOLD',String(round.clears),INK.white],
    ['BEST STREAK',String(round.bestStreak),INK.white],
  ];
  for (let i=0;i<items.length;i++) {
    const [name,value,color] = items[i];
    const x = 72+i*171;
    cutPanel(c,x,492,154,89,9,'#19172e','#5f527d',1.35);
    label(c,name,x+77,520,INK.muted,'center',18);
    text(c,value,x+77,563,38,color,{ face:MONO, weight:900, align:'center', fit:141 });
  }
}

export function drawGameOver(c, round, best, record) {
  drawOrbitArena(c,RESULT,round,1);
  label(c,'RIFT RELAY  /  FLIGHT DEBRIEF',52,60,INK.mint,'left',19);
  label(c,'00:00  /  TIME UP',1228,60,INK.violet,'right',19);
  line(c,51,77,1229,77,'#58577f',1.25);
  wordmark(c,'TIME UP',339,198,108,551,'#ffffff','#ac8cf3');
  cutPanel(c,51,229,562,388,24,'#100f23f5','#806ab0',2);
  label(c,'FINAL SCORE',74,280,INK.muted,'left',22);
  if (record) {
    cutPanel(c,363,249,222,43,8,'#463521','#d9a954',1.3);
    label(c,'NEW BEST',474,278,INK.gold,'center',19);
  }
  text(c,NUMBER.format(round.score),71,427,138,INK.gold,{ face:MONO, weight:900, fit:515 });
  line(c,73,463,586,463,'#5f527d',1.4);
  drawResultStats(c,round,best);
  drawAction(c,51,661,361,'PLAY AGAIN');
  label(c,'OR TAP',437,697,INK.muted,'left',19);
  label(c,'FLIGHT LOG / 60 SEC',935,632,INK.violet,'center',19);
  const seen = round.hits + round.clears;
  const rate = seen ? Math.round(round.clears / seen * 100) : 0;
  text(c,rate + '% GOLD CAPTURE',935,678,30,INK.white,{ weight:850, align:'center' });
  line(c,663,712,1207,712,'#645789',4);
  if(rate>0) line(c,663,712,663+544*rate/100,712,INK.mint,4);
}

function drawPauseOverlay(c) {
  c.fillStyle='#080a18ca'; c.fillRect(0,0,WIDTH,HEIGHT);
  cutPanel(c,352,262,576,270,24,'#16142c','#ac8cf3',2);
  text(c,'PAUSED',640,365,75,INK.white,{ align:'center',weight:900 });
  drawAction(c,470,416,340,'RESUME  /  TAP');
}

// Screenshot composition only. The live HUD and playfield keep their original layout.
function captureTitle(c,round) {
  for (const [x,top,low] of [[96,'NEON','ARCADE'],[1184,'60 SEC','SPRINT']]) {
    line(c,x-42,69,x+42,69,'#507490',2);
    label(c,top,x,103,INK.mint,'center',24);
    label(c,low,x,132,INK.mint,'center',24);
    line(c,x-42,149,x+42,149,'#507490',2);
  }
  wordmark(c,'RIFT',360,159,155,383,'#ffffff','#bba1ff');
  wordmark(c,'RELAY',838,159,155,512,'#ffffff','#64e8dc');
  drawOrbitArena(c,{capture:true,x:640,y:454,rx:439,ry:177,objectScale:1.24,shipScale:1.68},round);
  drawGold(c,167,222,21);
  text(c,'GRAB GOLD',211,234,34,INK.gold,{weight:900});
  text(c,'SWAP ORBITS',640,234,34,INK.mint,{weight:900,align:'center'});
  drawSpikes(c,851,222,21);
  text(c,'DODGE SPIKES',895,234,34,'#ff8499',{weight:900});
  cutPanel(c,362,686,556,72,15,'#10303a',INK.mint,2.8);
  cutPanel(c,371,695,244,54,10,INK.mint);
  label(c,'SPACE / TAP',493,733,'#092239','center',30);
  text(c,'TO START',766,734,34,INK.white,{align:'center',weight:900});
}

function capturePlay(c,round,view) {
  const bold = view==='v2';
  const arena = {capture:true,bold,x:640,y:bold?431:421,rx:bold?506:465,ry:bold?291:246,
    rotation:view==='alt'?-0.24:-0.48,objectScale:bold?1.88:1.56,shipScale:bold?2.36:1.97};
  drawOrbitArena(c,arena,round);
  const time = '00:'+String(Math.ceil(round.remaining)).padStart(2,'0');
  const number=(s,x,y,align,color=INK.white,size=56)=>text(c,s,x,y,size,color,{weight:900,face:MONO,align});
  if(bold){
    number(NUMBER.format(round.score),54,90,'left');
    number(time,640,90,'center',INK.white,48);
    number('×'+round.multiplier,1226,90,'right',INK.gold);
    return;
  }
  label(c,'SCORE',56,54,INK.muted,'left',21);
  number(NUMBER.format(round.score),53,109,'left');
  label(c,'TIME LEFT',448,54,INK.muted,'center',21);
  number(time,448,109,'center',round.remaining<=10?'#ff8499':INK.white);
  label(c,'PHASE 0'+round.phase+' / 04',793,54,INK.muted,'center',21);
  text(c,['WARMUP','ACCEL','OVERRIDE','REDLINE'][round.phase-1],793,107,47,round.phase===4?'#ff708f':INK.violet,{align:'center',weight:900});
  label(c,round.streak+' IN A ROW',1226,54,INK.gold,'right',21);
  number('×'+round.multiplier,1226,110,'right',INK.gold,61);
  for(let i=0;i<4;i++) {
    const x=54+i*296,part=Math.max(0,Math.min(1,round.elapsed/15-i));
    line(c,x,130,x+284,130,'#414264',4);
    if(part)line(c,x,130,x+284*part,130,i===3?'#ff708f':INK.violet,4);
  }
  line(c,54,717,1226,717,'#6a6688',1.5);
  drawCourier(c,82,750,0,0.83);
  label(c,'YOU',127,760,INK.mint,'left',27);
  drawGold(c,254,750,21);
  label(c,'GRAB GOLD',295,760,INK.gold,'left',27);
  drawSpikes(c,524,750,20);
  label(c,'DODGE SPIKES',568,760,'#ff8499','left',27);
  label(c,'SPACE / TAP TO SWAP',1226,760,INK.white,'right',27);
}

function captureResult(c,round,record) {
  const seen=round.hits+round.clears;
  const rate=seen?Math.round(100*round.clears/seen):0;
  drawOrbitArena(c,{capture:true,x:936,y:400,rx:261,ry:172,objectScale:0.84,shipScale:0.62,finish:true,rotation:-1.72},round);
  label(c,'RIFT RELAY',55,67,INK.mint,'left',29);
  label(c,'60 SEC  /  FLIGHT REPORT',1225,67,INK.violet,'right',24);
  line(c,55,90,1225,90,'#58577f',2);
  wordmark(c,'TIME UP',332,213,115,555,'#ffffff','#ac8cf3');
  cutPanel(c,51,250,562,360,22,'#100f23f5','#806ab0',2);
  label(c,'FINAL SCORE',80,306,INK.white,'left',28);
  if(record){
    cutPanel(c,384,270,204,51,10,INK.gold);
    text(c,'NEW BEST',486,306,28,'#39200c',{align:'center',weight:900});
  }
  text(c,NUMBER.format(round.score),332,454,146,INK.gold,{align:'center',face:MONO,weight:900,fit:514});
  line(c,80,483,584,483,'#63577f',2);
  for(const [x,title,value,color] of [[154,'GOLD',round.clears,INK.gold],[324,'HITS',round.hits,'#ff8499'],[500,'BEST CHAIN',round.bestStreak,INK.mint]]){
    label(c,title,x,525,INK.muted,'center',23);
    text(c,String(value),x,582,53,color,{align:'center',face:MONO,weight:900});
  }
  text(c,rate+'% GOLD CAPTURE',936,675,43,INK.white,{align:'center',weight:900});
  line(c,677,709,1195,709,'#645789',10);
  line(c,677,709,677+518*rate/100,709,INK.mint,10);
  drawAction(c,52,655,399,'PLAY AGAIN',72);
  label(c,'OR TAP',483,700,INK.muted,'left',24);
}

export function createArcadeRenderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false });
  // Cache at the design resolution. Moving geometry and HUD still render at display density.
  const backdrop = document.createElement('canvas');
  backdrop.width = WIDTH;
  backdrop.height = HEIGHT;
  drawSpaceBackdrop(backdrop.getContext('2d'));

  return {
    draw({ screen, round, best, record, capture }) {
      const ratio = Math.min(2,window.devicePixelRatio || 1);
      const width = Math.max(1,Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1,Math.round(canvas.clientHeight * ratio));
      if(canvas.width !== width) canvas.width = width;
      if(canvas.height !== height) canvas.height = height;
      const scale = Math.min(width/WIDTH,height/HEIGHT);
      c.setTransform(1,0,0,1,0,0);
      c.fillStyle=INK.dark; c.fillRect(0,0,width,height);
      c.setTransform(scale,0,0,scale,(width-WIDTH*scale)/2,(height-HEIGHT*scale)/2);
      c.drawImage(backdrop,0,0);
      drawBorder(c);
      if(capture) {
        if(screen === 'title') captureTitle(c,round);
        else if(screen === 'over') captureResult(c,round,record);
        else capturePlay(c,round,capture);
      } else if(screen === 'title') drawTitleScreen(c,round);
      else if(screen === 'over') drawGameOver(c,round,best,record);
      else {
        drawPlayScreen(c,round);
        if(screen === 'paused') drawPauseOverlay(c);
      }
    },
  };
}
