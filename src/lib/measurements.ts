import type { BodyMeasurements } from "./types.ts";

/**
 * Estimacion de medidas a partir de altura y peso, para la salida
 * "no se mis medidas". Son regresiones groseras sobre poblacion adulta
 * femenina: sirven para arrancar, no para decidir. La UI siempre las muestra
 * como estimadas y editables, y el motor de calce baja la confianza cuando el
 * perfil se armo asi.
 */
export function estimateMeasurements(
  heightCm: number,
  weightKg: number,
): Pick<BodyMeasurements, "bust" | "waist" | "hip"> {
  const waist = clamp(33.0 + 0.98 * weightKg - 0.12 * heightCm, 55, 140);
  const bust = clamp(0.55 * waist + 0.28 * heightCm + 5, 70, 155);
  // La diferencia cadera-cintura se comprime a medida que sube el contorno.
  const hip = clamp(waist + 26 - 0.09 * (waist - 70), 75, 160);
  return {
    bust: round1(bust),
    waist: round1(waist),
    hip: round1(hip),
  };
}

/**
 * Semi-ancho frontal (cm) de una seccion del cuerpo a partir de su contorno.
 * Modela la seccion como una elipse de relacion ancho/profundidad conocida y
 * despeja el semieje mayor con la aproximacion de Ramanujan del perimetro.
 * Es lo que le da al avatar una silueta que corresponde al cuerpo real en vez
 * de un muneco generico escalado.
 */
export function halfWidthFromGirth(girthCm: number, widthToDepth: number): number {
  const invR = 1 / widthToDepth;
  const s = 1 + invR;
  const d = 1 - invR;
  const h = (d / s) ** 2;
  const k = 1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h));
  return girthCm / (Math.PI * s * k);
}

/** Relacion ancho/profundidad tipica por zona. */
export const WIDTH_TO_DEPTH = {
  bust: 1.32,
  waist: 1.28,
  hip: 1.45,
  shoulder: 2.1,
} as const;

export function bmi(heightCm: number, weightKg: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/** Formato de cm para la UI: 72,5 cm (coma decimal). */
export function cm(v: number): string {
  return `${round1(v).toString().replace(".", ",")} cm`;
}
