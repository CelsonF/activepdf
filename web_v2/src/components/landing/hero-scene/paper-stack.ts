import type * as THREE_NS from "three";
import { applyCurl } from "./page-curl";
import { easeInOut, easeOut } from "./sheet-timeline";
import { SHEET_H, SHEET_W } from "./sheet-painter";

type Three = typeof THREE_NS;

const W = 3;
const H = 4;
const SEG_X = 30;
const SEG_Y = 40;

/** The bottom-right corner lifts first; the sheet then rolls up and over the top. */
const TILT = 0.36;
const DIR_X = Math.sin(TILT);
const DIR_Y = -Math.cos(TILT);
const REACH = (W / 2) * DIR_X + (H / 2) * -DIR_Y;

/** Where a sheet rests, by how many sheets lie on top of it. */
const restAt = (depth: number) => ({
  x: depth * 0.06,
  y: depth * -0.09,
  z: depth * -0.09,
  turn: -0.015 + depth * -0.035,
});

export interface Sheet {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /** Uploads what was drawn on the canvas to the paper. */
  refresh(): void;
  /** `depth` may be fractional while the sheets above are leaving. */
  place(depth: number, sway: number): void;
  /** 0..1 — falls from above onto its place in the stack. */
  drop(progress: number, depth: number): void;
  /** 0..1 — peels off the stack and leaves over the top. */
  turn(progress: number): void;
  fade(opacity: number): void;
  dispose(): void;
}

export function createSheet(
  THREE: Three,
  parent: THREE_NS.Object3D,
  anisotropy: number,
  backColor: string,
): Sheet {
  const canvas = document.createElement("canvas");
  canvas.width = SHEET_W;
  canvas.height = SHEET_H;
  const ctx = canvas.getContext("2d")!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;

  const geometry = new THREE.PlaneGeometry(W, H, SEG_X, SEG_Y);
  const position = geometry.getAttribute("position") as THREE_NS.BufferAttribute;
  const out = position.array as Float32Array;
  // A resting sheet is never perfectly flat: a shallow bow and a lifted corner.
  for (let v = 0; v < position.count; v++) {
    const nx = position.getX(v) / (W / 2);
    const ny = position.getY(v) / (H / 2);
    const corner = Math.max(0, nx - ny - 0.9);
    position.setZ(v, -0.05 * nx * nx + 0.03 * nx * ny + 0.14 * corner * corner);
  }
  geometry.computeVertexNormals();
  const base = Float32Array.from(out);

  const front = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.95,
    transparent: true,
  });
  const back = new THREE.MeshStandardMaterial({
    color: new THREE.Color(backColor),
    roughness: 1,
    side: THREE.BackSide,
    transparent: true,
  });
  const node = new THREE.Group();
  const faces = [new THREE.Mesh(geometry, front), new THREE.Mesh(geometry, back)];
  node.add(...faces);
  parent.add(node);

  let curled = false;
  const flatten = () => {
    if (!curled) return;
    out.set(base);
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    curled = false;
  };
  const setOpacity = (opacity: number) => {
    front.opacity = opacity;
    back.opacity = opacity;
    node.visible = opacity > 0.01;
  };

  return {
    canvas,
    ctx,
    refresh: () => {
      texture.needsUpdate = true;
    },
    place: (depth, sway) => {
      flatten();
      const rest = restAt(depth);
      node.position.set(rest.x, rest.y + sway, rest.z);
      node.rotation.set(0, 0, rest.turn);
      // Sheets further down get less light.
      front.color.setScalar(1 - depth * 0.09);
      // Painted back to front, so a fading sheet never hides the ones below it.
      faces.forEach((face) => (face.renderOrder = 10 - depth));
    },
    drop: (progress, depth) => {
      const p = easeOut(progress);
      node.position.y += (1 - p) * 5.4;
      node.position.z += (1 - p) * 1.2;
      node.rotation.x = (1 - p) * -0.7;
      node.rotation.z += (1 - p) * (depth % 2 ? 0.35 : -0.35);
      setOpacity(easeOut(progress * 4));
    },
    turn: (progress) => {
      const p = easeInOut(progress);
      applyCurl(base, out, {
        dirX: DIR_X,
        dirY: DIR_Y,
        line: REACH - p * REACH * 2.3,
        radius: 0.5 - p * 0.12,
      });
      curled = true;
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      node.position.y += p * p * 1.6;
      faces.forEach((face) => (face.renderOrder = 20));
      setOpacity(1 - easeOut((progress - 0.62) / 0.38));
    },
    fade: setOpacity,
    dispose: () => {
      geometry.dispose();
      texture.dispose();
      front.dispose();
      back.dispose();
    },
  };
}
