import type { BodyMeasurements, FitZone, Silhouette } from "./types.ts";
import { WIDTH_TO_DEPTH, halfWidthFromGirth } from "./measurements.ts";

/**
 * Geometria del avatar.
 *
 * El avatar no es un muneco generico escalado: cada semiancho sale del
 * contorno declarado, modelando la seccion del cuerpo como una elipse. Por eso
 * dos personas de la misma altura y distinto contorno de cadera se dibujan
 * distinto, que es la unica razon por la que alguien confiaria en lo que ve.
 *
 * La silueta es deliberadamente estilizada y sin rostro: es un maniqui, no un
 * retrato. Mostrarle a alguien una version realista de su propio cuerpo con
 * ropa que no le entra es una experiencia hostil, y el producto no la necesita.
 */

const PX_PER_CM = 2.2;
const VIEW_W = 220;
const VIEW_H = 470;
const CENTER_X = VIEW_W / 2;
const FLOOR_Y = 448;

/** Alturas de referencia como fraccion de la estatura, medidas desde el piso. */
const LANDMARKS = {
  headTop: 1.0,
  chin: 0.868,
  shoulder: 0.818,
  armpit: 0.762,
  bust: 0.723,
  underbust: 0.688,
  waist: 0.618,
  hip: 0.518,
  crotch: 0.478,
  thigh: 0.43,
  knee: 0.285,
  calf: 0.2,
  ankle: 0.045,
  floor: 0,
} as const;

export type Landmark = keyof typeof LANDMARKS;

export interface AvatarGeometry {
  viewBox: string;
  centerX: number;
  floorY: number;
  pxPerCm: number;
  y: Record<Landmark, number>;
  hw: {
    neck: number;
    shoulder: number;
    bust: number;
    waist: number;
    hip: number;
    thigh: number;
    knee: number;
    calf: number;
    ankle: number;
    upperArm: number;
    elbow: number;
    wrist: number;
  };
  head: { cx: number; cy: number; rx: number; ry: number };
  neckPath: string;
  torsoPath: string;
  legPaths: string[];
  armPaths: string[];
  /** Franja vertical que ocupa cada zona, para pintar el mapa de calce. */
  bands: Record<FitZone, { y0: number; y1: number }>;
}

type Pt = [number, number];

const n = (v: number) => v.toFixed(2);

/** Catmull-Rom convertido a cubicas, sin el "moveto": sirve para encadenar. */
function bezierSegments(points: Pt[], closed = false): string {
  if (points.length < 2) return "";
  const pts: Pt[] = closed
    ? [points[points.length - 1], ...points, points[0], points[1]]
    : [points[0], ...points, points[points.length - 1]];

  let d = "";
  for (let i = 1; i < pts.length - 2; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${n(c1[0])} ${n(c1[1])}, ${n(c2[0])} ${n(c2[1])}, ${n(p2[0])} ${n(p2[1])}`;
  }
  return d;
}

/** Contornos organicos sin dibujarlos a mano. */
function smooth(points: Pt[], closed = false): string {
  if (points.length < 2) return "";
  return (
    `M ${n(points[0][0])} ${n(points[0][1])}` +
    bezierSegments(points, closed) +
    (closed ? " Z" : "")
  );
}

interface LimbSegment {
  y: number;
  /** Eje del miembro a esa altura. */
  cx: number;
  /** Semiancho a esa altura. */
  hw: number;
}

/**
 * Miembro conico: borde externo hacia abajo, tapa redondeada, borde interno de
 * vuelta y cierre plano arriba.
 *
 * Es importante que los bordes se tracen como curvas abiertas. Un Catmull-Rom
 * cerrado sobre este mismo anillo se dispara en las dos esquinas de la punta y
 * infla el miembro entero: es lo que convertia los brazos en salchichas.
 */
function limbPath(
  segs: LimbSegment[],
  side: number,
  roundTop = false,
  roundTip = true,
): string {
  const outer: Pt[] = segs.map((s) => [s.cx + side * s.hw, s.y]);
  const inner: Pt[] = [...segs].reverse().map((s) => [s.cx - side * s.hw, s.y]);
  const root = segs[0];
  const tip = segs[segs.length - 1];

  /** Tapa redondeada: dir 1 hacia abajo (mano, pie), -1 hacia arriba (hombro). */
  const cap = (seg: LimbSegment, dir: 1 | -1) => {
    const capY = seg.y + dir * seg.hw * 0.85;
    const ctrlY = seg.y + dir * seg.hw * 1.4;
    const from = seg.cx + side * seg.hw * dir;
    const to = seg.cx - side * seg.hw * dir;
    return (
      ` Q ${n(from)} ${n(ctrlY)}, ${n(seg.cx)} ${n(capY)}` +
      ` Q ${n(to)} ${n(ctrlY)}, ${n(to)} ${n(seg.y)}`
    );
  };

  const start = roundTop ? inner[inner.length - 1] : outer[0];

  return (
    `M ${n(start[0])} ${n(start[1])}` +
    (roundTop ? cap(root, -1) : "") +
    bezierSegments(outer, false) +
    (roundTip
      ? cap(tip, 1)
      : ` L ${n(tip.cx - side * tip.hw)} ${n(tip.y)}`) +
    bezierSegments(inner, false) +
    " Z"
  );
}

export function buildGeometry(m: BodyMeasurements): AvatarGeometry {
  const h = m.height;
  const px = (cm: number) => cm * PX_PER_CM;
  const yOf = (fraction: number) => FLOOR_Y - px(h * fraction);

  const y = Object.fromEntries(
    Object.entries(LANDMARKS).map(([k, v]) => [k, yOf(v)]),
  ) as Record<Landmark, number>;

  const bustHW = px(halfWidthFromGirth(m.bust, WIDTH_TO_DEPTH.bust));
  const waistHW = px(halfWidthFromGirth(m.waist, WIDTH_TO_DEPTH.waist));
  const hipHW = px(halfWidthFromGirth(m.hip, WIDTH_TO_DEPTH.hip));

  // El ancho de hombro es esqueletico: depende de la estatura, no del contorno.
  const shoulderHW = m.shoulder
    ? px(m.shoulder / 2)
    : px(h * 0.102);

  const thighHW = m.thigh
    ? px(halfWidthFromGirth(m.thigh, 1.12))
    : hipHW * 0.52;

  const hw = {
    neck: px(h * 0.021),
    shoulder: shoulderHW,
    bust: bustHW,
    waist: waistHW,
    hip: hipHW,
    thigh: thighHW,
    knee: thighHW * 0.63,
    calf: thighHW * 0.7,
    ankle: thighHW * 0.37,
    upperArm: px(h * 0.026),
    elbow: px(h * 0.021),
    wrist: px(h * 0.015),
  };

  const head = {
    cx: CENTER_X,
    cy: (y.headTop + y.chin) / 2,
    rx: px(h * 0.044),
    ry: (y.chin - y.headTop) / 2,
  };

  // El cuello entra en la cabeza y sale por debajo de la linea de hombro, para
  // que las tres piezas se lean como un cuerpo y no como partes apiladas.
  const neckPath = smooth(
    [
      [CENTER_X - hw.neck * 0.8, y.chin - 6],
      [CENTER_X - hw.neck, y.shoulder + 6],
      [CENTER_X + hw.neck, y.shoulder + 6],
      [CENTER_X + hw.neck * 0.8, y.chin - 6],
    ],
    true,
  );

  // El hombro baja del trapecio a la punta antes de caer al busto: sin ese
  // quiebre el torso se lee como una percha en vez de un cuerpo.
  const torsoPath = smooth(
    [
      [CENTER_X - hw.shoulder * 0.5, y.shoulder - 4],
      [CENTER_X - hw.shoulder, y.shoulder + 4],
      [CENTER_X - hw.bust, y.bust],
      [CENTER_X - waistHW, y.waist],
      [CENTER_X - hipHW, y.hip],
      [CENTER_X - hipHW * 0.94, y.crotch],
      [CENTER_X + hipHW * 0.94, y.crotch],
      [CENTER_X + hipHW, y.hip],
      [CENTER_X + waistHW, y.waist],
      [CENTER_X + hw.bust, y.bust],
      [CENTER_X + hw.shoulder, y.shoulder + 4],
      [CENTER_X + hw.shoulder * 0.5, y.shoulder - 4],
    ],
    true,
  );

  const legPaths = [-1, 1].map((side) => buildLeg(side, y, hw, hipHW));
  const armPaths = [-1, 1].map((side) => buildArm(side, y, hw));

  // Franjas centradas en cada punto de referencia. Angostas a proposito: el
  // mapa tiene que leerse como una banda que senala una zona, no como un
  // bloque de color que tapa la prenda.
  const bandAt = (center: number, heightFraction: number) => {
    const half = (px(h) * heightFraction) / 2;
    return { y0: center - half, y1: center + half };
  };

  const bands: Record<FitZone, { y0: number; y1: number }> = {
    shoulder: bandAt(y.shoulder + px(h) * 0.014, 0.028),
    bust: bandAt(y.bust, 0.05),
    waist: bandAt(y.waist, 0.045),
    hip: bandAt(y.hip, 0.05),
    thigh: bandAt((y.crotch + y.thigh) / 2, 0.045),
    inseam: bandAt((y.crotch + y.knee) / 2, 0.05),
  };

  return {
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    centerX: CENTER_X,
    floorY: FLOOR_Y,
    pxPerCm: PX_PER_CM,
    y,
    hw,
    head,
    neckPath,
    torsoPath,
    legPaths,
    armPaths,
    bands,
  };
}

function buildLeg(
  side: number,
  y: Record<Landmark, number>,
  hw: AvatarGeometry["hw"],
  hipHW: number,
): string {
  const axis = (t: number) => CENTER_X + side * hipHW * (0.47 - 0.19 * t);

  return limbPath(
    [
      { y: y.crotch - 6, cx: axis(0), hw: hw.thigh },
      { y: y.thigh, cx: axis(0.3), hw: hw.thigh * 0.87 },
      { y: y.knee, cx: axis(0.62), hw: hw.knee },
      { y: y.calf, cx: axis(0.82), hw: hw.calf },
      { y: y.ankle, cx: axis(1), hw: hw.ankle },
    ],
    side,
  );
}

/**
 * Segmentos del brazo. Los comparten el cuerpo y las mangas, para que una
 * manga siga el brazo en vez de ser una forma dibujada al lado.
 */
function armSegments(
  y: Record<Landmark, number>,
  hw: AvatarGeometry["hw"],
  side: number,
): LimbSegment[] {
  // El brazo cuelga apoyado sobre la silueta del torso: su eje sigue el ancho
  // del cuerpo a cada altura en vez de bajar recto y despegarse en la cadera.
  const beside = (halfBody: number, gap: number) => CENTER_X + side * (halfBody + gap);

  return [
    {
      y: y.shoulder + 6,
      cx: CENTER_X + side * (hw.shoulder - hw.upperArm * 0.55),
      hw: hw.upperArm,
    },
    {
      y: y.bust,
      cx: beside(Math.max(hw.bust, hw.shoulder * 0.8), hw.upperArm * 0.8),
      hw: hw.upperArm * 0.94,
    },
    {
      y: y.waist + 2,
      cx: beside(Math.max(hw.waist, hw.bust * 0.9), hw.elbow * 0.85),
      hw: hw.elbow,
    },
    {
      y: y.crotch,
      cx: beside(Math.max(hw.hip * 0.92, hw.waist * 1.05), hw.wrist * 0.85),
      hw: hw.wrist,
    },
  ];
}

function buildArm(
  side: number,
  y: Record<Landmark, number>,
  hw: AvatarGeometry["hw"],
): string {
  return limbPath(armSegments(y, hw, side), side, true);
}

/** Corta un miembro a una altura dada, interpolando el segmento del corte. */
function truncateLimb(segs: LimbSegment[], yEnd: number): LimbSegment[] {
  const out: LimbSegment[] = [];

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (seg.y < yEnd) {
      out.push(seg);
      continue;
    }
    const prev = segs[i - 1];
    if (prev) {
      const t = (yEnd - prev.y) / (seg.y - prev.y);
      out.push({
        y: yEnd,
        cx: prev.cx + (seg.cx - prev.cx) * t,
        hw: prev.hw + (seg.hw - prev.hw) * t,
      });
    }
    break;
  }

  return out.length >= 2 ? out : [segs[0], { ...segs[0], y: yEnd }];
}

/* ------------------------------------------------------------------ */
/* Prendas                                                             */
/* ------------------------------------------------------------------ */

export interface GarmentDrawing {
  /** Cuerpo principal de la prenda. */
  paths: string[];
  /** Si la prenda cubre los brazos, mangas dibujadas aparte. */
  sleeves: string[];
}

/**
 * Dibuja la prenda sobre la geometria del cuerpo. No es simulacion de tela:
 * es una silueta derivada del cuerpo con el volumen propio de cada corte, que
 * es lo que hace falta para leer de un vistazo donde toca y donde no.
 */
export function buildGarment(
  silhouette: Silhouette,
  g: AvatarGeometry,
  /** Volumen extra en px que agrega el corte (oversize suma, ajustado resta). */
  easePx: number,
): GarmentDrawing {
  const { y, hw, centerX: cx } = g;
  const e = easePx;

  /**
   * Cuerpo de una prenda a partir de su perfil derecho.
   *
   * Los bordes de arriba y de abajo se trazan rectos y solo los costados se
   * suavizan. Cerrar el contorno entero con Catmull-Rom le redondea el ruedo y
   * el escote, y cualquier prenda termina con forma de huevo.
   */
  const shell = (right: Pt[], neckline = 0) => {
    const left: Pt[] = [...right].reverse().map(([x, yy]): Pt => [2 * cx - x, yy]);
    const top = left[left.length - 1];
    const y0 = right[0][1];
    const neckW = g.hw.neck * 1.6;

    const openTop =
      neckline > 0
        ? ` L ${n(cx - neckW)} ${n(y0)}` +
          ` Q ${n(cx)} ${n(y0 + neckline * 1.7)}, ${n(cx + neckW)} ${n(y0)}` +
          ` L ${n(right[0][0])} ${n(y0)}`
        : ` L ${n(right[0][0])} ${n(y0)}`;

    return (
      `M ${n(top[0])} ${n(top[1])}` +
      openTop +
      bezierSegments(right) +
      ` L ${n(left[0][0])} ${n(left[0][1])}` +
      bezierSegments(left) +
      " Z"
    );
  };

  switch (silhouette) {
    case "vestido-ajustado":
      return {
        paths: [
          shell([
            [cx + hw.bust * 0.94 + e, y.bust - 10],
            [cx + hw.bust + e, y.bust + 6],
            [cx + hw.waist + e * 0.8, y.waist],
            [cx + hw.hip + e, y.hip],
            [cx + hw.hip * 0.92 + e, y.crotch],
            [cx + hw.knee * 1.5 + e, y.knee + 10],
          ]),
        ],
        sleeves: [],
      };

    case "vestido-recto":
      return {
        paths: [
          shell([
            [cx + hw.shoulder * 0.72, y.shoulder + 2],
            [cx + hw.bust + e, y.bust],
            [cx + hw.bust * 0.98 + e, y.waist],
            [cx + hw.hip * 1.02 + e, y.hip],
            [cx + hw.hip * 1.05 + e, y.thigh + 6],
          ], 9),
        ],
        sleeves: [],
      };

    case "vestido-evase":
      return {
        paths: [
          shell([
            [cx + hw.shoulder * 0.68, y.shoulder + 2],
            [cx + hw.bust + e, y.bust],
            [cx + hw.bust * 1.12 + e, y.waist],
            [cx + hw.hip * 1.35 + e, y.hip - 6],
            [cx + hw.hip * 1.72 + e, y.knee + 16],
          ], 9),
        ],
        sleeves: [],
      };

    case "top-corto":
      return {
        paths: [
          shell([
            [cx + hw.bust * 0.72 + e, y.bust - 8],
            [cx + hw.bust + e, y.bust + 2],
            [cx + hw.waist * 1.04 + e, y.waist - 4],
          ]),
        ],
        sleeves: [],
      };

    case "remera-recta":
      return {
        paths: [
          shell([
            [cx + hw.shoulder * 0.78, y.shoulder + 1],
            [cx + hw.bust * 1.06 + e, y.bust],
            [cx + hw.bust * 1.08 + e, y.waist],
            [cx + hw.hip * 1.02 + e, y.hip + 4],
          ], 8),
        ],
        sleeves: [
          sleeve(g, -1, 0.42, e, 1.12, 0.78, y.shoulder + 1),
          sleeve(g, 1, 0.42, e, 1.12, 0.78, y.shoulder + 1),
        ],
      };

    case "camisa-oversize":
      return {
        paths: [
          shell([
            [cx + hw.shoulder * 1.05, y.shoulder],
            [cx + hw.bust * 1.22 + e, y.bust + 4],
            [cx + hw.bust * 1.24 + e, y.waist],
            [cx + hw.hip * 1.14 + e, y.hip + 8],
          ], 11),
        ],
        sleeves: [
          sleeve(g, -1, 0.8, e, 1.24, 1.05, y.shoulder),
          sleeve(g, 1, 0.8, e, 1.24, 1.05, y.shoulder),
        ],
      };

    case "campera-corta":
      return {
        paths: [
          shell([
            [cx + hw.shoulder * 1.12, y.shoulder - 2],
            [cx + hw.bust * 1.24 + e, y.bust + 2],
            [cx + hw.bust * 1.2 + e, y.waist + 6],
            [cx + hw.hip * 1.06 + e, y.hip - 2],
          ], 12),
        ],
        sleeves: [
          sleeve(g, -1, 0.82, e, 1.34, 1.12, y.shoulder - 2),
          sleeve(g, 1, 0.82, e, 1.34, 1.12, y.shoulder - 2),
        ],
      };

    case "falda-midi":
      return {
        paths: [
          shell([
            [cx + hw.waist + e * 0.6, y.waist - 2],
            [cx + hw.hip + e, y.hip],
            [cx + hw.hip * 1.02 + e, y.crotch],
            [cx + hw.hip * 1.06 + e, y.knee + 12],
          ]),
        ],
        sleeves: [],
      };

    case "jean-skinny":
      return {
        paths: trousers(g, e, { waist: 1.02, hip: 1.02, knee: 0.95, ankle: 1.15 }),
        sleeves: [],
      };

    case "pantalon-recto":
      return {
        paths: trousers(g, e, { waist: 1.05, hip: 1.05, knee: 1.15, ankle: 1.9 }),
        sleeves: [],
      };

    case "pantalon-wide":
      return {
        paths: trousers(g, e, { waist: 1.08, hip: 1.12, knee: 1.8, ankle: 2.9 }),
        sleeves: [],
      };

    default:
      return { paths: [], sleeves: [] };
  }
}

/**
 * Manga.
 *
 * `length` es la fraccion del brazo que cubre: 0.42 es corta, 1 es larga.
 * `shoulderScale` es donde termina el hombro de esa prenda: sin eso la cabeza
 * de manga nace adentro de la silueta y el hombro queda con doble joroba.
 */
function sleeve(
  g: AvatarGeometry,
  side: number,
  length: number,
  easePx: number,
  volume = 1.15,
  shoulderScale = 0.8,
  shoulderY?: number,
): string {
  const segs = armSegments(g.y, g.hw, side);
  const yStart = segs[0].y;
  const yWrist = segs[segs.length - 1].y;
  const yEnd = yStart + (yWrist - yStart) * length;

  const widen = (hw: number) => hw * volume + easePx * 0.45;
  const cut = truncateLimb(segs, yEnd).map((seg) => ({ ...seg, hw: widen(seg.hw) }));

  // La cabeza de manga se corre para que su borde externo caiga justo sobre la
  // punta del hombro de la prenda.
  const head = cut[0];
  const seamY = shoulderY ?? g.y.shoulder;
  cut[0] = {
    ...head,
    // La cupula de la cabeza de manga tiene que rematar justo en la costura de
    // hombro, no por encima: si sobresale, el hombro queda con doble joroba.
    y: seamY + head.hw * 0.85,
    cx: CENTER_X + side * (g.hw.shoulder * shoulderScale - head.hw * 0.85),
  };

  return limbPath(cut, side, true, false);
}

/**
 * Pantalon.
 *
 * Se dibuja como una sola silueta con entrepierna en V, no como dos piernas
 * sueltas: dos tubos separados se pisan en el medio a la altura de la rodilla
 * y el pantalon se lee como un bloque. Los multiplos son sobre el ancho del
 * cuerpo a cada altura, asi que el mismo corte se adapta a cada cadera.
 */
interface TrouserCut {
  waist: number;
  hip: number;
  knee: number;
  ankle: number;
}

function trousers(g: AvatarGeometry, easePx: number, k: TrouserCut): string[] {
  const { y, hw, centerX: cx } = g;

  const yTop = y.waist - 2;
  const yCrotch = y.crotch + 4;
  const yHem = y.ankle + 2;

  const wWaist = hw.waist * k.waist + easePx * 0.6;
  const wHip = hw.hip * k.hip + easePx;
  const innerKnee = 3;
  const innerHem = 4;
  const outerKnee = innerKnee + hw.knee * 2 * k.knee + easePx;
  const outerHem = innerHem + hw.ankle * 2 * k.ankle + easePx;

  const edge = (s: 1 | -1) => ({
    waist: cx + s * wWaist,
    hip: cx + s * wHip,
    kneeOut: cx + s * outerKnee,
    hemOut: cx + s * outerHem,
    hemIn: cx + s * innerHem,
    kneeIn: cx + s * innerKnee,
  });

  const L = edge(-1);
  const R = edge(1);

  const outseamL: Pt[] = [
    [L.waist, yTop],
    [L.hip, y.hip],
    [L.kneeOut, y.knee],
    [L.hemOut, yHem],
  ];
  const inseamL: Pt[] = [
    [L.hemIn, yHem],
    [L.kneeIn, y.knee],
    [cx - 2, yCrotch],
  ];
  const inseamR: Pt[] = [
    [cx + 2, yCrotch],
    [R.kneeIn, y.knee],
    [R.hemIn, yHem],
  ];
  const outseamR: Pt[] = [
    [R.hemOut, yHem],
    [R.kneeOut, y.knee],
    [R.hip, y.hip],
    [R.waist, yTop],
  ];

  const line = (pt: Pt) => ` L ${n(pt[0])} ${n(pt[1])}`;

  return [
    `M ${n(outseamL[0][0])} ${n(outseamL[0][1])}` +
      bezierSegments(outseamL) +
      line(inseamL[0]) +
      bezierSegments(inseamL) +
      line(inseamR[0]) +
      bezierSegments(inseamR) +
      line(outseamR[0]) +
      bezierSegments(outseamR) +
      " Z",
  ];
}
