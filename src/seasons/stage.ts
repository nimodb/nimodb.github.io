// Shared by all seasons: canvases, card positions, resize, theme and the frame loop

const SURFACES = 'main .rounded-2xl'; // elements that collect snow or leaves

export interface Card {
  element: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  left: number; // page coordinates
  top: number;
  width: number;
  radius: number;
}

export interface Stage {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  cards: Card[];
}

export interface Scene {
  above: number; // px of card canvas above the card's top edge
  below: number; // px of card canvas below it
  onResize: (stage: Stage) => void;
  onCardResize: (card: Card) => void;
  onTheme: (color: (name: string) => string, stage: Stage) => void;
  onFrame: (stage: Stage, now: number, dt: number) => void;
}

export const random = (min: number, max: number) => min + Math.random() * (max - min);

// How far a rounded card's edge lies below its top line at position x
export function cornerDrop({ radius, width }: Card, x: number) {
  const inset = radius - Math.min(x, width - x);
  return inset > 0 ? radius - Math.sqrt(Math.max(0, radius ** 2 - inset ** 2)) : 0;
}

// The card whose top edge was crossed between the heights `before` and `y`
export function cardUnder(stage: Stage, x: number, before: number, y: number) {
  return stage.cards.find((card) => {
    const top = card.top - scrollY;
    const at = x + scrollX - card.left;
    return y > 0 && before <= top && y > top && at >= 0 && at <= card.width;
  });
}

function createCanvas(className: string) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  return { canvas, ctx: canvas.getContext('2d')! };
}

function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, width: number, height: number) {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.scale(scale, scale);
}

// Starts a scene and returns the function that stops it
export function runScene(scene: Scene): () => void {
  const root = document.documentElement;
  const sky = createCanvas('season-sky');
  const cards = [...document.querySelectorAll<HTMLElement>(SURFACES)].map((element): Card => ({
    element,
    ...createCanvas('season-card'),
    left: 0,
    top: 0,
    width: 0,
    radius: 0,
  }));
  const stage: Stage = { ctx: sky.ctx, width: 0, height: 0, cards };
  let last = performance.now();
  let frame = 0;

  function layout() {
    stage.width = root.clientWidth;
    stage.height = innerHeight;
    fitCanvas(sky.canvas, sky.ctx, stage.width, stage.height);
    scene.onResize(stage);

    for (const card of cards) {
      const box = card.element.getBoundingClientRect();
      card.left = box.left + scrollX;
      card.top = box.top + scrollY;
      card.canvas.style.left = `${card.left}px`;
      card.canvas.style.top = `${card.top - scene.above}px`;
      if (box.width === card.width) continue;

      card.width = box.width;
      card.radius = parseFloat(getComputedStyle(card.element).borderTopLeftRadius) || 0;
      const height = scene.above + scene.below;
      card.canvas.style.width = `${card.width}px`;
      card.canvas.style.height = `${height}px`;
      fitCanvas(card.canvas, card.ctx, card.width, height);
      scene.onCardResize(card);
    }
  }

  function readTheme() {
    const style = getComputedStyle(root);
    scene.onTheme((name) => style.getPropertyValue(name), stage);
  }

  function tick(now: number) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
    last = now;
    stage.ctx.clearRect(0, 0, stage.width, stage.height);
    scene.onFrame(stage, now, dt);
    frame = requestAnimationFrame(tick);
  }

  layout();
  readTheme();
  const resize = new ResizeObserver(layout);
  [document.body, root, sky.canvas].forEach((element) => resize.observe(element));
  const theme = new MutationObserver(readTheme);
  theme.observe(root, { attributeFilter: ['data-theme'] });
  frame = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    theme.disconnect();
    sky.canvas.remove();
    cards.forEach((card) => card.canvas.remove());
  };
}
