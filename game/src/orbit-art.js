// The same rails, courier and gate symbols are used on the cover, in play and in results.
import { INNER_ORBIT, OUTER_ORBIT, seededRandom, STAGES, STAGE_TICKS, STEPS_PER_SECOND } from './stage-course.js';
import { FIRST_SAFE_TICK, SWITCH_TICKS, visibleGates } from './orbit-physics.js';

export const WIDTH = 1280;
export const HEIGHT = 800;
export const INK = {
  dark: '#090b19', white: '#f3f3ff', muted: '#c1cbed', dim: '#646e98',
  mint: '#74ffe5', violet: '#ceafff', gold: '#ffdc70', red: '#ff829a', rush: '#ffac65',
};
const TAU = Math.PI * 2;
const INNER = 0.67;
const stars = seededRandom(10403);
const dust = Array.from({ length: 360 }, () => [stars() * WIDTH, stars() * HEIGHT, stars(), stars()]);

// Canvas shadowBlur is measured in backing pixels, independent of setTransform.
export function glow(c, color, radius) {
  const { width, height } = c.canvas ?? {};
  const scale = width && height ? Math.min(width/WIDTH,height/HEIGHT) : 1;
  c.shadowColor = color;
  c.shadowBlur = radius*scale;
}

export function path(c, points) {
  c.beginPath();
  points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
}

export function line(c, x, y, x2, y2, color, weight = 1) {
  c.strokeStyle = color;
  c.lineWidth = weight;
  path(c, [[x,y],[x2,y2]]);
  c.stroke();
}

export function polygon(c, points, color, edge, weight = 1) {
  path(c, points);
  c.closePath();
  if (color) { c.fillStyle = color; c.fill(); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = weight; c.stroke(); }
}

export function cutPanel(c, x, y, w, h, cut, fill, edge, weight = 1) {
  polygon(c, [[x+cut,y],[x+w,y],[x+w,y+h-cut],[x+w-cut,y+h],[x,y+h],[x,y+cut]], fill, edge, weight);
}

export function drawSpaceBackdrop(c) {
  c.fillStyle = INK.dark;
  c.fillRect(0, 0, WIDTH, HEIGHT);
  const nebula = c.createRadialGradient(645, 370, 12, 645, 370, 735);
  nebula.addColorStop(0, '#252049');
  nebula.addColorStop(0.42, '#15162e');
  nebula.addColorStop(1, '#080a16');
  c.fillStyle = nebula;
  c.fillRect(0,0,WIDTH,HEIGHT);
  const dawn = c.createRadialGradient(1000, 630, 8, 1000, 630, 455);
  dawn.addColorStop(0, '#35234e88');
  dawn.addColorStop(1, '#35234e00');
  c.fillStyle = dawn;
  c.fillRect(0,0,WIDTH,HEIGHT);
  c.save();
  for (let i = 0; i < 19; i++) {
    const y = 372 + i*i*1.55;
    if (y > HEIGHT) break;
    line(c, 0,y,WIDTH,y,'#8a89fa18');
  }
  for (let i = -13; i <= 13; i++) line(c, 640+i*27,351,640+i*128,800,'#8a89fa18');
  for (const [x,y,a,b] of dust) {
    c.globalAlpha = a * 0.52 + 0.1;
    c.fillStyle = b > 0.64 ? '#b3a3ff' : '#8fc8d7';
    const size = a > 0.96 ? 2.3 : 1.1;
    c.fillRect(x,y,size,size);
  }
  c.restore();
  for (const [x,y] of [[120,248],[1097,196],[1146,521],[201,612],[973,264],[349,234]]) {
    line(c,x-8,y,x+8,y,'#a9a2f36a');
    line(c,x,y-8,x,y+8,'#a9a2f36a');
    c.fillStyle = '#d0c6ff'; c.fillRect(x-1,y-1,2,2);
  }
}

export function orbitPoint(arena, angle, lane) {
  const inner = arena.inner ?? INNER;
  const scale = inner + (1 - inner) * lane;
  return [arena.x + arena.rx * scale * Math.cos(angle), arena.y + arena.ry * scale * Math.sin(angle)];
}

function railArc(c, arena, scale, start, end, color, width, drop = 0) {
  c.beginPath();
  c.ellipse(arena.x, arena.y + drop, arena.rx * scale, arena.ry * scale, 0, start, end);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function drawRailDeck(c, arena, elapsed) {
  const { x,y,rx,ry,inner = INNER } = arena;
  const unit = Math.min(1,rx / 435);
  c.save();
  c.translate(x, y+14*unit);
  c.scale(rx,ry);
  const under = c.createRadialGradient(0,0,0.2,0,0,1.21);
  under.addColorStop(0, '#100a28');
  under.addColorStop(0.6, '#3b1f6999');
  under.addColorStop(0.82, '#37367654');
  under.addColorStop(1, '#5648aa00');
  c.fillStyle = under;
  c.fillRect(-1.21,-1.21,2.42,2.42);
  c.restore();

  // Recessed front lip and radial ticks behind the two light tubes.
  railArc(c,arena,1.014,0,Math.PI,'#2b2758',21*unit,16*unit);
  railArc(c,arena,1.014,0,Math.PI,'#8887ff85',2*unit,27*unit);
  railArc(c,arena,inner+0.006,0,Math.PI,'#ac76ff69',2*unit,19*unit);
  railArc(c,arena,1.115,0,TAU,'#abb3ff39',1.3*unit);
  for (let i = 0; i < 72; i++) {
    const a = i * TAU/72;
    const major = i % 6 === 0;
    const start = orbitPoint(arena,a,major ? 1.36 : 1.31);
    const end = orbitPoint(arena,a,1.235);
    line(c,...start,...end,major ? '#b8cdfbaf' : '#a0a8e05e',(major ? 2.5 : 1.5)*unit);
    if (a < Math.PI && i % 2 === 0) {
      const [bx,by] = orbitPoint(arena,a,1.035);
      line(c,bx,by+6*unit,bx,by+22*unit,'#6b64b771',2*unit);
    }
  }

  for (const [radius,light,casing,tube,core] of [
    [1,'#14ffe2','#0a7079','#2dfbda','#bafff5'],
    [inner,'#ad41ff','#56219b','#bb6aff','#ffe2ff'],
  ]) {
    c.save();
    // Keep a continuous, bright center even between the moving glints.
    glow(c,light,34*unit);
    railArc(c,arena,radius,0,TAU,casing,31*unit);
    glow(c,light,13*unit);
    railArc(c,arena,radius,0,TAU,tube,12*unit);
    c.shadowBlur=0;
    railArc(c,arena,radius,0,TAU,core,5.8*unit);
    c.lineCap='round';
    for (let i=0; i<8; i++) {
      const a = i*TAU/8 + elapsed*0.28;
      railArc(c,arena,radius,a,a+0.18,'#ffffffbd',3*unit);
      railArc(c,arena,radius+0.055,a,a+0.071,tube,2*unit);
    }
    c.restore();
  }
}

function drawRift(c, arena, time) {
  const { x,y,rx,ry } = arena;
  const pulse = Math.sin(time*3);
  c.save();
  c.translate(x,y);
  c.scale(rx/500,ry/220);
  const halo = c.createRadialGradient(0,0,12,0,0,232);
  halo.addColorStop(0,'#edd0ff');
  halo.addColorStop(0.19,'#aa61ff');
  halo.addColorStop(0.43,'#7132e5a6');
  halo.addColorStop(1,'#5529cf00');
  c.fillStyle = halo;
  c.fillRect(-232,-232,464,464);
  c.rotate(-0.18);
  // Swept filaments around a solid, hot core. The tips stay inside the inner rail.
  for (let i = 0; i < 18; i++) {
    const end = 154 + i*4.65;
    const height = 28 + i*2.15;
    const offset = Math.sin(i)*8 + Math.sin(time*1.1+i)*5;
    c.beginPath();
    c.moveTo(-end,offset);
    c.bezierCurveTo(-end*0.5,-height*1.5+offset,end*0.56,height+offset,end,offset);
    c.bezierCurveTo(end*0.45,height*1.25+offset,-end*0.61,-height*1.12+offset,-end,offset);
    c.strokeStyle = i%4 === 0 ? '#bcaaff91' : '#9d75ff6e';
    c.lineWidth = 1.25;
    c.stroke();
  }
  c.save();
  c.scale(1+pulse*0.025,1+pulse*0.04);
  c.lineJoin='round';
  glow(c,'#e177ff',30);
  polygon(c,[[-219,0],[-72,-17],[-91,-41],[-32,-28],[0,-100],[24,-32],[94,-49],
    [72,-18],[219,0],[72,17],[91,41],[32,28],[0,100],[-24,32],[-94,49],[-72,18]],
    '#c180ff','#deb3ff',1.8);
  glow(c,'#fff2ff',18);
  polygon(c,[[-202,0],[-69,-11],[-24,-24],[0,-95],[20,-26],[64,-11],
    [202,0],[69,11],[24,24],[0,95],[-20,26],[-64,11]],'#fff8ff');
  c.shadowBlur=0;
  polygon(c,[[-205,0],[-21,-8],[0,-81],[10,-9],[205,0],[21,8],[0,81],[-10,9]],'#ffffff');
  c.restore();
  for (let i=0;i<30;i++) {
    const px = (i*79%401)-200;
    const py = (i*57%141)-70 + Math.cos(i+time)*6;
    if(i%5===0) {
      line(c,px-6,py,px+6,py,'#ffe4ff',1.6);
      line(c,px,py-6,px,py+6,'#ffe4ff',1.6);
    }
    c.fillStyle=i%5===0 ? '#ffffff' : '#dfbaffbd';
    c.fillRect(px-1,py-1,2.8,2.8);
  }
  c.restore();
}

export function drawGold(c, x, y, size, alpha = 1) {
  c.save();
  c.translate(x,y); c.scale(size/22,size/22); c.globalAlpha *= alpha;
  c.lineJoin='round';
  glow(c,'#ffac1c',25);
  const gem = [[0,-23],[23,0],[0,23],[-23,0]];
  polygon(c,gem,null,'#4b2b10',5.8);
  c.shadowBlur=0;
  polygon(c,gem,'#ffac1c','#fff6b7',2.5);
  polygon(c,[[0,-20],[0,0],[-20,0]],'#fff1ae');
  polygon(c,[[0,0],[20,0],[0,20]],'#ffcf52');
  polygon(c,[[-20,0],[0,0],[0,20]],'#c47d14');
  polygon(c,[[0,-9],[9,0],[0,9],[-9,0]],'#fffef1');
  c.restore();
}

export function drawSpikes(c, x, y, size, angle = 0, alpha = 1) {
  c.save();
  c.translate(x,y); c.rotate(angle); c.scale(size/24,size/24); c.globalAlpha *= alpha;
  const points = [[-28,15],[-28,1],[-20,-20],[-10,-1],[0,-25],[10,-1],[20,-20],[28,1],[28,15],[20,20],[-20,20]];
  c.lineJoin='round';
  glow(c,'#ff234c',20);
  polygon(c,points,null,'#290e29',8);
  c.shadowBlur=0;
  polygon(c,points,'#b00d3c','#ffacb9',3.2);
  polygon(c,[[-25,11],[-20,-16],[-12,1],[-4,10]],'#ff435d');
  polygon(c,[[-8,10],[0,-21],[8,10]],'#ff91a3');
  polygon(c,[[4,10],[13,1],[20,-16],[25,11]],'#ff435d');
  line(c,-21,12,21,12,'#ff8a9e',2);
  c.restore();
}

// Protective violet shield on the inner orbit, twin amber chevrons outside.
export function drawRouteEmblem(c, x, y, route, size, selected = false) {
  const bank = route === 'bank';
  const color = bank ? INK.violet : INK.rush;
  c.save();
  c.translate(x,y);
  c.scale(size,size);
  glow(c,color,selected ? 26 : 12);
  const frame = [[-30,-16],[0,-32],[30,-16],[30,16],[0,32],[-30,16]];
  polygon(c,frame,null,INK.dark,8);
  c.shadowBlur = 0;
  polygon(c,frame,bank ? '#30205e' : '#4f231d',color,3);
  if (selected) {
    c.save();
    c.scale(1.16,1.16);
    polygon(c,frame,null,'#fff8ed',3.8);
    c.restore();
  }
  if (bank) {
    polygon(c,[[0,-20],[17,-14],[14,6],[0,20],[-14,6],[-17,-14]],color,'#e9dfff',1.6);
    polygon(c,[[0,-15],[12,-10],[10,4],[0,14]],'#7753cb');
    polygon(c,[[0,-10],[8,-2],[0,6],[-8,-2]],'#ffffff');
  } else {
    for (const dx of [-16,1]) {
      c.save();
      c.translate(dx,0);
      polygon(c,[[-4,-15],[6,-15],[19,0],[6,15],[-4,15],[8,0]],color,'#ffe4a6',1.5);
      c.restore();
    }
  }
  c.restore();
}

function drawStageGate(c, arena, gate, active, round) {
  const scale = arena.objectScale * (active ? 0.93 : 0.78);
  const inside = orbitPoint(arena,gate.angle,INNER_ORBIT);
  const outside = orbitPoint(arena,gate.angle,OUTER_ORBIT);
  c.save();
  c.globalAlpha = active ? 1 : 0.8;
  glow(c,INK.gold,12);
  line(c,...inside,...outside,'#633f68',15*scale);
  line(c,...inside,...outside,'#fff0c0',4*scale);
  c.shadowBlur = 0;
  for (const [radius,ink] of [[arena.inner ?? INNER,INK.violet],[1,INK.rush]]) {
    railArc(c,arena,radius,gate.angle-0.21,gate.angle+0.21,ink,14*scale);
    railArc(c,arena,radius,gate.angle-0.2,gate.angle+0.2,'#fff1d7',4*scale);
  }
  drawRouteEmblem(c,...inside,'bank',scale,active && round.targetLane === INNER_ORBIT);
  drawRouteEmblem(c,...outside,'rush',scale,active && round.targetLane === OUTER_ORBIT);
  c.restore();
}

// The short white segment is where a swap off this spike earns the late bonus.
function drawNearMissWindow(c, arena, gate, round, scale) {
  const lane = 1 - gate.goldLane;
  if (round.targetLane !== lane) return;
  const step = STAGES[gate.stageIndex].speed / STEPS_PER_SECOND;
  const start = gate.angle - SWITCH_TICKS * step;
  const end = gate.angle - FIRST_SAFE_TICK * step;
  const ticksLeft = gate.tick - round.ticks;
  const lit = ticksLeft >= FIRST_SAFE_TICK && ticksLeft <= SWITCH_TICKS;
  // Offset the cue for visibility beside the spike.
  const radius = lane === OUTER_ORBIT ? 1.14 : (arena.inner ?? INNER)-0.14;
  c.save();
  c.lineCap = 'round';
  railArc(c,arena,radius,start,end,INK.dark,23);
  railArc(c,arena,radius,start,end,lit ? INK.mint : INK.red,17);
  railArc(c,arena,radius,start,end,'#fff8df',8);
  if (lit) {
    const p = orbitPoint(arena,gate.angle,lane);
    c.beginPath();
    c.arc(...p,33*scale,0,TAU);
    c.strokeStyle = INK.white;
    c.lineWidth = 3;
    c.stroke();
  }
  c.restore();
}

function drawGoldAndSpikes(c, arena, gate, active, round) {
  const elapsed = round.elapsed;
  const angle = gate.angle;
  const gold = orbitPoint(arena, angle, gate.goldLane);
  const spikes = orbitPoint(arena, angle, 1-gate.goldLane);
  const [x1,y1] = orbitPoint(arena,angle,-0.30);
  const [x2,y2] = orbitPoint(arena,angle,1.27);
  // Near the short axis, the two active silhouettes and their rims take about
  // 62 units along the spoke. Reserve a gap without moving either target.
  const gap = Math.hypot(gold[0]-spikes[0],gold[1]-spikes[1]);
  const scale = Math.min(arena.targetScale ?? arena.objectScale,(gap-4)/62);
  c.save();
  c.setLineDash([5,7]);
  line(c,x1,y1,x2,y2,active ? '#ffe7aeb8' : '#aaa8dc72',active ? 2.4 : 1.6);
  c.setLineDash([]);
  if (active) {
    const rot = Math.atan2(y2-y1,x2-x1);
    c.translate(x2,y2); c.rotate(rot);
    polygon(c,[[0,0],[-13,-6],[-13,6]],INK.gold);
    c.rotate(-rot); c.translate(-x2,-y2);
    c.globalAlpha = 0.63 + Math.sin(elapsed*9)*0.17;
    c.beginPath(); c.arc(gold[0],gold[1],30*scale,0,TAU);
    c.strokeStyle=INK.gold; c.lineWidth=1.6; c.stroke();
  }
  c.restore();
  drawSpikes(c, ...spikes, (active ? 26 : 24)*scale, -Math.sin(angle)*0.17, active ? 1 : 0.96);
  drawGold(c, ...gold, (active ? 24 : 21)*scale, active ? 1 : 0.98);
  // Keep the timing mark visible even where the rail curves behind the spike.
  if (active && !arena.demo) drawNearMissWindow(c,arena,gate,round,scale);
}

// On the title, keep the last crossing visible after it leaves the short live
// trail. A completed swap within this stage has a known angle and lane per tick.
function drawDemoSwap(c, arena, round) {
  const { swapStarted, ticks, stageIndex, targetLane, angle } = round;
  if (swapStarted === null || swapStarted < stageIndex * STAGE_TICKS) return;
  const age = ticks - swapStarted;
  const step = STAGES[stageIndex].speed / STEPS_PER_SECOND;
  // Fade before the tail can wrap around to the next group of targets.
  const opacity = Math.min(1, (age - SWITCH_TICKS) / 12, (2.1 - age * step) / 0.35);
  if (opacity <= 0) return;

  const start = angle - age * step;
  const from = 1 - targetLane;
  const points = [];
  for (let i = 0; i <= age; i++) {
    const lane = from + (targetLane - from) * Math.min(1,i / SWITCH_TICKS);
    points.push(orbitPoint(arena,start + step*i,lane));
  }

  // Taper the exhaust back to the departure rail, widening toward the engine.
  const normals = points.map(([x,y],i) => {
    const [x0,y0] = points[i-1] ?? [x,y];
    const [x1,y1] = points[i+1] ?? [x,y];
    const taper = Math.cbrt(i/age) / Math.hypot(x1-x0,y1-y0);
    return [(y0-y1)*taper,(x1-x0)*taper];
  });
  const edge = w => points.map(([x,y],i) => [x+w*normals[i][0],y+w*normals[i][1]]);
  c.save();
  c.globalAlpha = opacity;
  glow(c,INK.mint,24);
  for (const [width,color] of [[19,'#0c565f'],[15,'#40ffdf'],[7,'#f5ffff']]) {
    polygon(c,[...edge(width),...edge(-width).reverse()],color);
    c.shadowBlur = 0;
  }
  c.restore();
}

function drawFlightTrail(c, arena, round) {
  const trail = round.trail;
  c.save();
  c.lineCap='round';
  for (let i=1; i<trail.length; i++) {
    const before = orbitPoint(arena,trail[i-1].angle,trail[i-1].lane);
    const after = orbitPoint(arena,trail[i].angle,trail[i].lane);
    const fade = i / trail.length;
    c.globalAlpha = fade*0.27;
    line(c,...before,...after,'#13ffe1',29*arena.objectScale*fade);
    c.globalAlpha = fade*0.92;
    line(c,...before,...after,'#41ffec',12*arena.objectScale*fade);
    line(c,...before,...after,'#f3ffff',4.5*arena.objectScale*fade);
  }
  c.restore();
  if (arena.demo) drawDemoSwap(c,arena,round);
}

export function drawCourier(c, x, y, angle, size, pulse = 0) {
  c.save();
  c.translate(x,y);
  if (pulse > 0) {
    c.beginPath(); c.arc(0,0,(37 - 10*pulse)*size,0,TAU);
    c.strokeStyle = '#87ffe5'; c.lineWidth=2;
    const opacity = c.globalAlpha;
    c.globalAlpha = opacity * pulse * 0.7; c.stroke(); c.globalAlpha = opacity;
  }
  c.rotate(angle); c.scale(size,size);
  const hull = [[33,0],[-14,20],[-25,18],[-16,0],[-25,-18],[-14,-20]];
  c.lineJoin='round';
  glow(c,'#3bffde',23);
  polygon(c,hull,null,'#061b30',10);
  c.shadowBlur=0;
  polygon(c,hull,'#46ffd9','#f6fffd',3);
  polygon(c,[[25,0],[-15,11],[-8,0],[-15,-11]],'#08344c');
  polygon(c,[[16,0],[-7,4],[-5,0],[-7,-4]],'#eefffc');
  polygon(c,[[-22,-5],[-13,-5],[-15,0],[-13,5],[-22,5],[-27,0]],'#f5fffe');
  c.restore();
}

function drawGateSparks(c, arena, round) {
  const reward = round.reward;
  if (!reward) return;
  const age = round.elapsed - reward.born;
  if (age > 0.7) return;
  const { type, gate, lane } = reward;
  const color = { hit: INK.red, gold: INK.gold, nearMiss: INK.gold, bank: INK.violet, rush: INK.rush }[type];
  const random = seededRandom(round.seed ^ Math.imul(gate.number,229));
  const [x,y] = orbitPoint(arena,gate.angle,lane);
  const scale = arena.objectScale;
  c.save();
  if (type === 'nearMiss') {
    drawSpikes(c,...orbitPoint(arena,gate.angle,1-gate.goldLane),23*(arena.targetScale ?? scale),0,Math.max(0,1-age*2));
    c.globalAlpha = Math.max(0,1-age*2);
    c.beginPath();
    c.arc(x,y,(20+age*90)*scale,0,TAU);
    c.strokeStyle = INK.gold; c.lineWidth = 2.5; c.stroke();
  }
  for (let i = 0; i < (type === 'gold' ? 26 : 42); i++) {
    const angle = random()*TAU;
    const speed = (40 + random()*164)*scale;
    const vx = Math.cos(angle)*speed, vy = Math.sin(angle)*speed;
    const life = 0.29 + random()*0.41;
    const size = (1.3 + random()*4.7)*scale;
    const px = x+vx*age, py = y+vy*age+44*age*age*scale;
    c.globalAlpha = Math.max(0,1-age/life)*0.96;
    line(c,px-vx*0.065,py-vy*0.065,px,py,color,size);
    c.fillStyle = '#fff5d9';
    c.fillRect(px,py,size,size);
  }
  c.restore();
}

export function drawOrbitArena(c, arena, round) {
  c.save();
  const hit = round.impact;
  if (hit > 0) c.translate(Math.sin(round.ticks*2.7)*9*hit,Math.cos(round.ticks*2)*6*hit);
  drawRailDeck(c, arena, round.elapsed);
  drawRift(c, arena, round.elapsed);
  const upcoming = visibleGates(round);
  for (let i = upcoming.length-1; i >= 0; i--) {
    const gate = upcoming[i];
    if (gate.kind === 'stageGate') drawStageGate(c,arena,gate,i === 0,round);
    else drawGoldAndSpikes(c,arena,gate,i === 0,round);
  }
  drawFlightTrail(c,arena,round);
  drawGateSparks(c,arena,round);
  const [x,y] = orbitPoint(arena,round.angle,round.lane);
  const [aheadX,aheadY] = orbitPoint(arena,round.angle+0.02,round.lane);
  drawCourier(c,x,y,Math.atan2(aheadY-y,aheadX-x),arena.shipScale ?? arena.objectScale,round.swapPulse);
  c.restore();
}
