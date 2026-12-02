// Drawing only: the garden's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. All art is flat canvas shapes:
// every plant, the watering can and the weather icons are drawn by hand,
// so the game loads no image at all.

import {
  BED_COUNT, CROPS, CROP_KEYS, FIELD, FONT, PALETTE, SEASON_DAYS,
  SEASON_NAME, THIRSTY_BELOW,
} from './config.js';
import { isBonusDay, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SIDEBAR = { x: 8, y: 72, width: 200, height: 640 };
const BED = { width: 320, height: 232, gapX: 24, gapY: 22, x0: 232, y0: 76 };
const TOOLBAR = { x: 224, y: 584, width: 1048, height: 116 };
const TOOL_BUTTONS = [
  { tool: 'hand', label: 'Hand', key: 'H' },
  { tool: 'water', label: 'Watering Can', key: 'W' },
  { tool: 'shovel', label: 'Shovel', key: 'S' },
];

/** Screen rectangles of the six beds, in logical field pixels. */
export const BED_RECTS = [];
for (let row = 0; row < 2; row += 1) {
  for (let col = 0; col < 3; col += 1) {
    BED_RECTS.push({
      x: BED.x0 + col * (BED.width + BED.gapX),
      y: BED.y0 + row * (BED.height + BED.gapY),
      width: BED.width,
      height: BED.height,
    });
  }
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/**
 * What a click at logical (x, y) hits: a bed, a seed card, a tool button,
 * the end-day button, or nothing. The renderer owns the layout, so the
 * hit test lives here beside the drawing.
 */
export function hitTest(state, selectedSeed, x, y) {
  for (let i = 0; i < BED_COUNT; i += 1) {
    if (inside(BED_RECTS[i], x, y)) return { type: 'bed', index: i };
  }
  for (let i = 0; i < CROP_KEYS.length; i += 1) {
    const card = { x: SIDEBAR.x + 10, y: 118 + i * 74, width: SIDEBAR.width - 20, height: 66 };
    if (inside(card, x, y)) return { type: 'seed', key: CROP_KEYS[i] };
    const buy = { x: SIDEBAR.x + SIDEBAR.width - 62, y: 118 + i * 74 + 36, width: 52, height: 24 };
    if (inside(buy, x, y)) return { type: 'buy', key: CROP_KEYS[i] };
  }
  for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
    const button = { x: TOOLBAR.x + 12 + i * 196, y: TOOLBAR.y + 10, width: 184, height: 96 };
    if (inside(button, x, y)) return { type: 'tool', tool: TOOL_BUTTONS[i].tool };
  }
  const endDay = { x: TOOLBAR.x + 612, y: TOOLBAR.y + 10, width: 200, height: 96 };
  if (inside(endDay, x, y)) return { type: 'endday' };
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Convert window pixels to logical field pixels (for the pointer). */
  function toField(px, py) {
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function roundRect(x, y, width, height, radius, fill, stroke) {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fillStyle = fill;
    context.fill();
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  /** A little sun icon: yellow disc with eight rays. */
  function drawSun(x, y, radius) {
    context.strokeStyle = '#f2a71b';
    context.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * (radius + 2), y + Math.sin(angle) * (radius + 2));
      context.lineTo(x + Math.cos(angle) * (radius + 7), y + Math.sin(angle) * (radius + 7));
      context.stroke();
    }
    circle(x, y, radius, '#f2c94c');
  }

  /** A little rain icon: grey cloud with three blue drops. */
  function drawRain(x, y, scale) {
    context.fillStyle = '#8b93a3';
    circle(x, y, 7 * scale, '#8b93a3');
    circle(x + 9 * scale, y - 3 * scale, 8 * scale, '#8b93a3');
    circle(x + 18 * scale, y, 7 * scale, '#8b93a3');
    context.fillRect(x - 2 * scale, y, 22 * scale, 5 * scale);
    context.fillStyle = PALETTE.water;
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.moveTo(x + (2 + i * 8) * scale, y + 12 * scale);
      context.lineTo(x + (5 + i * 8) * scale, y + 7 * scale);
      context.lineTo(x + (8 + i * 8) * scale, y + 12 * scale);
      context.closePath();
      context.fill();
    }
  }

  /** A watering can: body, spout, handle and falling drops. */
  function drawWateringCan(x, y, scale, tilt) {
    context.save();
    context.translate(x, y);
    context.rotate(tilt);
    context.scale(scale, scale);
    context.fillStyle = '#5b8c5a';
    context.beginPath();
    context.roundRect(-26, -18, 52, 40, 8);
    context.fill();
    context.fillStyle = '#4a7a49';
    context.beginPath();
    context.moveTo(26, -8);
    context.lineTo(52, -26);
    context.lineTo(58, -18);
    context.lineTo(30, 2);
    context.closePath();
    context.fill();
    circle(60, -24, 7, '#4a7a49');
    context.strokeStyle = '#3e6b3e';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(-14, -18, 16, Math.PI, Math.PI * 2);
    context.stroke();
    context.restore();
    context.fillStyle = PALETTE.water;
    for (let i = 0; i < 3; i += 1) {
      circle(x + 34 + i * 10, y + 26 + (i % 2) * 8, 3, PALETTE.water);
    }
  }

  /** One plant at its growth stage, rooted at (x, y) on the soil. */
  function drawCrop(cropKey, stage, x, y) {
    const crop = CROPS[cropKey];
    if (stage === 0) {
      for (let i = -1; i <= 1; i += 1) circle(x + i * 16, y, 4, crop.fruit);
      return;
    }
    // Stem and leaves, taller with every stage.
    const height = 18 + stage * 14;
    context.strokeStyle = crop.leaf;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x, y - height);
    context.stroke();
    ellipse(x - 14, y - height * 0.45, 13, 6, crop.leaf);
    ellipse(x + 14, y - height * 0.6, 13, 6, crop.leaf);
    if (stage === 1) return;
    ellipse(x - 18, y - height * 0.8, 16, 8, crop.leaf);
    ellipse(x + 18, y - height * 0.75, 16, 8, crop.leaf);
    if (stage === 2) return;
    // Flowering: five white petals around a gold centre.
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      circle(x + Math.cos(angle) * 10, y - height - 8 + Math.sin(angle) * 10, 6, '#ffffff');
    }
    circle(x, y - height - 8, 6, PALETTE.gold);
    if (stage === 3) return;
    // Ready: the crop's own fruit, ~40% bigger than before, big and
    // unmistakable next to the earlier stages.
    if (cropKey === 'radish') {
      ellipse(x, y - 8, 18, 24, crop.fruit);
      ellipse(x - 16, y - 34, 14, 7, crop.leaf);
      ellipse(x + 16, y - 34, 14, 7, crop.leaf);
    } else if (cropKey === 'lettuce') {
      circle(x, y - 16, 31, crop.fruit);
      circle(x - 14, y - 28, 17, '#8fd45f');
      circle(x + 14, y - 28, 17, '#8fd45f');
    } else if (cropKey === 'tomato') {
      circle(x - 19, y - height + 8, 15, crop.fruit);
      circle(x + 19, y - height + 3, 15, crop.fruit);
      circle(x, y - height - 16, 15, crop.fruit);
    } else {
      ellipse(x, y - 18, 42, 34, crop.fruit);
      context.strokeStyle = '#c96a12';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x, y - 36);
      context.quadraticCurveTo(x + 6, y - 44, x + 2, y - 48);
      context.stroke();
    }
  }

  /** One bed: soil, water bar, its crop, weeds, aphids and stage ribbon. */
  function drawBed(state, index) {
    const rect = BED_RECTS[index];
    const bed = state.beds[index];
    const wet = bed.water > THIRSTY_BELOW;
    roundRect(rect.x, rect.y, rect.width, rect.height, 14, wet ? PALETTE.soilWet : PALETTE.soilDry, PALETTE.bedEdge);
    // Furrows.
    context.strokeStyle = 'rgba(0,0,0,0.18)';
    context.lineWidth = 3;
    for (let i = 1; i < 4; i += 1) {
      const y = rect.y + (rect.height * i) / 4;
      context.beginPath();
      context.moveTo(rect.x + 14, y);
      context.lineTo(rect.x + rect.width - 14, y);
      context.stroke();
    }
    if (!wet) {
      // Dry cracks.
      context.strokeStyle = 'rgba(0,0,0,0.35)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(rect.x + 40, rect.y + 150);
      context.lineTo(rect.x + 70, rect.y + 175);
      context.lineTo(rect.x + 60, rect.y + 200);
      context.moveTo(rect.x + 230, rect.y + 160);
      context.lineTo(rect.x + 260, rect.y + 185);
      context.stroke();
      text('THIRSTY - water me!', rect.x + rect.width / 2, rect.y + 30, 17, '#fff3d6', 'center', true);
    }
    if (bed.crop !== null) {
      const stage = stageOf(bed.crop, bed.growth);
      if (stage === 4) {
        // Gold glow behind a ripe crop, so READY stands out at a glance.
        const glow = context.createRadialGradient(
          rect.x + rect.width / 2, rect.y + rect.height - 98, 4,
          rect.x + rect.width / 2, rect.y + rect.height - 98, 62,
        );
        glow.addColorStop(0, 'rgba(242,201,76,0.55)');
        glow.addColorStop(1, 'rgba(242,201,76,0)');
        context.fillStyle = glow;
        context.beginPath();
        context.arc(rect.x + rect.width / 2, rect.y + rect.height - 98, 62, 0, Math.PI * 2);
        context.fill();
      }
      drawCrop(bed.crop, stage, rect.x + rect.width / 2, rect.y + rect.height - 58);
      const label = stage === 4 ? 'READY!' : `${CROPS[bed.crop].name} - ${['Seed', 'Sprout', 'Growing', 'Flowering'][stage]}`;
      roundRect(rect.x + 12, rect.y + rect.height - 40, 150, 26, 8, stage === 4 ? PALETTE.gold : 'rgba(0,0,0,0.45)', null);
      text(label, rect.x + 87, rect.y + rect.height - 22, 15, stage === 4 ? '#4a2f1c' : '#ffffff', 'center', stage === 4);
      if (stage === 4) {
        // Sparkles on a ripe crop, bigger and more of them.
        context.fillStyle = '#fff8c9';
        for (const [dx, dy] of [[-58, -84], [-46, -70], [52, -84], [70, -40], [64, -108]]) {
          circle(rect.x + rect.width / 2 + dx, rect.y + rect.height - 58 + dy, 4, '#fff8c9');
        }
      }
    } else {
      text('Empty bed - plant a seed', rect.x + rect.width / 2, rect.y + rect.height / 2 - 6, 18, '#e8d9b8', 'center');
      text('Click a seed, then click here', rect.x + rect.width / 2, rect.y + rect.height / 2 + 20, 15, '#d9c49a', 'center');
    }
    if (bed.weed) {
      context.strokeStyle = PALETTE.weed;
      context.lineWidth = 4;
      for (const [dx, dy] of [[-120, 30], [120, 40], [-100, -70]]) {
        const wx = rect.x + rect.width / 2 + dx;
        const wy = rect.y + rect.height / 2 + dy;
        context.beginPath();
        context.moveTo(wx, wy);
        context.lineTo(wx - 8, wy - 22);
        context.moveTo(wx, wy);
        context.lineTo(wx, wy - 26);
        context.moveTo(wx, wy);
        context.lineTo(wx + 8, wy - 22);
        context.stroke();
      }
      // Small corner badge, top-left: the wide centred pill used to cover
      // the plant in the middle of the bed.
      roundRect(rect.x + 8, rect.y + 8, 78, 22, 7, 'rgba(0,0,0,0.55)', null);
      text('WEEDS!', rect.x + 47, rect.y + 24, 12, '#cfe8b8', 'center', true);
    }
    if (bed.aphids) {
      for (let i = 0; i < 5; i += 1) {
        circle(rect.x + rect.width / 2 - 30 + i * 15, rect.y + 78, 3, '#222222');
      }
      // Small corner badge, top-right, mirroring the weed badge.
      roundRect(rect.x + rect.width - 86, rect.y + 8, 78, 22, 7, 'rgba(0,0,0,0.55)', null);
      text('APHIDS!', rect.x + rect.width - 47, rect.y + 24, 12, '#ffe08a', 'center', true);
    }
    // Soil water bar along the bed's bottom edge.
    context.fillStyle = 'rgba(0,0,0,0.4)';
    context.fillRect(rect.x + 12, rect.y + rect.height - 12, rect.width - 24, 6);
    context.fillStyle = PALETTE.water;
    context.fillRect(rect.x + 12, rect.y + rect.height - 12, (rect.width - 24) * (bed.water / 100), 6);
  }

  /** The top bar: title, day and the season's calendar strip. */
  function drawTopBar(state) {
    roundRect(0, 0, FIELD.width, 64, 0, PALETTE.panel, PALETTE.panelEdge);
    drawSun(34, 32, 12);
    text('Sunny Patch', 56, 40, 28, PALETTE.text, 'left', true);
    text(`${SEASON_NAME} - Day ${state.day} of ${SEASON_DAYS}`, 250, 40, 20, PALETTE.muted, 'left');
    // Calendar: one cell per day of the season.
    const cellW = 34;
    const cellX0 = FIELD.width - SEASON_DAYS * cellW - 16;
    text('Season calendar', cellX0 - 12, 40, 16, PALETTE.muted, 'right');
    for (let day = 1; day <= SEASON_DAYS; day += 1) {
      const x = cellX0 + (day - 1) * cellW;
      const current = day === state.day;
      const past = day < state.day;
      roundRect(x, 10, cellW - 4, 44, 6, current ? PALETTE.gold : past ? '#e6dcc0' : '#ffffff', current ? '#c9930f' : PALETTE.panelEdge);
      text(String(day), x + (cellW - 4) / 2, 28, 15, PALETTE.text, 'center', current);
      if (state.weather[day - 1] === 'rain') drawRain(x + 6, 32, 0.55);
      else drawSun(x + (cellW - 4) / 2, 42, 5);
      // A gold dot marks the day a crop is the season's star.
      for (const key of CROP_KEYS) {
        if (isBonusDay(key, day)) {
          circle(x + (cellW - 4) / 2, 52, 2.5, CROPS[key].fruit);
        }
      }
    }
  }

  /** The left sidebar: seed inventory, harvest inventory, and hints. */
  function drawSidebar(state, selectedSeed) {
    roundRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.width, SIDEBAR.height, 12, PALETTE.panel, PALETTE.panelEdge);
    text('SEED INVENTORY', SIDEBAR.x + 14, SIDEBAR.y + 28, 16, PALETTE.muted, 'left', true);
    for (let i = 0; i < CROP_KEYS.length; i += 1) {
      const key = CROP_KEYS[i];
      const crop = CROPS[key];
      const y = SIDEBAR.y + 46 + i * 74;
      const selected = selectedSeed === key;
      roundRect(SIDEBAR.x + 10, y, SIDEBAR.width - 20, 66, 8, selected ? '#dff0c8' : '#ffffff', selected ? PALETTE.button : PALETTE.panelEdge);
      circle(SIDEBAR.x + 30, y + 22, 10, crop.fruit);
      text(`${i + 1} ${crop.name}`, SIDEBAR.x + 48, y + 20, 16, PALETTE.text, 'left', true);
      text(`${crop.days}d  $${crop.price}  x${state.seeds[key]}`, SIDEBAR.x + 48, y + 42, 14, PALETTE.muted, 'left');
      if (isBonusDay(key, state.day)) {
        text('STAR!', SIDEBAR.x + SIDEBAR.width - 22, y + 20, 12, '#c9930f', 'right', true);
      }
      roundRect(SIDEBAR.x + SIDEBAR.width - 62, y + 36, 52, 24, 6, PALETTE.button, PALETTE.buttonEdge);
      text(`Buy $${crop.seedCost}`, SIDEBAR.x + SIDEBAR.width - 36, y + 53, 12, '#ffffff', 'center', true);
    }
    const hy = SIDEBAR.y + 46 + 4 * 74 + 8;
    text('HARVEST INVENTORY', SIDEBAR.x + 14, hy, 16, PALETTE.muted, 'left', true);
    let row = 0;
    for (const key of CROP_KEYS) {
      const y = hy + 24 + row * 22;
      circle(SIDEBAR.x + 24, y - 4, 7, CROPS[key].fruit);
      text(`${CROPS[key].name}: ${state.harvest[key]}`, SIDEBAR.x + 38, y + 2, 15, PALETTE.text, 'left');
      row += 1;
    }
    text(`Earned this season: $${state.earned}`, SIDEBAR.x + 14, hy + 24 + 4 * 22 + 12, 15, PALETTE.text, 'left', true);
    text('Keys: 1-4 seeds, W can,', SIDEBAR.x + 14, SIDEBAR.y + SIDEBAR.height - 52, 13, PALETTE.muted, 'left');
    text('S shovel, H hand, N end day', SIDEBAR.x + 14, SIDEBAR.y + SIDEBAR.height - 32, 13, PALETTE.muted, 'left');
    text('Click a bed to use the tool.', SIDEBAR.x + 14, SIDEBAR.y + SIDEBAR.height - 12, 13, PALETTE.muted, 'left');
  }

  /** The bottom toolbar: tools (the watering can among them) and End Day. */
  function drawToolbar(state, tool) {
    roundRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.width, TOOLBAR.height, 12, PALETTE.panel, PALETTE.panelEdge);
    for (let i = 0; i < TOOL_BUTTONS.length; i += 1) {
      const button = TOOL_BUTTONS[i];
      const x = TOOLBAR.x + 12 + i * 196;
      const y = TOOLBAR.y + 10;
      const selected = tool === button.tool;
      roundRect(x, y, 184, 96, 10, selected ? '#dff0c8' : '#ffffff', selected ? PALETTE.button : PALETTE.panelEdge);
      if (button.tool === 'water') drawWateringCan(x + 52, y + 44, 0.85, -0.15);
      else if (button.tool === 'shovel') {
        context.strokeStyle = '#7a5a35';
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(x + 30, y + 78);
        context.lineTo(x + 66, y + 30);
        context.stroke();
        context.fillStyle = '#9aa0a6';
        context.beginPath();
        context.ellipse(x + 74, y + 24, 16, 10, -0.7, 0, Math.PI * 2);
        context.fill();
      } else {
        // A hand: palm and fingers, drawn as rounded shapes.
        context.fillStyle = '#f2c89b';
        roundRect(x + 30, y + 34, 46, 34, 10, '#f2c89b', null);
        for (let f = 0; f < 4; f += 1) roundRect(x + 32 + f * 11, y + 18, 9, 22, 4, '#f2c89b', null);
      }
      text(button.label, x + 92, y + 88, 16, PALETTE.text, 'center', selected);
      text(`[${button.key}]`, x + 168, y + 24, 13, PALETTE.muted, 'right');
    }
    const ex = TOOLBAR.x + 612;
    const ey = TOOLBAR.y + 10;
    roundRect(ex, ey, 200, 96, 10, PALETTE.gold, '#c9930f');
    drawSun(ex + 34, ey + 48, 13);
    text('End Day', ex + 100, ey + 46, 24, '#4a2f1c', 'center', true);
    text('[N] - crops grow', ex + 100, ey + 74, 14, '#6b5316', 'center');
    circle(TOOLBAR.x + TOOLBAR.width - 92, TOOLBAR.y + 58, 26, PALETTE.gold);
    text('$', TOOLBAR.x + TOOLBAR.width - 92, TOOLBAR.y + 66, 28, '#8a6d1b', 'center', true);
    text(String(state.coins), TOOLBAR.x + TOOLBAR.width - 56, TOOLBAR.y + 58, 30, PALETTE.text, 'left', true);
    text('coins', TOOLBAR.x + TOOLBAR.width - 56, TOOLBAR.y + 82, 14, PALETTE.muted, 'left');
  }

  function drawPanel(title, lines, prompt) {
    const height = 150 + lines.length * 32;
    const width = 640;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    roundRect(x, y, width, height, 16, PALETTE.panel, PALETTE.panelEdge);
    text(title, FIELD.width / 2, y + 62, 42, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 32, 19, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 20, PALETTE.button, 'center', true);
  }

  /** Paint one frame: the garden, then the HUD or a panel for the screen. */
  function draw(state, screen, best, tool, selectedSeed, pointer) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    // Grass.
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 64, FIELD.width, FIELD.height - 64);
    context.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = ((i * 173) % 1240) + 20;
      const gy = 90 + ((i * 97) % 580);
      ellipse(gx, gy, 14, 5, PALETTE.grassDark);
    }
    drawTopBar(state);
    drawSidebar(state, selectedSeed);
    for (let i = 0; i < BED_COUNT; i += 1) drawBed(state, i);
    drawToolbar(state, tool);
    // The tool in hand follows the pointer over the garden.
    if (screen === SCREEN_PLAY && pointer.inside) {
      if (tool === 'water') drawWateringCan(pointer.x, pointer.y - 10, 1, -0.2);
      else if (tool === 'shovel') {
        context.strokeStyle = '#7a5a35';
        context.lineWidth = 5;
        context.beginPath();
        context.moveTo(pointer.x - 14, pointer.y + 16);
        context.lineTo(pointer.x + 10, pointer.y - 12);
        context.stroke();
        context.fillStyle = '#9aa0a6';
        context.beginPath();
        context.ellipse(pointer.x + 16, pointer.y - 18, 12, 8, -0.7, 0, Math.PI * 2);
        context.fill();
      }
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('Sunny Patch', [
        'Plant seeds, water them, and harvest before the season ends.',
        'Radishes are quick, pumpkins pay big - watch the calendar',
        'for each crop\'s star days, when it pays half as much again.',
        'Rain waters every bed for free. Weeds and aphids slow growth,',
        'so keep the shovel handy.',
        best > 0 ? `Best harvest so far: $${best}` : '',
      ], 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden will wait for you.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_OVER) {
      drawPanel('Season Over!', [
        `You harvested ${state.harvested} crops and earned $${state.earned}.`,
        `Final coins: $${state.coins}   Best: $${best}`,
        state.earned >= 150 ? 'A bumper harvest - the village feasts tonight!' : 'A quiet season - next spring will be better.',
      ], 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
