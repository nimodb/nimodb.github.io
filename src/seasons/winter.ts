import { cardUnder, cornerDrop, random, runScene, type Card, type Stage } from './stage';

const AREA_PER_FLAKE = 8000; // px² of screen per flake; smaller = more snow
const MAX_FLAKES = 200;
const MAX_DEPTH = 9; // px
const STEP = 4; // px between two height samples of a pile
const ROOM = 16; // px of canvas above the card's top edge, must be larger than MAX_DEPTH

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

function newFlake({ width, height }: Stage): Flake {
  const r = random(0.7, 2.3);
  return { x: random(0, width), y: random(-height, 0), r, speed: 18 + r * 20, phase: random(0, Math.PI * 2) };
}

export function start() {
  const piles = new Map<Card, number[]>(); // snow heights along each card
  let flakes: Flake[] = [];
  let flakeColor = '';
  let pileColor = '';

  function drawPile(card: Card) {
    const { ctx, width } = card;
    const heights = piles.get(card) ?? [];
    const end = heights.length - 1;
    const x = (i: number) => (i / end) * width;
    ctx.clearRect(0, 0, width, ROOM + 20);
    ctx.fillStyle = pileColor;
    ctx.beginPath();
    for (let i = 0; i <= end; i++) ctx.lineTo(x(i), ROOM + cornerDrop(card, x(i)) - heights[i]);
    for (let i = end; i >= 0; i--) ctx.lineTo(x(i), ROOM + cornerDrop(card, x(i)) + Math.min(1, heights[i]));
    ctx.fill();
  }

  function addSnow(card: Card, at: number, r: number) {
    const heights = piles.get(card) ?? [];
    const end = heights.length - 1;
    const center = (at / card.width) * end;
    const reach = 5;
    for (let i = Math.max(0, Math.ceil(center - reach)); i <= Math.min(end, center + reach); i++) {
      const bump = (1 + Math.cos(((i - center) / reach) * Math.PI)) / 2;
      const edge = Math.min(1, (Math.min(i, end - i) * STEP) / 20);
      const room = 1 - heights[i] / (MAX_DEPTH * edge || 1);
      heights[i] += Math.max(0, bump * r * 0.7 * edge * room);
    }
    drawPile(card);
  }

  return runScene({
    above: ROOM,
    below: 20,

    onResize(stage) {
      const count = Math.min(MAX_FLAKES, Math.round((stage.width * stage.height) / AREA_PER_FLAKE));
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? newFlake(stage));
    },

    onCardResize(card) {
      const old = piles.get(card) ?? [];
      const samples = Math.max(2, Math.round(card.width / STEP) + 1);
      piles.set(
        card,
        Array.from({ length: samples }, (_, i) => old[Math.round((i / (samples - 1)) * (old.length - 1))] ?? 0),
      );
      drawPile(card);
    },

    onTheme(color, stage) {
      flakeColor = color('--snow-flake');
      pileColor = color('--snow-pile');
      stage.cards.forEach(drawPile);
    },

    onFrame(stage, now, dt) {
      const { ctx, width, height } = stage;
      const wind = Math.sin(now / 9000) * 10;
      ctx.fillStyle = flakeColor;

      for (const flake of flakes) {
        const before = flake.y;
        flake.y += flake.speed * dt;
        flake.x += (wind + Math.sin(now / 1400 + flake.phase) * 12) * dt;
        if (flake.x < -5) flake.x = width + 5;
        if (flake.x > width + 5) flake.x = -5;

        const card = cardUnder(stage, flake.x, before, flake.y);
        if (card) addSnow(card, flake.x + scrollX - card.left, flake.r);
        if (card || flake.y > height + 5) {
          Object.assign(flake, newFlake(stage), { y: random(-60, -5) });
          continue;
        }

        ctx.globalAlpha = 0.35 + flake.r * 0.25;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });
}
