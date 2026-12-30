// The same rails, courier and gate symbols are used on the cover, in play and in results.
import { seededRandom } from './orbit-physics.js';

export const WIDTH = 1280;
export const HEIGHT = 800;
export const INK = {
  dark: '#090b19', white: '#f3f3ff', muted: '#9da9cb', dim: '#646e98',
  mint: '#63ffe0', violet: '#aa87ff', gold: '#ffdb71', red: '#ff5872',
};
const TAU = Math.PI * 2;
const INNER = 0.67;
const stars = seededRandom(10403);
const dust = Array.from({ length: 360 }, () => [stars() * WIDTH, stars() * HEIGHT, stars(), stars()]);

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
  angle += arena.rotation || 0;
  const scale = INNER + (1 - INNER) * lane;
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
  const { x,y,rx,ry } = arena;
  c.save();
  c.translate(x, y+18);
  c.scale(rx,ry);
  const under = c.createRadialGradient(0,0,0.2,0,0,1.21);
  under.addColorStop(0, '#0a081c');
  under.addColorStop(0.65, '#3b1c654f');
  under.addColorStop(0.82, '#5648aa3b');
  under.addColorStop(1, '#5648aa00');
  c.fillStyle = under;
  c.fillRect(-1.21,-1.21,2.42,2.42);
  c.restore();

  for (const level of [1.17, 1.116, 0.886, 0.785, 0.559]) {
    railArc(c,arena,level,0,TAU,level === 1.116 ? '#8786f45a' : '#7479b834',1.2);
  }
  railArc(c,arena,1.018,0,Math.PI,'#302a62',17,20);
  railArc(c,arena,1.02,0,Math.PI,'#9368ff70',1.4,27);
  railArc(c,arena,1.014,0,Math.PI,'#3e4f84',2,12);
  railArc(c,arena,0.678,0,Math.PI,'#271945',12,12);
  railArc(c,arena,0.676,0,Math.PI,'#ac76ff69',1.1,18);
  for (let i = 0; i < 72; i++) {
    const a = i * TAU/72;
    const major = i % 6 === 0;
    const [tx,ty] = orbitPoint(arena,a,1.345);
    const [ex,ey] = orbitPoint(arena,a,major ? 1.205 : 1.282);
    line(c,tx,ty,ex,ey,major ? '#9b9de4a2' : '#9b9de446',major ? 1.6 : 1);
    if (a < Math.PI && i % 2 === 0) {
      const [bx,by] = orbitPoint(arena,a,1.035);
      line(c,bx,by+6,bx,by+22,'#6b64b771');
    }
  }
  for (const [scale,color,low] of [[1,INK.mint,'#237e88'],[INNER,INK.violet,'#59408c']]) {
    if (arena.capture) {
      const outer = scale === 1;
      const tint = outer ? '#41ffe0' : arena.bold ? '#de9dff' : '#c282ff';
      c.save();
      c.shadowColor = outer ? '#11eace' : '#9e38ff';
      c.shadowBlur = arena.bold ? 30 : 22;
      railArc(c,arena,scale,0,TAU,outer ? '#114453' : '#461b73',23);
      railArc(c,arena,scale,0,TAU,outer ? '#1cafa6' : '#9743ff',arena.bold ? 16 : 12);
      c.shadowBlur = 0;
      railArc(c,arena,scale,0,TAU,tint,arena.bold ? 9 : 6);
      railArc(c,arena,scale,0,TAU,outer ? '#bbfff8' : '#fbe4ff',arena.bold ? 4 : 2.6);
      for (let i=0;i<12;i++) {
        const a = i*TAU/12 + elapsed*0.09;
        railArc(c,arena,scale+0.045,a,a+0.168,tint,2.6);
      }
      c.restore();
      continue;
    }
    railArc(c,arena,scale,0,TAU,scale === 1 ? '#174453' : '#311c61',23);
    railArc(c,arena,scale,0,TAU,scale === 1 ? '#42dcd440' : '#9e70fa61',12);
    railArc(c,arena,scale,0,TAU,low,5);
    for (let i=0; i<12; i++) {
      const a = i * TAU/12 + 0.018;
      const hot = (i + Math.floor(elapsed*1.5)) % 4 !== 0;
      railArc(c,arena,scale,a,a+0.482,hot ? color : low,hot ? 2.65 : 2.0);
      if (i % 2 === 0) railArc(c,arena,scale+0.032,a+0.012,a+0.15,color,1.4);
    }
  }
}

function drawRift(c, arena, time, alpha) {
  const { x,y,rx,ry } = arena;
  c.save();
  c.translate(x,y-5);
  c.scale(rx/410,ry/166);
  c.globalAlpha = alpha;
  const halo = c.createRadialGradient(0,0,13,0,0,247);
  halo.addColorStop(0,'#190d38');
  halo.addColorStop(0.38,'#653aad77');
  halo.addColorStop(1,'#5e32a600');
  c.fillStyle = halo;
  c.fillRect(-247,-120,494,240);
  c.rotate(arena.capture ? -0.24 : -0.15);
  for (let i = 0; i < 26; i++) {
    const s = 0.54 + 0.46*Math.sin(i*1.21);
    const end = 132 + i*3.95;
    const height = 24 + i*1.62;
    const offset = Math.sin(i)*11 + Math.sin(time*1.1+i)*4;
    c.beginPath();
    c.moveTo(-end,offset);
    c.bezierCurveTo(-end*0.48,-height*1.93+offset,end*0.58,height+offset,end,offset);
    c.bezierCurveTo(end*0.5,height*1.13+offset,-end*0.61,-height*1.3+offset,-end,offset);
    c.strokeStyle = i%4 === 0 ? '#8aa0ff72' : '#a374ff51';
    c.lineWidth = 0.75 + s*0.75;
    c.stroke();
  }
  const core = [[-160,-6],[-92,-13],[-49,-23],[-16,-13],[13,-69],[27,-21],[70,-14],[104,-4],[161,4],
    [71,12],[53,20],[20,17],[-13,63],[-25,19],[-64,15],[-100,5]];
  c.shadowBlur = 38; c.shadowColor = '#9b64ff';
  if (arena.capture) polygon(c,core,'#782acc','#d19aff',4);
  else polygon(c,core,'#41227f','#ad84ff',2.2);
  c.shadowBlur = 13; c.shadowColor = '#f3b2ff';
  path(c,[[-140,-6],[-90,-4],[-47,-9],[-20,-2],[12,-52],[22,-6],[65,2],[133,4],[62,8],[14,2],[-11,48],[-20,7],[-54,4],[-94,0],[-140,-6]]);
  if (arena.capture) { c.fillStyle='#fff4ff'; c.fill(); }
  c.strokeStyle='#f1ddff'; c.lineWidth=arena.capture ? 4 : 2.8; c.stroke();
  c.shadowBlur=0;
  for (let i=0;i<17;i++) {
    const px = (i*79%355)-177;
    const py = (i*37%131)-65 + Math.cos(i+time)*5;
    c.fillStyle=i%5===0 ? '#ffdbff' : '#c29aff8c';
    c.fillRect(px,py,i%5===0 ? 4 : 2,i%5===0 ? 3 : 2);
  }
  c.restore();
}

export function drawGold(c, x, y, size, alpha = 1) {
  c.save();
  c.translate(x,y); c.scale(size/22,size/22); c.globalAlpha *= alpha;
  c.shadowColor='#ffb728'; c.shadowBlur=24;
  polygon(c,[[0,-23],[23,0],[0,23],[-23,0]],'#f4b32b','#fff0ab',2);
  c.shadowBlur=0;
  polygon(c,[[0,-20],[0,0],[-20,0]],'#fff1ae');
  polygon(c,[[0,0],[20,0],[0,20]],'#ffcf52');
  polygon(c,[[-20,0],[0,0],[0,20]],'#c47d14');
  polygon(c,[[0,-8],[8,0],[0,8],[-8,0]],'#fffce7');
  c.restore();
}

export function drawSpikes(c, x, y, size, angle = 0, alpha = 1) {
  c.save();
  c.translate(x,y); c.rotate(angle); c.scale(size/24,size/24); c.globalAlpha *= alpha;
  c.shadowColor='#ff3456'; c.shadowBlur=19;
  polygon(c,[[-28,15],[-28,1],[-20,-20],[-10,-1],[0,-25],[10,-1],[20,-20],[28,1],[28,15],[20,20],[-20,20]],'#aa1844','#ff7490',2.6);
  c.shadowBlur=0;
  polygon(c,[[-25,11],[-20,-16],[-12,1],[-4,10]],'#f64d67');
  polygon(c,[[-8,10],[0,-21],[8,10]],'#ff9aab');
  polygon(c,[[4,10],[13,1],[20,-16],[25,11]],'#f64d67');
  line(c,-21,12,21,12,'#ff8a9e',2);
  c.restore();
}

function drawOneGate(c, arena, gate, active, elapsed) {
  const angle = gate.angle;
  const gold = orbitPoint(arena, angle, gate.goldLane);
  const spikes = orbitPoint(arena, angle, 1-gate.goldLane);
  const [x1,y1] = orbitPoint(arena,angle,-0.30);
  const [x2,y2] = orbitPoint(arena,angle,1.27);
  const scale = arena.finish && active ? 0.52 : arena.objectScale;
  c.save();
  c.setLineDash(arena.capture ? [7,6] : [5,7]);
  if (arena.capture) line(c,...gold,...spikes,active ? '#ffeda6' : '#c4b3e4bd',active ? 4.5 : 3);
  else line(c,x1,y1,x2,y2,active ? '#ffe7aeb8' : '#aaa8dc72',active ? 2.4 : 1.6);
  c.setLineDash([]);
  if (active) {
    const rot = Math.atan2(y2-y1,x2-x1);
    c.translate(x2,y2); c.rotate(rot);
    if (!arena.capture) polygon(c,[[0,0],[-13,-6],[-13,6]],INK.gold);
    c.rotate(-rot); c.translate(-x2,-y2);
    c.globalAlpha = 0.63 + Math.sin(elapsed*9)*0.17;
    c.beginPath(); c.arc(gold[0],gold[1],30*scale,0,TAU);
    c.strokeStyle=INK.gold; c.lineWidth=arena.capture ? 3.5 : 1.6; c.stroke();
  }
  c.restore();
  if (arena.capture) {
    // Preserve the shape of each symbol where it crosses a luminous rail.
    const edge = (active ? 28 : 23)*scale;
    c.save();c.translate(...gold);
    polygon(c,[[0,-edge],[edge,0],[0,edge],[-edge,0]],'#130c22','#130c22',3);
    c.restore();
    c.save();c.translate(...spikes);c.rotate(-Math.sin(angle)*0.17);
    const k = (active ? 26 : 23)*scale/24;
    c.scale(k,k);
    polygon(c,[[-30,16],[-30,1],[-20,-25],[-10,-6],[0,-30],[10,-6],[20,-25],[30,1],[30,16],[21,22],[-21,22]],'#100c22','#100c22',2);
    c.restore();
  }
  drawSpikes(c, ...spikes, (active ? 26 : 23)*scale, -(Math.sin(angle))*0.17, active ? 1 : 0.89);
  drawGold(c, ...gold, (active ? 24 : 19)*scale, active ? 1 : 0.92);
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
    line(c,...before,...after,'#47ffdf',23*arena.objectScale*fade);
    c.globalAlpha = fade*0.92;
    line(c,...before,...after,'#81ffe8',7.4*arena.objectScale*fade);
    line(c,...before,...after,'#e6fff9',2.4*arena.objectScale*fade);
  }
  c.restore();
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
  c.shadowColor='#3bffde'; c.shadowBlur=25;
  polygon(c,[[33,0],[-14,20],[-25,18],[-16,0],[-25,-18],[-14,-20]],'#6affdf','#e7fffc',2.5);
  c.shadowBlur=0;
  polygon(c,[[25,0],[-12,8],[-5,0],[-12,-8]],'#10454e');
  polygon(c,[[16,0],[-7,4],[-5,0],[-7,-4]],'#eefffc');
  polygon(c,[[-22,-5],[-13,-5],[-15,0],[-13,5],[-22,5],[-27,0]],'#f5fffe');
  c.restore();
}

function drawGateSparks(c, arena, round) {
  c.save();
  for (const m of round.motes) {
    const age = round.elapsed - m.born;
    const [x,y] = orbitPoint(arena,m.angle,m.lane);
    const scale = arena.objectScale;
    const px = x+m.vx*age*scale, py = y+(m.vy*age+44*age*age)*scale;
    c.globalAlpha = Math.max(0,1-age/m.life)*0.91;
    line(c,px-m.vx*0.065*scale,py-m.vy*0.065*scale,px,py,m.gold ? INK.gold : INK.red,m.size*scale);
    c.fillStyle = m.gold ? '#fff5cb' : '#ffd5df';
    c.fillRect(px,py,m.size*scale,m.size*scale);
  }
  c.restore();
}

export function drawOrbitArena(c, arena, round, riftAlpha = 1) {
  c.save();
  const hit = round.impact;
  if (hit > 0) c.translate(Math.sin(round.ticks*2.7)*9*hit,Math.cos(round.ticks*2)*6*hit);
  drawRailDeck(c, arena, round.elapsed);
  drawRift(c, arena, round.elapsed, riftAlpha);
  const upcoming = round.gates.filter((gate) => !gate.passed);
  for (let i = upcoming.length-1; i >= 0; i--) drawOneGate(c,arena,upcoming[i],i === 0,round.elapsed);
  drawFlightTrail(c,arena,round);
  drawGateSparks(c,arena,round);
  const [x,y] = orbitPoint(arena,round.angle,round.lane);
  const [aheadX,aheadY] = orbitPoint(arena,round.angle+0.02,round.lane);
  const size = arena.shipScale || arena.objectScale;
  const heading = Math.atan2(aheadY-y,aheadX-x);
  if (arena.capture) {
    c.save(); c.translate(x,y); c.rotate(heading); c.scale(size,size);
    polygon(c,[[37,0],[-14,24],[-31,22],[-20,0],[-31,-22],[-14,-24]],'#07132a','#07132a',2);
    c.restore();
  }
  drawCourier(c,x,y,heading,size,round.swapPulse);
  c.restore();
}
