import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateFit, fitLabel } from "./fit-engine.ts";
import { calibrateProfile } from "./calibration.ts";
import { estimateMeasurements, halfWidthFromGirth } from "./measurements.ts";
import type {
  BodyMeasurements,
  Brand,
  Product,
  SizeChart,
} from "./types.ts";

const chart: SizeChart = {
  id: "t-alpha",
  brandId: "neutral",
  categories: ["vestido"],
  system: "alpha",
  rows: [
    { label: "XS", ranges: { bust: [80, 84], waist: [62, 66], hip: [88, 92] } },
    { label: "S", ranges: { bust: [84, 88], waist: [66, 70], hip: [92, 96] } },
    { label: "M", ranges: { bust: [88, 93], waist: [70, 75], hip: [96, 101] } },
    { label: "L", ranges: { bust: [93, 99], waist: [75, 81], hip: [101, 107] } },
    { label: "XL", ranges: { bust: [99, 105], waist: [81, 87], hip: [107, 113] } },
  ],
};

const neutralBrand: Brand = {
  id: "neutral",
  name: "Neutral",
  tagline: "",
  vanitySizingBiasCm: 0,
  accent: "#000",
};

const smallRunningBrand: Brand = { ...neutralBrand, id: "chica", name: "Chica", vanitySizingBiasCm: 3 };

function product(over: Partial<Product> = {}): Product {
  return {
    id: "p",
    brandId: "neutral",
    sizeChartId: "t-alpha",
    name: "Vestido",
    category: "vestido",
    silhouette: "vestido-recto",
    priceArs: 100000,
    cut: "regular",
    stretch: 0,
    fabric: "Popelina",
    criticalZones: ["bust", "waist", "hip"],
    availableSizes: ["XS", "S", "M", "L", "XL"],
    colors: [{ name: "Negro", hex: "#000" }],
    keywords: [],
    description: "",
    ...over,
  };
}

const mediumBody: BodyMeasurements = { height: 165, bust: 90.5, waist: 72.5, hip: 98.5 };

function run(over: {
  measurements?: BodyMeasurements;
  product?: Product;
  brand?: Brand;
  preferences?: Parameters<typeof evaluateFit>[0]["preferences"];
} = {}) {
  return evaluateFit({
    measurements: over.measurements ?? mediumBody,
    preferences: over.preferences ?? {},
    product: over.product ?? product(),
    chart,
    brand: over.brand ?? neutralBrand,
    calibrationStrength: 0.7,
  });
}

test("un cuerpo en el centro del rango recibe ese talle con calce perfecto", () => {
  const result = run();
  assert.equal(result.recommended?.size, "M");
  assert.ok(result.recommended!.score >= 95, `score fue ${result.recommended!.score}`);
  for (const zone of result.recommended!.zones) {
    assert.equal(zone.verdict, "perfecto", `${zone.zone} dio ${zone.verdict}`);
  }
});

test("el mapa de calce marca la zona que no entra, no solo el talle", () => {
  // Misma cintura y busto que un M, pero cadera de L bien arriba.
  const result = run({ measurements: { height: 165, bust: 90.5, waist: 72.5, hip: 106 } });
  const hip = result.all.find((s) => s.size === "M")!.zones.find((z) => z.zone === "hip")!;
  assert.equal(hip.verdict, "aprieta");
  assert.ok(hip.easeCm > 0);
});

test("la tela elastizada permite bajar de talle donde la rigida no", () => {
  const body: BodyMeasurements = { height: 165, bust: 93.5, waist: 75.5, hip: 101.5 };
  const rigido = run({ measurements: body, product: product({ stretch: 0 }) });
  const elastizado = run({ measurements: body, product: product({ stretch: 0.3 }) });

  const mRigido = rigido.all.find((s) => s.size === "M")!.score;
  const mElastizado = elastizado.all.find((s) => s.size === "M")!.score;
  assert.ok(
    mElastizado > mRigido,
    `el M elastizado (${mElastizado}) deberia puntuar mas que el rigido (${mRigido})`,
  );
});

test("una marca que talla chico empuja la recomendacion un talle para arriba", () => {
  // Cuerpo justo en el limite alto del M segun la tabla publicada.
  const body: BodyMeasurements = { height: 165, bust: 92.5, waist: 74.5, hip: 100.5 };
  const normal = run({ measurements: body });
  const chica = run({ measurements: body, brand: smallRunningBrand });

  assert.equal(normal.recommended?.size, "M");
  assert.equal(chica.recommended?.size, "L");
});

test("querer la ropa holgada inclina el talle cuando el cuerpo esta en el borde", () => {
  // Borde alto del M: es ahi donde la preferencia tiene que decidir.
  const borde: BodyMeasurements = { height: 165, bust: 92.5, waist: 74.5, hip: 100.5 };
  const regular = run({ measurements: borde });
  const holgada = run({
    measurements: borde,
    preferences: { bust: "holgado", waist: "holgado", hip: "holgado" },
  });

  assert.equal(regular.recommended?.size, "M");
  assert.equal(holgada.recommended?.size, "L");

  // El mapa de calce del L sigue diciendo la verdad fisica: le queda holgado.
  const hipEnL = holgada.recommended!.zones.find((z) => z.zone === "hip")!;
  assert.ok(["holgado", "muy-holgado"].includes(hipEnL.verdict));
});

test("un cuerpo en el centro del talle no salta de talle por preferir holgado", () => {
  // La preferencia inclina, no arrastra: subir un talle entero desde el centro
  // exacto del M pondria la prenda cinco centimetros suelta en cada zona.
  const holgada = run({ preferences: { bust: "holgado", waist: "holgado", hip: "holgado" } });
  assert.equal(holgada.recommended?.size, "M");

  // Pero el L igual mejora su puntaje respecto de la preferencia regular.
  const regular = run();
  const lRegular = regular.all.find((s) => s.size === "L")!.score;
  const lHolgada = holgada.all.find((s) => s.size === "L")!.score;
  assert.ok(lHolgada > lRegular, `L paso de ${lRegular} a ${lHolgada}`);
});

test("si el talle ideal esta sin stock, recomienda el mejor disponible y lo dice", () => {
  const result = run({ product: product({ availableSizes: ["XS", "S", "L", "XL"] }) });
  assert.notEqual(result.recommended?.size, "M");
  assert.ok(
    result.notes.some((n) => n.includes("sin stock")),
    `notas: ${JSON.stringify(result.notes)}`,
  );
});

test("una prenda que no entra en ningun talle disponible puntua muy bajo", () => {
  const body: BodyMeasurements = { height: 170, bust: 118, waist: 100, hip: 126 };
  const result = run({ measurements: body });
  assert.ok(
    result.recommended!.score <= 20,
    `deberia advertir que no entra, dio ${result.recommended!.score}`,
  );
});

test("solo pesan las zonas criticas de la prenda", () => {
  // Cadera enorme, pero la camisa solo mira busto y hombro.
  const body: BodyMeasurements = { height: 165, bust: 90.5, waist: 72.5, hip: 120 };
  const camisa = run({ measurements: body, product: product({ criticalZones: ["bust"] }) });
  assert.equal(camisa.recommended?.size, "M");
  assert.ok(camisa.recommended!.score >= 95);
});

test("la calibracion corrige la medida declarada hacia los talles que ya usa", () => {
  const declared: BodyMeasurements = { height: 165, bust: 90, waist: 68, hip: 96 };
  const result = calibrateProfile(
    declared,
    [
      { referenceBrandId: "neutral", category: "vestido", sizeLabel: "L", howItFits: "me queda bien" },
    ],
    () => chart,
  );

  // El L esta pensado para cinturas de 75-81: la declarada de 68 sube.
  assert.ok(result.measurements.waist > declared.waist);
  assert.ok(result.measurements.waist < 78, "pero no salta hasta el centro del talle");
  const waistAdj = result.adjustments.find((a) => a.zone === "waist");
  assert.ok(waistAdj && waistAdj.deltaCm > 0);
  assert.ok(result.strength > 0);
});

test("sin entradas de calibracion las medidas quedan intactas", () => {
  const declared: BodyMeasurements = { height: 165, bust: 90, waist: 68, hip: 96 };
  const result = calibrateProfile(declared, [], () => chart);
  assert.deepEqual(result.measurements, declared);
  assert.equal(result.strength, 0);
  assert.equal(result.adjustments.length, 0);
});

test("como le queda hoy modula la evidencia en la direccion correcta", () => {
  const declared: BodyMeasurements = { height: 165, bust: 90, waist: 72, hip: 98 };
  const lookup = () => chart;
  const ajustado = calibrateProfile(
    declared,
    [{ referenceBrandId: "n", category: "vestido", sizeLabel: "M", howItFits: "me queda ajustado" }],
    lookup,
  );
  const holgado = calibrateProfile(
    declared,
    [{ referenceBrandId: "n", category: "vestido", sizeLabel: "M", howItFits: "me queda holgado" }],
    lookup,
  );
  assert.ok(ajustado.measurements.waist > holgado.measurements.waist);
});

test("la correccion de calibracion esta topeada", () => {
  const declared: BodyMeasurements = { height: 165, bust: 90, waist: 55, hip: 96 };
  const result = calibrateProfile(
    declared,
    [{ referenceBrandId: "n", category: "vestido", sizeLabel: "XL", howItFits: "me queda ajustado" }],
    () => chart,
  );
  assert.ok(result.measurements.waist! - declared.waist! <= 6.01);
});

test("la confianza baja cuando las medidas son estimadas y no hay calibracion", () => {
  const result = evaluateFit({
    measurements: mediumBody,
    preferences: {},
    product: product(),
    chart,
    brand: neutralBrand,
    calibrationStrength: 0,
    estimated: true,
  });
  assert.equal(result.confidence, "baja");
  assert.ok(result.notes.some((n) => n.includes("estimadas")));
});

test("la estimacion por altura y peso cae en rangos plausibles", () => {
  const m = estimateMeasurements(165, 60);
  assert.ok(m.waist > 65 && m.waist < 80, `cintura ${m.waist}`);
  assert.ok(m.bust > m.waist, "el busto deberia superar la cintura");
  assert.ok(m.hip > m.waist, "la cadera deberia superar la cintura");

  const grande = estimateMeasurements(170, 95);
  assert.ok(grande.waist > m.waist);
  assert.ok(grande.hip > m.hip);
});

test("el semiancho del avatar sale del contorno y crece con el", () => {
  const cintura70 = halfWidthFromGirth(70, 1.28);
  const cintura90 = halfWidthFromGirth(90, 1.28);
  assert.ok(cintura70 > 11 && cintura70 < 15, `dio ${cintura70}`);
  assert.ok(cintura90 > cintura70);
});

test("el titular del calce no contradice al mapa de calce", () => {
  // Un vestido al cuerpo puede puntuar alto y marcar las zonas como ajustadas.
  const alCuerpo = run({
    measurements: { height: 165, bust: 92, waist: 74, hip: 100 },
    product: product({ cut: "ajustado", stretch: 0.04 }),
  }).recommended!;
  assert.ok(alCuerpo.zones.some((z) => z.verdict === "ajustado"));
  assert.notEqual(fitLabel(alCuerpo), "Te queda impecable");

  // Y cuando de verdad cae en el centro de todas las zonas, si lo dice.
  const impecable = run().recommended!;
  assert.ok(impecable.zones.every((z) => z.verdict === "perfecto"));
  assert.equal(fitLabel(impecable), "Te queda impecable");
});
