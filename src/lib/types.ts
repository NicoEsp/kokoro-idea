/**
 * Modelo de dominio de Kokoro.
 *
 * Todo el producto gira alrededor de una idea: traducir un cuerpo real a un
 * talle concreto de una marca concreta, y capturar la reaccion de la persona
 * frente a esa prenda. Las medidas siempre estan en centimetros.
 */

/** Zonas del cuerpo que definen el calce de una prenda. */
export type FitZone = "bust" | "waist" | "hip" | "shoulder" | "inseam" | "thigh";

export const ZONE_LABELS: Record<FitZone, string> = {
  bust: "Busto",
  waist: "Cintura",
  hip: "Cadera",
  shoulder: "Hombros",
  inseam: "Tiro / largo",
  thigh: "Muslo",
};

/** Medidas corporales declaradas por la usuaria, en cm. */
export interface BodyMeasurements {
  height: number;
  weight?: number;
  bust: number;
  waist: number;
  hip: number;
  shoulder?: number;
  inseam?: number;
  thigh?: number;
}

/** Como le gusta que le quede la ropa en cada zona. */
export type FitPreference = "ajustado" | "regular" | "holgado";

/**
 * Una entrada de calibracion: "en la marca X, en jeans, uso talle 38".
 * Es la senal mas valiosa del onboarding, porque corrige el error de
 * auto-medicion sin pedirle a nadie que se vuelva a medir.
 */
export interface CalibrationEntry {
  referenceBrandId: string;
  category: GarmentCategory;
  sizeLabel: string;
  /** Como le queda esa prenda hoy. Modula cuanto confiamos en la entrada. */
  howItFits: "me queda ajustado" | "me queda bien" | "me queda holgado";
}

/**
 * Nivel de consentimiento. Es granular y escalonado a proposito: el modelo de
 * negocio vende profundidad de dato, y la profundidad no se puede pedir
 * retroactivamente. Cada nivel incluye al anterior.
 */
export type ConsentLevel = "agregado" | "seudonimizado" | "vinculado";

export const CONSENT_COPY: Record<
  ConsentLevel,
  { title: string; blurb: string; brandSees: string }
> = {
  agregado: {
    title: "Solo estadisticas anonimas",
    blurb:
      "Tus respuestas se suman a un total. La marca ve porcentajes de un grupo, nunca una fila que sea vos.",
    brandSees: "«El 34% de la audiencia descarto este vestido por el calce de cadera».",
  },
  seudonimizado: {
    title: "Perfil anonimo con historial",
    blurb:
      "La marca ve un perfil de cuerpo y de gustos con un codigo, sin tu nombre ni tu mail. Podes borrarlo cuando quieras.",
    brandSees: "«Perfil #8F2A: 1,63 m, cadera 104, descarta escotes profundos, probaria 6 de 24 items».",
  },
  vinculado: {
    title: "Vinculado a mi cuenta en la marca",
    blurb:
      "La marca conecta este perfil con tu cuenta en su tienda para recomendarte tu talle y avisarte de reposiciones. Se revoca de una.",
    brandSees: "Tu perfil de calce asociado al mail con el que ya le comprás.",
  },
};

export interface StyleSignal {
  keywords: string[];
  occasions: string[];
}

export interface UserProfile {
  id: string;
  displayName?: string;
  measurements: BodyMeasurements;
  /** De donde salieron las medidas. Modula la confianza del motor de calce. */
  measurementSource: "declarada" | "estimada";
  calibration: CalibrationEntry[];
  fitPreferences: Partial<Record<FitZone, FitPreference>>;
  style: StyleSignal;
  consent: ConsentLevel;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Catalogo                                                            */
/* ------------------------------------------------------------------ */

export type GarmentCategory =
  | "vestido"
  | "top"
  | "remera"
  | "camisa"
  | "jean"
  | "pantalon"
  | "falda"
  | "campera";

export const CATEGORY_LABELS: Record<GarmentCategory, string> = {
  vestido: "Vestido",
  top: "Top",
  remera: "Remera",
  camisa: "Camisa",
  jean: "Jean",
  pantalon: "Pantalon",
  falda: "Falda",
  campera: "Campera",
};

/** Silueta con la que se dibuja la prenda sobre el avatar. */
export type Silhouette =
  | "vestido-recto"
  | "vestido-evase"
  | "vestido-ajustado"
  | "top-corto"
  | "remera-recta"
  | "camisa-oversize"
  | "pantalon-recto"
  | "pantalon-wide"
  | "jean-skinny"
  | "falda-midi"
  | "campera-corta";

/**
 * Fila de una tabla de talles. Los rangos son de MEDIDA CORPORAL, que es como
 * las marcas publican sus tablas ("Talle M: busto 88-92").
 */
export interface SizeRow {
  label: string;
  ranges: Partial<Record<FitZone, [number, number]>>;
}

export interface SizeChart {
  id: string;
  brandId: string;
  /** Para que categorias aplica esta tabla. */
  categories: GarmentCategory[];
  system: "alpha" | "AR" | "EU";
  rows: SizeRow[];
}

export interface Brand {
  id: string;
  name: string;
  tagline: string;
  /**
   * Sesgo declarado de la marca: cuanto se corre su tabla real respecto de lo
   * que publica. Positivo = talla chico (necesitas mas talle del que dice).
   */
  vanitySizingBiasCm: number;
  accent: string;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  brandId: string;
  sizeChartId: string;
  name: string;
  category: GarmentCategory;
  silhouette: Silhouette;
  priceArs: number;
  /** Como esta pensada la prenda por diseno. */
  cut: "ajustado" | "regular" | "oversize";
  /** Elasticidad de la tela, 0 = rigido, 1 = muy elastizado. */
  stretch: number;
  fabric: string;
  /** Zonas que definen si la prenda entra o no. Ordenadas por importancia. */
  criticalZones: FitZone[];
  availableSizes: string[];
  colors: ProductColor[];
  keywords: string[];
  description: string;
}

/* ------------------------------------------------------------------ */
/* Resultado del motor de calce                                        */
/* ------------------------------------------------------------------ */

export type ZoneVerdict =
  | "aprieta"
  | "ajustado"
  | "perfecto"
  | "holgado"
  | "muy-holgado";

export const VERDICT_COPY: Record<ZoneVerdict, string> = {
  aprieta: "Aprieta",
  ajustado: "Ajustado",
  perfecto: "Justo",
  holgado: "Holgado",
  "muy-holgado": "Muy holgado",
};

export const VERDICT_COLOR: Record<ZoneVerdict, string> = {
  aprieta: "var(--fit-tight)",
  ajustado: "var(--fit-snug)",
  perfecto: "var(--fit-perfect)",
  holgado: "var(--fit-loose)",
  "muy-holgado": "var(--fit-very-loose)",
};

export interface ZoneFit {
  zone: FitZone;
  verdict: ZoneVerdict;
  /** cm de diferencia entre el cuerpo y el centro del talle. + = sobra cuerpo. */
  easeCm: number;
  /** ease normalizado por la tolerancia de la prenda. */
  ratio: number;
  weight: number;
}

export interface SizeFit {
  size: string;
  score: number;
  zones: ZoneFit[];
  available: boolean;
}

export type Confidence = "alta" | "media" | "baja";

export interface FitResult {
  recommended: SizeFit | null;
  runnerUp: SizeFit | null;
  all: SizeFit[];
  confidence: Confidence;
  /** Frases listas para mostrar, en orden de importancia. */
  notes: string[];
}

/* ------------------------------------------------------------------ */
/* Campanas                                                            */
/* ------------------------------------------------------------------ */

/**
 * Nivel de dato contratado por la marca para una campana.
 * Es el eje del modelo de negocio: fee fijo por lanzar la coleccion (base) y
 * upsell por profundidad de dato (pro, full). Cada nivel exige un nivel de
 * consentimiento equivalente de parte de la usuaria: si no lo dio, su dato no
 * sube de nivel aunque la marca haya pagado.
 */
export type DataTier = "base" | "pro" | "full";

export const TIER_REQUIRES: Record<DataTier, ConsentLevel> = {
  base: "agregado",
  pro: "seudonimizado",
  full: "vinculado",
};

export const TIER_COPY: Record<
  DataTier,
  { name: string; price: string; includes: string[] }
> = {
  base: {
    name: "Campana",
    price: "Fee fijo por lanzamiento",
    includes: [
      "Coleccion publicada en la app",
      "Ranking de items por intencion de prueba",
      "Motivos de descarte agregados",
      "Talle mas pedido por item",
    ],
  },
  pro: {
    name: "Curva de talles",
    price: "Upsell por coleccion",
    includes: [
      "Distribucion antropometrica real de tu audiencia",
      "Huecos de curva: que cuerpos no cubris",
      "Calce previsto por item y por zona del cuerpo",
      "Cohortes de estilo seudonimizadas",
    ],
  },
  full: {
    name: "Activacion",
    price: "Upsell por campana + por perfil activado",
    includes: [
      "Perfil de calce vinculado a la cuenta en tu tienda",
      "Recomendacion de talle en tu propio checkout",
      "Aviso de reposicion al talle exacto",
      "Solo perfiles que dieron consentimiento explicito",
    ],
  },
};

export interface Collection {
  id: string;
  brandId: string;
  name: string;
  season: string;
  productIds: string[];
  dataTier: DataTier;
}

/* ------------------------------------------------------------------ */
/* Senales capturadas                                                  */
/* ------------------------------------------------------------------ */

/** Por que descarto una prenda. Es el dato que la marca no puede sacar sola. */
export type RejectReason =
  | "no-es-mi-estilo"
  | "el-calce"
  | "el-precio"
  | "el-color"
  | "el-largo"
  | "el-escote"
  | "ya-tengo-algo-asi";

export const REJECT_LABELS: Record<RejectReason, string> = {
  "no-es-mi-estilo": "No es mi estilo",
  "el-calce": "Como me quedaria",
  "el-precio": "El precio",
  "el-color": "El color",
  "el-largo": "El largo",
  "el-escote": "El escote",
  "ya-tengo-algo-asi": "Ya tengo algo asi",
};

export type SwipeDecision = "probaria" | "descarto";

export interface SwipeEvent {
  productId: string;
  decision: SwipeDecision;
  reason?: RejectReason;
  /** Talle que el motor recomendo en el momento del swipe. */
  recommendedSize: string | null;
  fitScore: number;
  at: string;
}
