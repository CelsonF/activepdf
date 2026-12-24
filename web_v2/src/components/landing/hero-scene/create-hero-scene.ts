import type { HeroSheet } from "@/lib/i18n";
import { createSheet } from "./paper-stack";
import {
  loadSheetFonts,
  paintSheet,
  printSheet,
  SHEET_H,
  SHEET_W,
  type Palette,
} from "./sheet-painter";
import { clamp01, easeInOut, easeOut, WORK_DURATION, workStateAt } from "./sheet-timeline";

const DROP_FOR = 0.95;
const DROP_EVERY = 0.13;
const TURN_FOR = 1.25;

export interface HeroScene {
  setPaused(paused: boolean): void;
  dispose(): void;
}

interface Options {
  readonly host: HTMLElement;
  readonly sheets: readonly HeroSheet[];
  /** Reduced motion: a finished sheet, standing still. */
  readonly still: boolean;
}

/** Reads a design token as `r, g, b`, whatever colour space it is written in. */
function readToken(name: string): string {
  const pixel = document.createElement("canvas");
  pixel.width = pixel.height = 1;
  const ctx = pixel.getContext("2d")!;
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  ctx.fillRect(0, 0, 1, 1);
  return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(", ");
}

function readPalette(): Palette {
  return {
    ink: readToken("--ink"),
    muted: readToken("--muted-foreground"),
    surface: readToken("--surface"),
    primary: readToken("--primary"),
    answer: readToken("--pen-blue"),
  };
}

/** No WebGL: show the finished sheet as a plain picture instead of an empty hero. */
function showFlatSheet(options: Options, palette: Palette): HeroScene {
  const canvas = document.createElement("canvas");
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  canvas.className = "absolute inset-0 m-auto h-3/4 w-auto rounded-sm shadow-xl";
  const art = printSheet(options.sheets[0], palette);
  paintSheet(canvas.getContext("2d")!, art, workStateAt(WORK_DURATION), palette);
  options.host.appendChild(canvas);
  return { setPaused: () => undefined, dispose: () => canvas.remove() };
}

/**
 * The landing hero: a stack of worksheets lands on the page; the top one is
 * highlighted, gets fields and answers, then turns to reveal the next.
 */
export async function createHeroScene(options: Options): Promise<HeroScene> {
  const { host, still } = options;
  const [THREE] = await Promise.all([import("three"), loadSheetFonts()]);
  const palette = readPalette();

  let renderer: InstanceType<typeof THREE.WebGLRenderer>;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return showFlatSheet(options, palette);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.z = 12;
  scene.add(new THREE.AmbientLight(0xffffff, 1.9));
  const light = new THREE.DirectionalLight(0xffffff, 1.6);
  light.position.set(-3, 4, 6);
  scene.add(light);

  const pose = new THREE.Group();
  const stack = new THREE.Group();
  pose.add(stack);
  stack.position.x = -0.15;
  scene.add(pose);

  // Soft shadow the stack casts on the page: a blurred sheet, slightly dropped
  const shade = document.createElement("canvas");
  shade.width = 320;
  shade.height = 400;
  const shadeCtx = shade.getContext("2d")!;
  shadeCtx.shadowColor = `rgba(${palette.ink}, 0.6)`;
  shadeCtx.shadowBlur = 44;
  // Only the shadow lands on the canvas; the shape itself is drawn outside of it.
  shadeCtx.shadowOffsetX = 1000;
  shadeCtx.fillRect(56 - 1000, 60, 208, 280);
  const shadowMap = new THREE.CanvasTexture(shade);
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
  });
  const shadowGeometry = new THREE.PlaneGeometry(4.6, 5.75);
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  shadow.position.set(0.22, -0.28, -0.6);
  stack.add(shadow);

  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const pages = options.sheets.map((copy) => {
    const art = printSheet(copy, palette);
    const paper = createSheet(THREE, stack, anisotropy, `rgb(${readToken("--secondary")})`);
    const paint = (time: number) => {
      paintSheet(paper.ctx, art, workStateAt(time), palette);
      paper.refresh();
    };
    return { paper, paint };
  });
  const count = pages.length;
  pages.forEach((page, i) => page.paint(still && i === 0 ? WORK_DURATION : 0));

  // --- Time: `intro` lands the stack, then every page is worked on and turned.
  const introFor = DROP_FOR + DROP_EVERY * (count - 1);
  let clock = 0;
  let top = 0;
  let pageTime = 0;
  const look = { x: 0, y: 0 };

  const advance = (dt: number) => {
    clock += dt;
    if (clock < introFor) return;
    pageTime += dt;
    if (pageTime <= WORK_DURATION + dt) pages[top].paint(pageTime);
    if (pageTime >= WORK_DURATION + TURN_FOR) {
      pages[top].paint(0);
      top = (top + 1) % count;
      pageTime = 0;
    }
  };

  const draw = () => {
    const turning = clamp01((pageTime - WORK_DURATION) / TURN_FOR);
    const settle = easeInOut(turning);
    const breathe = Math.sin(clock * 0.9) * 0.025;
    pages.forEach(({ paper }, i) => {
      const depth = (i - top + count) % count;
      const isTop = depth === 0;
      paper.place(isTop ? 0 : depth - settle, still ? 0 : breathe * (1 - depth * 0.3));
      // The sheet that has just left slides back in at the bottom of the stack.
      const returning = clock > introFor + WORK_DURATION && depth === count - 1;
      paper.fade(returning ? easeOut(pageTime / 0.5) : 1);
      if (!still && clock < introFor) {
        const from = (count - 1 - depth) * DROP_EVERY;
        paper.drop((clock - from) / DROP_FOR, depth);
      }
      if (isTop && turning > 0) paper.turn(turning);
    });
    shadowMaterial.opacity = still ? 1 : easeOut((clock - 0.25) / introFor);
    pose.rotation.set(-0.08 - look.y * 0.08, -0.16 + look.x * 0.14, 0.04);
    renderer.render(scene, camera);
  };

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    // Size the sheet in pixels of the stage, so it fits every screen.
    const box = host.parentElement ?? host;
    const sheetPx = Math.min(box.clientHeight * 0.96, box.clientWidth * 1.12);
    const worldPerPx = (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)) / h;
    pose.scale.setScalar((sheetPx * worldPerPx) / 4);
    draw();
  };

  // --- Loop: only runs while someone can see it and has not paused it.
  let paused = false;
  let visible = true;
  let frame = 0;
  let last = 0;
  const aim = { x: 0, y: 0 };
  const tick = (now: number) => {
    // A long gap (tab in the background) must not skip the animation ahead.
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    look.x += (aim.x - look.x) * Math.min(1, dt * 4);
    look.y += (aim.y - look.y) * Math.min(1, dt * 4);
    advance(dt);
    draw();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (still || paused || !visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim.x = (e.clientX / window.innerWidth) * 2 - 1;
    aim.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("visibilitychange", sync);
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  viewObserver.observe(host);
  resize();

  return {
    setPaused: (next) => {
      paused = next;
      sync();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", sync);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      pages.forEach(({ paper }) => paper.dispose());
      shadowGeometry.dispose();
      shadowMaterial.dispose();
      shadowMap.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
