import { cornerDrop, random, runScene, type Card, type Stage } from './stage';

// Dark theme: fireflies
const AREA_PER_FIREFLY = 68000; // px² of screen per firefly; smaller = more fireflies
const MAX_FIREFLIES = 24;
const REST_EVERY = [20, 80] as const; // seconds a firefly flies before it looks for a card
const REST_LENGTH = [5, 9] as const; // seconds it sits there
const REACH = 350; // px, how far away a card may be
const GLOW = 16; // px, radius of the light

// Light theme: dandelion seeds
const AREA_PER_SEED = 60000;
const MAX_SEEDS = 26;
const SEED_SIZE = [7, 11] as const; // px, radius of the umbrella

const ROOM = 24; // px of card canvas above and below the card's top edge

interface Firefly {
  x: number;
  y: number;
  heading: number;
  speed: number;
  pulse: number; // current phase of the blinking
  pulseSpeed: number;
  restAt: number; // ms, when it looks for a card
  leaveAt: number; // ms, when it flies away again
  card?: Card; // where it sits or flies to
  at: number; // position along that card, 0 to 1
  sitting: boolean;
}

interface Seed {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  tilt: number;
}

function newFirefly({ width, height }: Stage, now: number): Firefly {
  return {
    x: random(0, width),
    y: random(0, height),
    heading: random(0, Math.PI * 2),
    speed: random(14, 30),
    pulse: random(0, Math.PI * 2),
    pulseSpeed: random(1.1, 1.9),
    restAt: now + random(5, REST_EVERY[1]) * 1000,
    leaveAt: 0,
    at: 0,
    sitting: false,
  };
}

function newSeed({ width, height }: Stage): Seed {
  return {
    x: random(0, width),
    y: random(0, height) + height * 0.3,
    size: random(...SEED_SIZE),
    speed: random(10, 22),
    phase: random(0, Math.PI * 2),
    tilt: 0,
  };
}

function createGlow(color: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, color);
  light.addColorStop(1, 'transparent');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

export function start() {
  let night = false;
  let fireflies: Firefly[] = [];
  let seeds: Seed[] = [];
  let glow = createGlow('#fff');
  let lightColor = '';
  let bodyColor = '';
  let fluffColor = '';
  let seedColor = '';

  function populate(stage: Stage) {
    const area = stage.width * stage.height;
    const now = performance.now();
    const flying = night ? Math.min(MAX_FIREFLIES, Math.round(area / AREA_PER_FIREFLY)) : 0;
    const floating = night ? 0 : Math.min(MAX_SEEDS, Math.round(area / AREA_PER_SEED));
    fireflies = Array.from({ length: flying }, (_, i) => fireflies[i] ?? newFirefly(stage, now));
    seeds = Array.from({ length: floating }, (_, i) => seeds[i] ?? newSeed(stage));
  }

  function drawFirefly(ctx: CanvasRenderingContext2D, firefly: Firefly, x: number, y: number) {
    const light = Math.max(0, Math.sin(firefly.pulse));
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = light * 0.6;
    ctx.drawImage(glow, x - GLOW, y - GLOW, GLOW * 2, GLOW * 2);
    ctx.globalAlpha = light;
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawSeed(ctx: CanvasRenderingContext2D, seed: Seed) {
    const { size } = seed;
    ctx.save();
    ctx.translate(seed.x, seed.y);
    ctx.rotate(seed.tilt);
    ctx.strokeStyle = fluffColor;
    ctx.fillStyle = fluffColor;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, size * 1.3);
    const hairs = 9;
    for (let i = 0; i < hairs; i++) {
      const angle = (i / (hairs - 1) - 0.5) * 2.7;
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.sin(angle) * size * 0.6, -Math.cos(angle) * size * 0.4, Math.sin(angle) * size, -Math.cos(angle) * size * 0.8);
    }
    ctx.stroke();
    ctx.fillStyle = seedColor;
    ctx.beginPath();
    ctx.ellipse(0, size * 1.45, 1.1, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // A place on a card that is on screen and not far below the firefly
  function chooseCard(stage: Stage, firefly: Firefly) {
    const near = stage.cards.filter((card) => {
      const x = firefly.x - card.left + scrollX;
      const y = card.top - scrollY;
      return x > 0 && x < card.width && y > firefly.y + 10 && y < Math.min(firefly.y + REACH, stage.height - 20);
    });
    firefly.card = near[Math.floor(Math.random() * near.length)];
    if (!firefly.card) return;
    const x = firefly.x - firefly.card.left + scrollX + random(-150, 150);
    firefly.at = Math.min(0.95, Math.max(0.05, x / firefly.card.width));
  }

  function takeOff(firefly: Firefly, now: number) {
    firefly.card = undefined;
    firefly.sitting = false;
    firefly.heading = -Math.PI / 2 + random(-0.8, 0.8);
    firefly.restAt = now + random(...REST_EVERY) * 1000;
  }

  function moveFirefly(stage: Stage, firefly: Firefly, now: number, dt: number) {
    firefly.pulse += firefly.pulseSpeed * dt * (firefly.sitting ? 2 : 1);

    if (!firefly.card && now > firefly.restAt) {
      chooseCard(stage, firefly);
      if (!firefly.card) firefly.restAt = now + 5000;
    }

    if (firefly.card) {
      const { card } = firefly;
      const along = firefly.at * card.width;
      const x = card.left - scrollX + along;
      const y = card.top - scrollY + cornerDrop(card, along) - 1.5;
      if (firefly.sitting) {
        Object.assign(firefly, { x, y });
        if (now > firefly.leaveAt) takeOff(firefly, now);
        return;
      }
      const distance = Math.hypot(x - firefly.x, y - firefly.y);
      if (distance < 3) {
        firefly.sitting = true;
        firefly.leaveAt = now + random(...REST_LENGTH) * 1000;
        return;
      }
      // Turn towards the card, more directly when it is close
      const turn = Math.atan2(y - firefly.y, x - firefly.x) - firefly.heading;
      firefly.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * (distance < 60 ? 8 : 2));
      firefly.heading += Math.sin(now / 500 + firefly.speed) * dt * Math.min(1.5, distance / 60);
    } else {
      firefly.heading += (Math.sin(now / 1300 + firefly.speed * 7) + random(-1.5, 1.5)) * dt;
    }

    const speed = firefly.speed * (firefly.card ? 1.5 : 1);
    firefly.x += Math.cos(firefly.heading) * speed * dt;
    firefly.y += Math.sin(firefly.heading) * speed * dt * 0.8;
    if (firefly.x < -GLOW) firefly.x = stage.width + GLOW;
    if (firefly.x > stage.width + GLOW) firefly.x = -GLOW;
    if (firefly.y < -GLOW) firefly.y = stage.height + GLOW;
    if (firefly.y > stage.height + GLOW) firefly.y = -GLOW;
  }

  return runScene({
    above: ROOM,
    below: ROOM,
    onResize: populate,
    onCardResize() {},

    onTheme(color, stage) {
      night = document.documentElement.dataset.theme === 'dark';
      lightColor = color('--firefly-light');
      bodyColor = color('--firefly-body');
      fluffColor = color('--dandelion-fluff');
      seedColor = color('--dandelion-seed');
      if (night) glow = createGlow(lightColor);
      populate(stage);
    },

    onFrame(stage, now, dt) {
      for (const card of stage.cards) card.ctx.clearRect(0, 0, card.width, ROOM * 2);

      for (const firefly of fireflies) {
        moveFirefly(stage, firefly, now, dt);
        // Sitting fireflies are drawn on the card, so they scroll with it
        if (firefly.sitting && firefly.card) {
          const x = firefly.at * firefly.card.width;
          drawFirefly(firefly.card.ctx, firefly, x, ROOM + cornerDrop(firefly.card, x) - 1.5);
        } else {
          drawFirefly(stage.ctx, firefly, firefly.x, firefly.y);
        }
      }

      const gust = Math.max(0, Math.sin(now / 5000)) ** 6 * 70;
      const wind = 8 + Math.sin(now / 7000) * 10 + gust;
      for (const seed of seeds) {
        const sway = Math.sin(now / 1500 + seed.phase);
        seed.x += (wind + sway * 9) * dt;
        seed.y -= seed.speed * (1 + sway * 0.25) * dt;
        seed.tilt += (wind / 110 + sway * 0.18 - seed.tilt) * Math.min(1, dt * 2);
        if (seed.x > stage.width + 20) seed.x = -20;
        if (seed.x < -20) seed.x = stage.width + 20;
        if (seed.y < -30) Object.assign(seed, newSeed(stage), { y: stage.height + random(20, 80) });
        drawSeed(stage.ctx, seed);
      }
    },
  });
}
