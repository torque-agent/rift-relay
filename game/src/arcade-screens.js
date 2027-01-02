// The poster, live HUD and scorecard frame the same orbital arena.
import {
  WIDTH, HEIGHT, INK, cutPanel, drawRouteEmblem, drawCourier, drawGold, drawSpikes,
  drawOrbitArena, drawSpaceBackdrop, glow, line, polygon,
} from './orbit-art.js';

import { FINISH_GOLD, INNER_ORBIT, OUTER_ORBIT, ROUND_SECONDS, STAGES, STAGE_TICKS } from './stage-course.js';
import { stageGateApproaching } from './orbit-physics.js';
import { BANK_BONUS, CHARGE_PER_LEVEL, MAX_MULTIPLIER, RUSH_BONUS } from './relay-scoring.js';

// Allow both tokens to clear each other even on the short axis of each ellipse.
const COVER = { x: 640, y: 446, rx: 518, ry: 192, inner: 0.54, objectScale: 1.30, targetScale: 1.53, shipScale: 1.70, demo: true };
const LIVE = { x: 640, y: 397, rx: 520, ry: 212, inner: 0.56, objectScale: 1.34, shipScale: 1.72, targetScale: 1.64 };
const RESULT = { x: 939, y: 187, rx: 257, ry: 128, inner: 0.6, objectScale: 0.98 };
const SANS = 'system-ui, "Arial", sans-serif';
const NUMBER = new Intl.NumberFormat('en-US');

function text(c, value, x, y, size, color, { weight = 800, align = 'left', fit } = {}) {
  c.fillStyle = color;
  c.font = weight + ' ' + size + 'px ' + SANS;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  if (fit) c.fillText(value,x,y,fit);
  else c.fillText(value,x,y);
}

function wordmark(c, value, x, y, size, width, inkTop, inkBottom) {
  c.save();
  c.translate(x,y);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.font = 'italic 950 ' + size + 'px ' + SANS;
  c.scale(width / c.measureText(value).width,1);
  c.lineJoin='round';
  glow(c,'#7351fc',32);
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

function drawAction(c, x, y, width, caption, { split = 251, captionSize = 55 } = {}) {
  c.save();
  glow(c,'#43ebd5',20);
  cutPanel(c,x,y,width,80,16,'#0a2331',INK.mint,3);
  c.shadowBlur = 0;
  cutPanel(c,x+split,y+6,width-split-6,68,11,INK.mint);
  text(c,'SPACE / TAP',x+split/2+2,y+55,43,INK.white,{ align:'center', fit:split-27 });
  text(c,caption,x+(width+split)/2-3,y+40+Math.round(captionSize*0.35),captionSize,'#062534',
    { align:'center', fit:width-split-38, weight:900 });
  c.restore();
}

function drawBorder(c) {
  c.strokeStyle='#6b7ea14d'; c.lineWidth=1; c.strokeRect(17.5,17.5,1245,765);
  for(const [x,y,sx,sy] of [[18,18,1,1],[1262,18,-1,1],[18,782,1,-1],[1262,782,-1,-1]]) {
    line(c,x,y,x+25*sx,y,'#a5bbdea2',2);
    line(c,x,y,x,y+17*sy,'#a5bbdea2',2);
  }
}

function headline(c, value, x, y, size, color, fit, align = 'center') {
  text(c,value,x,y,size,color,{ align, fit, weight:900 });
}

function drawInstructions(c, y) {
  drawGold(c,76,y,26);
  headline(c,'GRAB GOLD',125,y+17,47,INK.gold,270,'left');
  drawCourier(c,466,y,-0.32,1.09);
  headline(c,'SWAP ORBITS',517,y+17,47,INK.mint,298,'left');
  drawSpikes(c,891,y,26);
  headline(c,'DODGE SPIKES',942,y+17,47,'#ff9caf',303,'left');
}

export function drawTitleScreen(c, round) {
  drawOrbitArena(c,COVER,round);
  for (const [x,n,unit] of [[94,STAGES.length,'GATES'],[1186,ROUND_SECONDS,'SEC']]) {
    headline(c,String(n),x,84,69,INK.white,114);
    headline(c,unit,x,128,43,INK.violet,124);
  }
  c.save();
  c.translate(640,137);
  c.scale(1,0.94);
  wordmark(c,'RIFT',-282,0,168,378,'#ffffff','#bba1ff');
  wordmark(c,'RELAY',195,0,168,516,'#ffffff','#64e8dc');
  c.restore();
  drawInstructions(c,181);

  // Keep the gate rewards beside the lower arc, leaving Start a row of its own.
  c.save();
  c.globalAlpha = 0.84;
  drawRouteEmblem(c,62,675,'bank',0.64);
  text(c,'BANK +' + BANK_BONUS,95,687,32,INK.violet,{ fit:172 });
  drawRouteEmblem(c,1218,675,'rush',0.64);
  text(c,'RUSH +' + NUMBER.format(RUSH_BONUS),1185,687,32,INK.rush,{ align:'right', fit:193 });
  c.restore();
  drawAction(c,340,690,600,'START',{ split:266, captionSize:66 });
}

function drawStageProgress(c, round) {
  STAGES.forEach((stage, i) => {
    const x = 39+i*303;
    const y = 126;
    const progress = (round.ticks-i*STAGE_TICKS) / STAGE_TICKS;
    const result = round.stageResults[i];
    const ink = i === STAGES.length-1 ? INK.red : INK.violet;
    line(c,x,y,x+291,y,'#3d4168',5);
    if (progress > 0) line(c,x,y,x+291*Math.min(1,progress),y,ink,5);
    const gateX = x+291*stage.gateTick/STAGE_TICKS;
    const marker = result ? (result.route === 'bank' ? INK.violet : INK.rush) : '#23213c';
    polygon(c,[[gateX,y-8],[gateX+8,y],[gateX,y+8],[gateX-8,y]],marker,
      result && result.outcome !== 'active' && !result.bonus ? INK.red : '#e6deff',2);
  });
}

function drawComboMultiplier(c, round) {
  const max = round.multiplier === MAX_MULTIPLIER;
  const ink = round.streak ? INK.gold : INK.white;
  headline(c,'×' + round.multiplier,962,97,86,ink,123);
  headline(c,round.streak + ' COMBO',1138,69,48,INK.white,210);
  for (let i=0; i<CHARGE_PER_LEVEL; i++) {
    const x = 1034 + i*72;
    cutPanel(c,x,86,63,17,3,max || i < round.comboCharge ? INK.gold : '#504b70');
  }
}

function drawScoreHud(c, round, choosing) {
  for (const x of [341,560,887]) line(c,x,33,x,106,'#515476',2);
  headline(c,NUMBER.format(round.score),183,107,66,INK.white,285);
  headline(c,'TIME',451,53,42,INK.muted,193);
  const seconds = Math.ceil(round.remaining);
  const clock = seconds === 60 ? '01:00' : '00:' + String(seconds).padStart(2,'0');
  headline(c,clock,451,107,66,round.remaining <= 10 ? INK.red : INK.white,192);

  drawComboMultiplier(c,round);
  const stage = (round.stageIndex+1) + '/' + STAGES.length;
  headline(c,(choosing ? 'STAGE GATE ' : 'STAGE ') + stage,723,53,42,choosing ? INK.gold : INK.muted,299);
  headline(c,STAGES[round.stageIndex].name,723,107,59,round.stageIndex === STAGES.length-1 ? INK.red : INK.violet,299);
  drawScoreCaption(c,round);
  drawStageProgress(c,round);
}

// The most recent crossing labels the score, leaving both orbits unobstructed.
function drawScoreCaption(c, round) {
  const reward = round.reward;
  if (!reward || reward.gate.kind === 'stageGate' || round.elapsed-reward.born >= 0.59) {
    headline(c,'SCORE',183,53,42,INK.muted,293);
  } else {
    const hit = reward.type === 'hit';
    const near = reward.type === 'nearMiss';
    const caption = hit ? 'COMBO LOST' : (near ? 'NEAR MISS  +' : '+') + reward.points;
    headline(c,caption,183,53,43,hit ? INK.red : INK.gold,293);
  }
}

function drawGateOption(c, x, width, route, selected) {
  const bank = route === 'bank';
  const color = bank ? INK.violet : INK.rush;
  const amount = bank ? BANK_BONUS : RUSH_BONUS;
  const condition = bank ? 'INNER · GUARANTEED' : 'OUTER · ' + FINISH_GOLD + ' GOLD + 1 NEAR MISS';
  const fill = bank ? (selected ? '#392466' : '#1b1532') : (selected ? '#542618' : '#291827');
  cutPanel(c,x,663,width,111,17,fill,selected ? INK.white : color,selected ? 5 : 2);
  drawRouteEmblem(c,x+59,719,route,1.09,selected);
  headline(c,bank ? 'BANK' : 'RUSH',x+111,718,63,color,188,'left');
  headline(c,'+' + NUMBER.format(amount),x+width-24,718,63,INK.white,width-330,'right');
  text(c,condition,x+113,762,44,INK.white,{ fit:width-137 });
}

function drawFlightLegend(c, round, choosing) {
  if (choosing) {
    drawGateOption(c,36,545,'bank',round.targetLane === INNER_ORBIT);
    drawGateOption(c,601,643,'rush',round.targetLane === OUTER_ORBIT);
    return;
  }
  const result = round.stageResults[round.stageIndex];
  if (!result) {
    drawInstructions(c,722);
    return;
  }

  const bank = result.route === 'bank';
  const active = result.outcome === 'active';
  const ink = bank ? INK.violet : active || result.bonus ? INK.rush : INK.red;
  cutPanel(c,36,672,1208,94,18,bank ? '#201739' : '#26172b',ink,3);
  if (active) {
    drawRouteEmblem(c,109,719,'rush',1.12);
    headline(c,'RUSH   ' + result.gold + ' / ' + FINISH_GOLD + ' GOLD',421,740,59,INK.rush,484);
    line(c,694,689,694,749,'#806da4',3);
    headline(c,(result.nearMiss ? '1/1' : '0/1') + ' NEAR MISS',967,740,59,result.nearMiss ? INK.mint : INK.white,479);
  } else {
    const message = bank ? 'BANKED  +' + NUMBER.format(result.bonus)
      : result.bonus ? 'RUSH WON  +' + NUMBER.format(result.bonus)
      : result.outcome === 'crashed' ? 'RUSH LOST  ·  SPIKE' : 'RUSH LOST  ·  NO NEAR MISS';
    drawRouteEmblem(c,111,719,result.route,1.1);
    headline(c,message,640,742,65,ink,942);
    drawRouteEmblem(c,1169,719,result.route,1.1);
  }
}

export function drawPlayScreen(c, round) {
  const choosing = stageGateApproaching(round);
  drawOrbitArena(c,LIVE,round);
  drawScoreHud(c,round,choosing);
  drawFlightLegend(c,round,choosing);
}

function drawResultStats(c, round) {
  const items = [
    ['GOLD',round.clears + '/' + (round.hits + round.clears),INK.gold],
    ['NEAR MISSES',round.nearMisses,INK.mint],
    ['BEST COMBO',round.bestStreak,INK.white],
  ];
  for (const [i,[name,value,color]] of items.entries()) {
    const y = 497+i*72;
    line(c,61,y-52,595,y-52,'#65567a',2);
    text(c,name,63,y,44,INK.muted,{ fit:327 });
    headline(c,String(value),593,y,57,color,191,'right');
  }
}

function drawStageGateRecap(c, round) {
  round.stageResults.forEach((result, i) => {
    const y = 368 + i*103;
    const color = result.route === 'bank' ? INK.violet : INK.rush;
    const reason = result.outcome === 'crashed' ? 'SPIKE' : 'NO NEAR MISS';
    const value = result.bonus ? '+' + NUMBER.format(result.bonus) : reason;
    cutPanel(c,638,y,604,90,16,result.bonus ? '#15152e' : '#391529',result.bonus ? '#625786' : INK.red,2.5);
    drawRouteEmblem(c,693,y+45,result.route,0.95);
    headline(c,'0' + (i+1) + ' ' + result.route.toUpperCase(),749,y+62,48,color,196,'left');
    headline(c,value,1218,y+(result.bonus ? 64 : 61),result.bonus ? 55 : 44,result.bonus ? INK.white : '#ffadc0',253,'right');
  });
}

export function drawGameOver(c, round, best, record) {
  drawOrbitArena(c,RESULT,round);
  wordmark(c,'TIME UP',324,145,108,551,'#ffffff','#ac8cf3');
  cutPanel(c,38,193,578,477,26,'#100f23f5','#806ab0',2.5);
  headline(c,'FINAL SCORE',63,258,43,INK.white,272,'left');
  if (record) {
    cutPanel(c,357,210,236,64,11,'#45321d',INK.gold,2);
    headline(c,'NEW BEST',475,257,42,INK.gold,208);
  } else {
    headline(c,'BEST ' + NUMBER.format(best),593,258,43,INK.gold,240,'right');
  }
  headline(c,NUMBER.format(round.score),327,399,160,INK.gold,536);
  drawResultStats(c,round);
  drawAction(c,38,690,578,'PLAY AGAIN');
  drawStageGateRecap(c,round);
}

function drawPauseOverlay(c) {
  c.fillStyle='#080a18ca'; c.fillRect(0,0,WIDTH,HEIGHT);
  cutPanel(c,305,245,670,310,24,'#16142c','#ac8cf3',3);
  headline(c,'PAUSED',640,370,98,INK.white,560);
  drawAction(c,366,420,548,'RESUME');
}

export function createArcadeRenderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false });
  // Cache at the design resolution. Moving geometry and HUD still render at display density.
  const backdrop = document.createElement('canvas');
  backdrop.width = WIDTH;
  backdrop.height = HEIGHT;
  drawSpaceBackdrop(backdrop.getContext('2d'));

  return {
    draw({ screen, round, best, record }) {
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
      if(screen === 'title') drawTitleScreen(c,round);
      else if(screen === 'over') drawGameOver(c,round,best,record);
      else {
        drawPlayScreen(c,round);
        if(screen === 'paused') drawPauseOverlay(c);
      }
    },
  };
}
