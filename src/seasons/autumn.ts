import { cardUnder, cornerDrop, random, runScene, type Card, type Stage } from './stage';

const AREA_PER_LEAF = 45000; // px² of screen per leaf; smaller = more leaves
const MAX_LEAVES = 35;
const MAX_ON_CARD = 12; // when a card is full, its oldest leaf slides off
const SIZE = [7, 11] as const; // px from the middle of a leaf to its tip
const GUST_EVERY = [25, 40] as const; // seconds between two gusts of wind
const GUST_SPEED = 260; // px per second
const GUST_LENGTH = 2.5; // seconds
const LIFT_CHANCE = 0.7; // share of the leaves on cards that a gust picks up

const SETTLE = 0.5; // seconds a leaf needs to lie down after landing
const COLORS = ['--leaf-1', '--leaf-2', '--leaf-3', '--leaf-4'];

// Leaf outlines, about 2 units high, tip at the top, stem at the bottom
const SHAPES = [
  // beech
  'M0-1C.62-.62.62.42 0 .75C-.62.42-.62-.62 0-1Z',
  // maple
  'M0-1L.15-.64L.35-.74L.31-.34L.58-.54L.66-.36L.95-.33L.78-.08L.88.06L.45.32L.5.5L0 .42L-.5.5L-.45.32L-.88.06L-.78-.08L-.95-.33L-.66-.36L-.58-.54L-.31-.34L-.35-.74L-.15-.64Z',
  // oak
  'M0-1C.3-1 .36-.74.22-.6C.52-.66.6-.32.32-.2C.62-.22.64.16.34.24C.46.44.24.66 0 .72C-.24.66-.46.44-.34.24C-.64.16-.62-.22-.32-.2C-.6-.32-.52-.66-.22-.6C-.36-.74-.3-1 0-1Z',
].map((path) => new Path2D(path));
const VEIN = new Path2D('M0-.7L0 1.15');

interface Leaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  shape: Path2D;
  color: number;
  speed: number; // px per second when falling freely
  angle: number;
  spin: number;
  swing: number; // current phase of the left-right swing
  swingSpeed: number;
  flip: number; // current phase of turning over
  flipSpeed: number;
  loose: boolean; // blown off a card, does not land again
}

interface Resting {
  leaf: Leaf;
  at: number; // position along the card, 0 to 1
  landed: number; // time in ms
  fromFlip: number;
  toAngle: number;
  toFlip: number;
  liftAt: number; // time in ms when a gust picks it up
}

const pick = (length: number) => Math.floor(Math.random() * length);

function newLeaf({ width, height }: Stage): Leaf {
  const speed = random(32, 55);
  return {
    x: random(0, width),
    y: random(-height, -20),
    vx: 0,
    vy: speed,
    size: random(...SIZE),
    shape: SHAPES[pick(SHAPES.length)],
    color: pick(COLORS.length),
    speed,
    angle: random(0, Math.PI * 2),
    spin: random(-0.7, 0.7),
    swing: random(0, Math.PI * 2),
    swingSpeed: random(1.2, 2),
    flip: random(0, Math.PI * 2),
    flipSpeed: random(0.8, 2),
    loose: false,
  };
}

export function start() {
  const resting = new Map<Card, Resting[]>();
  let leaves: Leaf[] = [];
  let count = 0;
  let colors: string[] = [];
  let veinColor = '';
  let gustStart = performance.now() + random(...GUST_EVERY) * 1000;
  let gustDirection = 1;
  let gustScheduled = false;

  // `flip` is 1 for the front, -1 for the back, 0 when seen from the side
  function drawLeaf(ctx: CanvasRenderingContext2D, leaf: Leaf, x: number, y: number, angle: number, flip: number) {
    const width = Math.max(0.12, Math.abs(flip));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(leaf.size * width, leaf.size);
    ctx.fillStyle = colors[leaf.color];
    ctx.globalAlpha = flip < 0 ? 0.75 : 1;
    ctx.fill(leaf.shape);
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = 0.1;
    ctx.stroke(VEIN);
    ctx.restore();
  }

  function land(card: Card, leaf: Leaf, now: number) {
    const list = resting.get(card) ?? [];
    resting.set(card, list);
    // Lie down on the side that is closer to the current angle
    const side = Math.sin(leaf.angle) >= 0 ? 1 : -1;
    const turns = Math.round((leaf.angle - (side * Math.PI) / 2) / (Math.PI * 2)) * Math.PI * 2;
    const flip = Math.cos(leaf.flip);
    list.push({
      leaf,
      at: (leaf.x + scrollX - card.left) / card.width,
      landed: now,
      fromFlip: flip,
      toAngle: turns + (side * Math.PI) / 2 + random(-0.3, 0.3),
      toFlip: (flip < 0 ? -1 : 1) * random(0.45, 0.8),
      liftAt: Infinity,
    });
    const waiting = list.filter((rest) => rest.liftAt === Infinity);
    if (waiting.length > MAX_ON_CARD) waiting[0].liftAt = now;
  }

  function position(card: Card, { at, leaf }: Resting) {
    const x = Math.min(Math.max(at * card.width, leaf.size + 2), card.width - leaf.size - 2);
    return { x, y: cornerDrop(card, x) - leaf.size * 0.25 };
  }

  function drawCard(card: Card, now: number) {
    const { ctx, width } = card;
    ctx.clearRect(0, 0, width, 60);
    for (const rest of resting.get(card) ?? []) {
      const t = Math.min(1, (now - rest.landed) / 1000 / SETTLE);
      const ease = 1 - (1 - t) ** 3;
      const { x, y } = position(card, rest);
      const angle = rest.leaf.angle + (rest.toAngle - rest.leaf.angle) * ease;
      const flip = rest.fromFlip + (rest.toFlip - rest.fromFlip) * ease;
      drawLeaf(ctx, rest.leaf, x, 30 + y, angle, flip);
    }
  }

  // Moves leaves from a card back into the air
  function liftOff(card: Card, now: number, gust: number) {
    const list = resting.get(card) ?? [];
    const lifted = list.filter((rest) => rest.liftAt <= now);
    if (lifted.length === 0) return false;
    for (const rest of lifted) {
      const { x, y } = position(card, rest);
      Object.assign(rest.leaf, {
        x: x + card.left - scrollX,
        y: y + card.top - scrollY,
        vx: gust || random(-30, 30),
        vy: gust ? random(-150, -80) : -45,
        angle: rest.toAngle,
        flip: Math.acos(rest.toFlip),
        loose: true,
      });
      leaves.push(rest.leaf);
    }
    resting.set(card, list.filter((rest) => rest.liftAt > now));
    return true;
  }

  function wind(stage: Stage, now: number) {
    const breeze = Math.sin(now / 7000) * 12;
    const t = (now - gustStart) / 1000 / GUST_LENGTH;
    if (t < 0) return { breeze, gust: 0 };

    if (!gustScheduled) {
      gustScheduled = true;
      gustDirection = Math.random() < 0.5 ? -1 : 1;
      // The gust crosses the screen, so leaves lift one after another
      for (const card of stage.cards) {
        for (const rest of resting.get(card) ?? []) {
          if (Math.random() > LIFT_CHANCE) continue;
          const across = (card.left + rest.at * card.width) / stage.width;
          const delay = (gustDirection > 0 ? across : 1 - across) * 0.45 + random(0.1, 0.3);
          rest.liftAt = gustStart + delay * GUST_LENGTH * 1000;
        }
      }
    }
    if (t >= 1) {
      gustScheduled = false;
      gustStart = now + random(...GUST_EVERY) * 1000;
      return { breeze, gust: 0 };
    }
    return { breeze, gust: Math.sin(t * Math.PI) * GUST_SPEED * gustDirection };
  }

  return runScene({
    above: 30,
    below: 30,

    onResize(stage) {
      count = Math.min(MAX_LEAVES, Math.round((stage.width * stage.height) / AREA_PER_LEAF));
      leaves = leaves.slice(0, count);
      while (leaves.length < count) leaves.push(newLeaf(stage));
    },

    onCardResize(card) {
      drawCard(card, performance.now());
    },

    onTheme(color, stage) {
      colors = COLORS.map(color);
      veinColor = color('--leaf-vein');
      stage.cards.forEach((card) => drawCard(card, performance.now()));
    },

    onFrame(stage, now, dt) {
      const { breeze, gust } = wind(stage, now);

      for (const card of stage.cards) {
        const lifted = liftOff(card, now, gust);
        const settling = resting.get(card)?.some((rest) => now - rest.landed < SETTLE * 1000 + 100);
        if (lifted || settling) drawCard(card, now);
      }

      leaves = leaves.filter((leaf) => {
        const before = leaf.y;
        leaf.swing += leaf.swingSpeed * dt;
        leaf.flip += leaf.flipSpeed * dt * (gust ? 2.5 : 1);
        leaf.angle += (leaf.spin + Math.cos(leaf.swing) * 0.8 + gust / 90) * dt;

        // Fast in the middle of a swing, slow at its ends
        const swing = Math.cos(leaf.swing);
        const targetX = breeze + gust + swing * 45;
        const targetY = leaf.speed * (0.55 + 0.75 * swing ** 2);
        leaf.vx += (targetX - leaf.vx) * Math.min(1, dt * 2.5);
        leaf.vy += (targetY - leaf.vy) * Math.min(1, dt * 2.5);
        leaf.x += leaf.vx * dt;
        leaf.y += leaf.vy * dt;

        const card = leaf.loose ? undefined : cardUnder(stage, leaf.x, before, leaf.y);
        const outside = leaf.x < -30 || leaf.x > stage.width + 30;
        if (card) land(card, leaf, now);
        if (card || leaf.y > stage.height + 20 || (outside && leaf.loose)) return false;
        if (outside) leaf.x = leaf.x < 0 ? stage.width + 25 : -25;

        drawLeaf(stage.ctx, leaf, leaf.x, leaf.y, leaf.angle, Math.cos(leaf.flip));
        return true;
      });
      while (leaves.length < count) leaves.push({ ...newLeaf(stage), y: random(-120, -20) });
    },
  });
}
