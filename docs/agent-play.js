'use strict';

const query = new URLSearchParams(location.search);
const requested = query.get('lang');
const english = requested === 'en' || (requested !== 'zh' && /^en\b/i.test(navigator.language));
const localize = (zh, en) => english ? en : zh;
document.documentElement.lang = english ? 'en' : 'zh-CN';

if (english) {
  for (const node of document.querySelectorAll('[data-en]')) node.textContent = node.dataset.en;
  document.getElementById('library-img').alt = 'The Recently Played view in a RetroOne library';
  document.querySelector('meta[name="description"]').content =
    'See how an Agent observes and plays games in your self-hosted RetroOne library. Try an offline example, get the Skill, and connect MCP.';
}
const language = document.getElementById('language');
const otherLanguage = english ? 'zh' : 'en';
language.textContent = english ? '中文' : 'English';
language.lang = language.hreflang = english ? 'zh-CN' : 'en';
function updateLanguageLink() {
  language.href = '?lang=' + otherLanguage + location.hash;
}
updateLanguageLink();
window.addEventListener('hashchange', updateLanguageLink);

const copy = document.getElementById('copy-task');
copy.hidden = false;
copy.addEventListener('click', async () => {
  const task = document.getElementById('task-text');
  const status = document.getElementById('copy-status');
  try {
    await navigator.clipboard.writeText(task.textContent);
    status.textContent = localize('已复制。', 'Copied.');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(task);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = localize('已选中任务，请复制。', 'Task selected. Use Copy.');
  }
});

// A deterministic local illustration. Each observation shows the simulator state
// at capture time, so sending an input alone never confirms the result.
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const startX = 108;
const beaconX = 242;
function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function ridge(points, color, bottom) {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    for (let x = x0; x < x1; x += 2) {
      const y = Math.round((y0 + (y1 - y0) * (x - x0) / (x1 - x0)) / 2) * 2;
      rect(x, y, 2, bottom - y, color);
    }
  }
}

function planet() {
  const cx = 274, cy = 59, radius = 32;
  // Shaded vertical slices and two halves of an inclined ring, all on the pixel grid.
  function ring(front) {
    const colors = ['#936f68', '#e1a278', '#ffd292'];
    for (let x = -58; x <= 58; x++) {
      const arc = Math.sqrt(1 - (x / 58) ** 2) * 7;
      const y = Math.round(cy - x * .28 + (front ? arc : -arc));
      rect(cx + x, y, 1, 3, colors[front ? (x < -14 ? 1 : 2) : 0]);
    }
  }
  ring(false);
  const palette = ['#fdd39c', '#f9bd83', '#eea072', '#d98268', '#bc6f68'];
  for (let y = -radius; y <= radius; y++) {
    const half = Math.floor(Math.sqrt(radius * radius - y * y));
    const band = Math.floor((y + radius) / 8);
    for (let x = -half; x <= half; x += 2) {
      const shade = Math.floor((x + radius) / 24) + (band === 2 || band === 5 ? 1 : 0);
      rect(cx + x, cy + y, Math.min(2, half - x + 1), 1, palette[Math.min(4, shade)]);
    }
  }
  ring(true);
}

const rover = [
  '         pp                 ',
  '         pp        ww       ',
  '         gg       wwww      ',
  '         gg        ww       ',
  '      wwwwwwww     dd       ',
  '     wwwwllllww   dd        ',
  '     wdddbbbblw  dd         ',
  '   ggwdllbttblwwwwwww       ',
  '  gggwdddbbbblwwllwwwii     ',
  '  googwwwwwwwwwwllwwwii     ',
  '  ggggiiiiiiiiiillwwwww     ',
  '   ddddddddddddddddddd      ',
  '    dgggd  dgggd  dgggd     ',
  '    gwwgg  gwwgg  gwwgg     ',
  '    ggggg  ggggg  ggggg     ',
  '     ddd    ddd    ddd      '
];
const roverColors = {p:'#ffae64',g:'#486270',w:'#eee8c9',l:'#a9b7ad',d:'#19343f',b:'#254658',t:'#9ee8d7',i:'#d89057',o:'#f5c175'};
function drawScene(x, observed) {
  // Fixed seed keeps stars and rocks stable between observations.
  let seed = 820;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  rect(0, 0, 384, 204, '#213d50');
  rect(0, 74, 384, 60, '#2f5160');
  rect(0, 98, 384, 48, '#40636b');
  for (let n = 0; n < 122; n++) {
    const sx = Math.floor(random() * 384), sy = Math.floor(random() * 113);
    rect(sx, sy, n % 7 ? 1 : 2, 1, n % 3 ? '#77999e' : '#e5dfba');
    if (n % 29 === 0) { rect(sx - 1, sy, 4, 1, '#f5d4a9'); rect(sx + 1, sy - 1, 1, 4, '#f5d4a9'); }
  }
  planet();
  ridge([[0,118],[26,100],[48,104],[86,75],[100,72],[132,108],[151,100],[165,115],[197,88],[209,95],[232,84],[253,104],[283,94],[315,106],[350,77],[367,74],[384,88]], '#597e80', 144);
  ridge([[0,122],[36,107],[62,121],[96,84],[113,90],[151,127],[174,115],[194,107],[210,114],[243,96],[274,122],[304,112],[328,115],[358,87],[384,92]], '#3e656d', 150);
  ridge([[0,118],[17,112],[22,99],[43,99],[49,107],[67,111],[76,130],[97,134],[120,127],[137,123],[144,113],[168,113],[180,129],[206,135],[232,133],[250,125],[281,121],[290,105],[312,105],[322,123],[343,132],[365,116],[384,115]], '#31545f', 156);
  for (let n = 0; n < 82; n++) {
    const sx = Math.floor(random() * 384), sy = 137 + Math.floor(random() * 17);
    rect(sx, sy, 2 + Math.floor(random() * 10), 1, '#527577');
  }
  ridge([[0,151],[23,147],[50,154],[73,158],[106,158],[134,158],[165,158],[187,155],[254,155],[282,159],[306,153],[341,146],[365,147],[384,140]], '#9aa88c', 204);
  ridge([[0,155],[23,150],[50,157],[73,161],[106,161],[134,161],[165,161],[187,158],[254,158],[282,162],[306,156],[341,149],[365,150],[384,143]], '#527572', 204);
  ridge([[0,168],[21,162],[47,169],[67,171],[93,177],[127,173],[150,174],[178,165],[197,167],[227,165],[252,167],[283,173],[319,163],[352,157],[384,155]], '#32545a', 204);
  for (let n = 0; n < 166; n++) {
    const sx = Math.floor(random() * 384), sy = 168 + Math.floor(random() * 38);
    rect(sx, sy, 1 + Math.floor(random() * 9), 1 + (n % 9 === 0), n % 3 ? '#426567' : '#6d8880');
  }
  ridge([[0,191],[16,180],[30,180],[40,190],[59,192],[76,200],[132,202],[146,196],[175,200],[210,202],[231,198],[253,201],[291,193],[312,193],[329,179],[344,176],[357,182],[384,171]], '#223f4a', 204);
  rect(beaconX - 6, 151, 13, 4, '#293f47');
  rect(beaconX, 126, 3, 26, '#e3c5a1');
  rect(beaconX - 4, 119, 11, 8, '#274653');
  rect(beaconX - 2, 119, 7, 5, x === startX ? '#dd8e57' : '#abffce');
  rect(x - 13, 156, 38, 3, '#3e5b5c');
  for (let row = 0; row < rover.length; row++) {
    for (let col = 0; col < rover[row].length; col++) {
      const color = roverColors[rover[row][col]];
      if (color) rect(x - 25 + col * 2, 126 + row * 2, 2, 2, color);
    }
  }
  if (observed) {
    const left = x - 26, top = 120;
    for (const [dx, dy] of [[0, 0], [52, 0], [0, 42], [52, 42]]) {
      rect(left + dx - (dx ? 6 : 0), top + dy, 7, 1, '#c8f9ce');
      rect(left + dx, top + dy - (dy ? 6 : 0), 1, 7, '#c8f9ce');
    }
  }
}

const frames = [
  {tool:'retroone_observe', note:['先看看探测车在哪里。','Take a look before sending an input.'], action:['观察画面','Observe']},
  {tool:'retroone_act', note:['截图 01 · 信标在车的右侧。','Image 01 · The beacon is to the right.'], action:['向右 150 ms','Right · 150 ms']},
  {tool:'retroone_observe', note:['已提交按键。再取一张截图核对位置。','Input sent. Take a new image to check the position.'], action:['核对新画面','Observe again']},
  {tool:'retroone_observe', note:['截图 02 · 探测车已靠近信标，灯亮了。','Image 02 · The rover reached the beacon and its light is on.'], action:['再试一次','Replay']}
];
let step = 0;
let roverX = startX;
let capturedX = startX;
const advance = document.getElementById('advance');
function render() {
  const current = frames[step];
  document.getElementById('demo-tool').textContent = current.tool;
  document.getElementById('demo-note').textContent = localize(...current.note);
  document.getElementById('demo-action').textContent = localize(...current.action);
  canvas.setAttribute('aria-label', capturedX === startX
    ? localize('探测车停在月面，信标在右侧。', 'The rover rests on the lunar surface. A beacon stands to its right.')
    : localize('探测车已向右移动，信标亮起绿灯。', 'The rover has moved to the right. The beacon glows green.'));
  drawScene(capturedX, step !== 0);
}
if (ctx) {
  render();
  advance.disabled = false;
  advance.addEventListener('click', () => {
    step = (step + 1) % frames.length;
    if (step === 0) roverX = startX;
    if (step === 2) roverX = beaconX - 25;
    if (step !== 2) capturedX = roverX;
    render();
  });
}
