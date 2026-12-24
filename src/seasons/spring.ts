import { cardUnder, cornerDrop, random, runScene, type Card, type Stage } from './stage';

const AREA_PER_PETAL = 40000; // px² of screen per petal; smaller = more petals
const MAX_PETALS = 40;
const SIZE = [4, 6.5] as const; // px from the middle of a petal to its tip
const STEM = [11, 21] as const; // px, height of a flower; must stay below ABOVE - 6
const MIN_GAP = 26; // px between two flowers; larger = fewer flowers
const FADE = 1.6; // seconds a petal needs to disappear after landing
const GROW = 4; // seconds a flower needs to open
const ABOVE = 32; // px of canvas above the card's top edge

const PETAL_COLORS = ['--petal-1', '--petal-2'];
const FLOWER_COLORS = ['--flower-1', '--flower-2', '--flower-3', '--flower-4'];

// Outline of a cherry petal, 2 units high, with the notch at the top
const PETAL = new Path2D('M0 1C-.8.5-.85-.55-.3-1L0-.72L.3-1C.85-.55.8.5 0 1Z');

interface Petal {
  x: number;
  y: number;
  size: number;
  color: number;
  speed: number;
  angle: number;
  spin: number;
  swing: number;
  swingSpeed: number;
  flip: number;
  flipSpeed: number;
}

interface Landed {
  petal: Petal;
  at: number; // position along the card, 0 to 1
  time: number; // ms
}

interface Flower {
  at: number;
  time: number; // ms, start of growth
  height: number;
  lean: number; // px the tip stands to the side without wind
  color: number;
  petals: number;
  radius: number;
  leafSide: number;
  phase: number;
}

const pick = (length: number) => Math.floor(Math.random() * length);

// 0 to 1 between the moments `from` and `to`, with a soft end
function ease(value: number, from: number, to: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return 1 - (1 - t) ** 3;
}

function newPetal({ width, height }: Stage): Petal {
  return {
    x: random(0, width),
    y: random(-height, -15),
    size: random(...SIZE),
    color: pick(PETAL_COLORS.length),
    speed: random(20, 36),
    angle: random(0, Math.PI * 2),
    spin: random(-0.6, 0.6),
    swing: random(0, Math.PI * 2),
    swingSpeed: random(0.9, 1.6),
    flip: random(0, Math.PI * 2),
    flipSpeed: random(0.6, 1.5),
  };
}

function newFlower(at: number, time: number): Flower {
  return {
    at,
    time,
    height: random(...STEM),
    lean: random(-4, 4),
    color: pick(FLOWER_COLORS.length),
    petals: 5 + pick(2),
    radius: random(3.2, 4.4),
    leafSide: Math.random() < 0.5 ? -1 : 1,
    phase: random(0, Math.PI * 2),
  };
}

export function start() {
  const landed = new Map<Card, Landed[]>();
  const flowers = new Map<Card, Flower[]>();
  let petals: Petal[] = [];
  let petalColors: string[] = [];
  let flowerColors: string[] = [];
  let stemColor = '';
  let centerColor = '';

  function drawPetal(ctx: CanvasRenderingContext2D, petal: Petal, x: number, y: number, alpha: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(petal.angle);
    ctx.scale(petal.size * Math.max(0.2, Math.abs(Math.cos(petal.flip))), petal.size);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = petalColors[petal.color];
    ctx.fill(PETAL);
    ctx.restore();
  }

  function drawFlower(card: Card, flower: Flower, now: number, wind: number) {
    const { ctx } = card;
    const age = (now - flower.time) / 1000 / GROW;
    const stem = ease(age, 0, 0.6);
    const leaf = ease(age, 0.35, 0.75);
    const bloom = ease(age, 0.55, 1);
    if (stem <= 0) return;

    const x = flower.at * card.width;
    const y = ABOVE + cornerDrop(card, x) + 1;
    const height = flower.height * stem;
    const sway = (wind * 0.16 + Math.sin(now / 900 + flower.phase) * 1.1) * stem;
    const tipX = x + flower.lean * stem + sway;
    const tipY = y - height;
    const bendX = x + sway * 0.2;
    const bendY = y - height * 0.55;

    ctx.strokeStyle = stemColor;
    ctx.fillStyle = stemColor;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(bendX, bendY, tipX, tipY);
    ctx.stroke();

    if (leaf > 0) {
      const length = 5.5 * leaf;
      ctx.beginPath();
      ctx.ellipse(
        x + (flower.leafSide * length) / 1.4,
        y - height * 0.3 - length * 0.35,
        length,
        length * 0.36,
        -flower.leafSide * 0.6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    if (bloom > 0) {
      const r = flower.radius * bloom;
      ctx.fillStyle = flowerColors[flower.color];
      for (let i = 0; i < flower.petals; i++) {
        const angle = flower.phase + (i / flower.petals) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(tipX + Math.cos(angle) * r * 0.75, tipY + Math.sin(angle) * r * 0.75, r * 0.72, r * 0.5, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerColor;
      ctx.beginPath();
      ctx.arc(tipX, tipY, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function land(card: Card, petal: Petal, now: number) {
    const x = Math.min(Math.max(petal.x + scrollX - card.left, 14), card.width - 14);
    const at = x / card.width;
    landed.set(card, [...(landed.get(card) ?? []), { petal, at, time: now }]);

    const list = flowers.get(card) ?? [];
    flowers.set(card, list);
    const free = list.every((flower) => Math.abs(flower.at - at) * card.width >= MIN_GAP);
    if (free) list.push(newFlower(at, now + FADE * 600));
  }

  function drawCard(card: Card, now: number, wind: number) {
    card.ctx.clearRect(0, 0, card.width, ABOVE + 20);
    for (const flower of flowers.get(card) ?? []) drawFlower(card, flower, now, wind);

    const fresh = (landed.get(card) ?? []).filter(({ time }) => now - time < FADE * 1000);
    landed.set(card, fresh);
    for (const { petal, at, time } of fresh) {
      const x = at * card.width;
      const alpha = 1 - ease((now - time) / 1000, FADE * 0.3, FADE);
      drawPetal(card.ctx, petal, x, ABOVE + cornerDrop(card, x) - 1, alpha);
    }
  }

  return runScene({
    above: ABOVE,
    below: 20,

    onResize(stage) {
      const count = Math.min(MAX_PETALS, Math.round((stage.width * stage.height) / AREA_PER_PETAL));
      petals = Array.from({ length: count }, (_, i) => petals[i] ?? newPetal(stage));
    },

    // Cards on screen are drawn in every frame, so there is nothing to do here
    onCardResize() {},

    onTheme(color) {
      petalColors = PETAL_COLORS.map(color);
      flowerColors = FLOWER_COLORS.map(color);
      stemColor = color('--stem');
      centerColor = color('--flower-center');
    },

    onFrame(stage, now, dt) {
      const wind = Math.sin(now / 6000) * 14 + Math.sin(now / 2300) * 8;

      petals = petals.map((petal) => {
        const before = petal.y;
        petal.swing += petal.swingSpeed * dt;
        petal.flip += petal.flipSpeed * dt;
        petal.angle += (petal.spin + Math.cos(petal.swing) * 0.6) * dt;
        const swing = Math.cos(petal.swing);
        petal.x += (wind + swing * 30) * dt;
        petal.y += petal.speed * (0.6 + 0.6 * swing ** 2) * dt;
        if (petal.x < -10) petal.x = stage.width + 10;
        if (petal.x > stage.width + 10) petal.x = -10;

        const card = cardUnder(stage, petal.x, before, petal.y);
        if (card) land(card, petal, now);
        if (card || petal.y > stage.height + 10) return { ...newPetal(stage), y: random(-80, -15) };

        drawPetal(stage.ctx, petal, petal.x, petal.y, 0.9);
        return petal;
      });

      for (const card of stage.cards) {
        const y = card.top - scrollY;
        if (y > -20 && y < stage.height + ABOVE) drawCard(card, now, wind);
      }
    },
  });
}
