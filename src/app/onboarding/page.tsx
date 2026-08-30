"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { Avatar } from "@/components/Avatar";
import { Chip, MeasureField } from "@/components/MeasureField";
import { REFERENCE_BRANDS, findChart } from "@/data/brands";
import { calibrateProfile } from "@/lib/calibration";
import { estimateMeasurements } from "@/lib/measurements";
import { useStore } from "@/lib/store";
import { CONSENT_COPY, ZONE_LABELS } from "@/lib/types";
import type {
  BodyMeasurements,
  CalibrationEntry,
  ConsentLevel,
  FitPreference,
  FitZone,
  GarmentCategory,
  UserProfile,
} from "@/lib/types";

const STEPS = ["Tu cuerpo", "Tus medidas", "Talles que usas", "Como te gusta", "Tus datos"];

const KEYWORDS = [
  "minimal",
  "oversize",
  "entallado",
  "estampado",
  "denim",
  "sastreria",
  "colores tierra",
  "negro siempre",
  "comodo",
  "llamativo",
];

const OCCASIONS = ["Trabajo", "Todos los dias", "Salida de noche", "Casamiento", "Vacaciones"];

const PREF_ZONES: FitZone[] = ["bust", "waist", "hip"];
const PREFS: FitPreference[] = ["ajustado", "regular", "holgado"];

const CALIBRATION_CATEGORIES: GarmentCategory[] = ["vestido", "remera", "jean", "pantalon"];

export default function OnboardingPage() {
  const router = useRouter();
  const { saveProfile } = useStore();

  const [step, setStep] = useState(0);
  const [height, setHeight] = useState(165);
  const [weight, setWeight] = useState(62);
  const [knowsMeasurements, setKnowsMeasurements] = useState<boolean | null>(null);

  const estimated = useMemo(() => estimateMeasurements(height, weight), [height, weight]);
  const [bust, setBust] = useState(90);
  const [waist, setWaist] = useState(72);
  const [hip, setHip] = useState(98);
  const [touched, setTouched] = useState(false);

  const [entries, setEntries] = useState<CalibrationEntry[]>([]);
  const [preferences, setPreferences] = useState<Partial<Record<FitZone, FitPreference>>>({
    bust: "regular",
    waist: "regular",
    hip: "regular",
  });
  const [keywords, setKeywords] = useState<string[]>([]);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [consent, setConsent] = useState<ConsentLevel>("agregado");

  // Si eligio estimar y todavia no toco nada, el avatar sigue a la estimacion.
  const measurements: BodyMeasurements = useMemo(
    () => ({
      height,
      weight,
      bust: knowsMeasurements === false && !touched ? estimated.bust : bust,
      waist: knowsMeasurements === false && !touched ? estimated.waist : waist,
      hip: knowsMeasurements === false && !touched ? estimated.hip : hip,
    }),
    [height, weight, knowsMeasurements, touched, estimated, bust, waist, hip],
  );

  const calibration = useMemo(
    () => calibrateProfile(measurements, entries, findChart),
    [measurements, entries],
  );

  const canAdvance =
    step === 0 ? knowsMeasurements !== null : step === 4 ? true : true;

  function finish() {
    const profile: UserProfile = {
      id: crypto.randomUUID(),
      measurements,
      measurementSource: knowsMeasurements === false && !touched ? "estimada" : "declarada",
      calibration: entries,
      fitPreferences: preferences,
      style: { keywords, occasions },
      consent,
      createdAt: new Date().toISOString(),
    };
    saveProfile(profile);
    router.push("/jugar");
  }

  function toggle(list: string[], value: string, set: (v: string[]) => void) {
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="order-2 lg:order-1">
          <ol className="mb-7 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {STEPS.map((label, i) => (
              <li
                key={label}
                className="flex items-center gap-1.5"
                style={{
                  color: i === step ? "var(--accent)" : i < step ? "var(--ink)" : "var(--muted)",
                  fontWeight: i === step ? 600 : 400,
                }}
              >
                <span
                  className="grid h-4 w-4 place-items-center rounded-full text-[10px]"
                  style={{
                    background: i <= step ? "var(--accent)" : "var(--line)",
                    color: i <= step ? "var(--accent-ink)" : "var(--muted)",
                  }}
                >
                  {i + 1}
                </span>
                {label}
              </li>
            ))}
          </ol>

          <div key={step} className="rise space-y-6">
            {step === 0 && (
              <section className="space-y-5">
                <header className="space-y-1.5">
                  <h1 className="font-display text-3xl">Empecemos por lo facil</h1>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    Con altura y peso ya podemos dibujarte. Las medidas finas vienen despues.
                  </p>
                </header>

                <MeasureField label="Altura" value={height} min={140} max={195} step={1} onChange={setHeight} />
                <MeasureField label="Peso" value={weight} min={40} max={140} step={0.5} unit="kg" onChange={setWeight} />

                <div className="space-y-2 pt-2">
                  <p className="text-sm font-medium">Sabes tus medidas de busto, cintura y cadera?</p>
                  <div className="flex flex-wrap gap-2">
                    <Chip active={knowsMeasurements === true} onClick={() => { setKnowsMeasurements(true); setTouched(true); }}>
                      Si, las tengo
                    </Chip>
                    <Chip active={knowsMeasurements === false} onClick={() => { setKnowsMeasurements(false); setTouched(false); }}>
                      No, estimalas por mi
                    </Chip>
                  </div>
                  {knowsMeasurements === false && (
                    <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                      Las estimamos y despues las afinamos con los talles que ya usas. Ese
                      segundo paso vale mas que la cinta metrica.
                    </p>
                  )}
                </div>
              </section>
            )}

            {step === 1 && (
              <section className="space-y-5">
                <header className="space-y-1.5">
                  <h1 className="font-display text-3xl">Tus medidas</h1>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    {knowsMeasurements === false
                      ? "Estas son nuestras estimaciones. Movelas si tenes el dato real."
                      : "Medite por encima de la ropa liviana, sin apretar la cinta."}
                  </p>
                </header>

                <MeasureField
                  label="Busto"
                  hint="Por la parte mas ancha, con la cinta paralela al piso."
                  value={measurements.bust}
                  min={70}
                  max={140}
                  onChange={(v) => { setBust(v); setTouched(true); }}
                />
                <MeasureField
                  label="Cintura"
                  hint="La parte mas angosta del torso, arriba del ombligo."
                  value={measurements.waist}
                  min={55}
                  max={130}
                  onChange={(v) => { setWaist(v); setTouched(true); }}
                />
                <MeasureField
                  label="Cadera"
                  hint="Por la parte mas ancha de la cadera y la cola."
                  value={measurements.hip}
                  min={75}
                  max={150}
                  onChange={(v) => { setHip(v); setTouched(true); }}
                />
              </section>
            )}

            {step === 2 && (
              <CalibrationStep entries={entries} setEntries={setEntries} />
            )}

            {step === 3 && (
              <section className="space-y-6">
                <header className="space-y-1.5">
                  <h1 className="font-display text-3xl">Como te gusta que te quede</h1>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    Dos personas con el mismo cuerpo compran talles distintos. Esto es lo que
                    separa una tabla de talles de una recomendacion.
                  </p>
                </header>

                <div className="space-y-3">
                  {PREF_ZONES.map((zone) => (
                    <div key={zone} className="flex flex-wrap items-center gap-2">
                      <span className="w-20 text-sm font-medium">{ZONE_LABELS[zone]}</span>
                      {PREFS.map((pref) => (
                        <Chip
                          key={pref}
                          active={preferences[zone] === pref}
                          onClick={() => setPreferences((p) => ({ ...p, [zone]: pref }))}
                        >
                          {pref}
                        </Chip>
                      ))}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">Que estas buscando</p>
                  <div className="flex flex-wrap gap-2">
                    {KEYWORDS.map((k) => (
                      <Chip key={k} active={keywords.includes(k)} onClick={() => toggle(keywords, k, setKeywords)}>
                        {k}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium">Para que ocasion</p>
                  <div className="flex flex-wrap gap-2">
                    {OCCASIONS.map((o) => (
                      <Chip key={o} active={occasions.includes(o)} onClick={() => toggle(occasions, o, setOccasions)}>
                        {o}
                      </Chip>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {step === 4 && (
              <section className="space-y-5">
                <header className="space-y-1.5">
                  <h1 className="font-display text-3xl">Que ve la marca</h1>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    Elegis vos, y lo podes cambiar cuando quieras. Kokoro le vende a las
                    marcas el nivel que autorizaste, nunca uno mas.
                  </p>
                </header>

                <div className="space-y-2.5">
                  {(Object.keys(CONSENT_COPY) as ConsentLevel[]).map((level) => {
                    const copy = CONSENT_COPY[level];
                    const active = consent === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setConsent(level)}
                        className="w-full rounded-xl border p-4 text-left transition-colors"
                        style={{
                          borderColor: active ? "var(--accent)" : "var(--line)",
                          background: active ? "var(--accent-soft)" : "var(--surface)",
                        }}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border"
                            style={{ borderColor: active ? "var(--accent)" : "var(--line-strong)" }}
                          >
                            {active && (
                              <span className="h-2 w-2 rounded-full" style={{ background: "var(--accent)" }} />
                            )}
                          </span>
                          <div className="space-y-1.5">
                            <p className="text-sm font-semibold">{copy.title}</p>
                            <p className="text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
                              {copy.blurb}
                            </p>
                            <p className="text-xs italic leading-relaxed" style={{ color: "var(--muted)" }}>
                              La marca ve: {copy.brandSees}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                  En este prototipo nada sale de tu navegador. El perfil vive en el
                  almacenamiento local y lo borras desde &ldquo;Mi calce&rdquo;.
                </p>
              </section>
            )}
          </div>

          <div className="mt-8 flex items-center gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="rounded-full border px-4 py-2 text-sm"
                style={{ borderColor: "var(--line-strong)", color: "var(--ink-soft)" }}
              >
                Atras
              </button>
            )}
            <button
              type="button"
              disabled={!canAdvance}
              onClick={() => (step === STEPS.length - 1 ? finish() : setStep((s) => s + 1))}
              className="rounded-full px-5 py-2 text-sm font-semibold disabled:opacity-40"
              style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
            >
              {step === STEPS.length - 1 ? "Ver la coleccion" : "Seguir"}
            </button>
            {step === 2 && entries.length === 0 && (
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Podes saltearlo, pero la precision baja bastante.
              </span>
            )}
          </div>
        </div>

        {/* Preview en vivo: el avatar se mueve mientras arrastra los controles. */}
        <aside className="order-1 lg:order-2">
          <div className="sticky top-20 rounded-2xl border p-4" style={{ background: "var(--surface)" }}>
            <div className="mx-auto max-w-[190px]">
              <Avatar measurements={calibration.measurements} showFitMap={false} />
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-center text-xs">
              {(["bust", "waist", "hip"] as const).map((zone) => (
                <div key={zone}>
                  <dt style={{ color: "var(--muted)" }}>{ZONE_LABELS[zone]}</dt>
                  <dd className="font-display text-base tabular-nums">
                    {Math.round(calibration.measurements[zone] ?? 0)}
                  </dd>
                </div>
              ))}
            </dl>

            {calibration.adjustments.length > 0 && (
              <div
                className="mt-3 rounded-lg border p-2.5 text-[11px] leading-relaxed"
                style={{ borderColor: "var(--accent)", color: "var(--ink-soft)" }}
              >
                <p className="mb-1 font-semibold" style={{ color: "var(--accent)" }}>
                  Ajustado por los talles que usas
                </p>
                {calibration.adjustments.map((adj) => (
                  <p key={adj.zone}>
                    {ZONE_LABELS[adj.zone]}: {adj.declared} &rarr; {adj.calibrated} cm
                  </p>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function CalibrationStep({
  entries,
  setEntries,
}: {
  entries: CalibrationEntry[];
  setEntries: (entries: CalibrationEntry[]) => void;
}) {
  const [brandId, setBrandId] = useState(REFERENCE_BRANDS[0].id);
  const [category, setCategory] = useState<GarmentCategory>("jean");
  const [sizeLabel, setSizeLabel] = useState("");
  const [howItFits, setHowItFits] = useState<CalibrationEntry["howItFits"]>("me queda bien");

  const chart = findChart(brandId, category);
  const options = chart?.rows.map((r) => r.label) ?? [];
  const effectiveSize = sizeLabel && options.includes(sizeLabel) ? sizeLabel : options[Math.floor(options.length / 2)] ?? "";

  function add() {
    if (!effectiveSize) return;
    setEntries([
      ...entries.filter((e) => !(e.referenceBrandId === brandId && e.category === category)),
      { referenceBrandId: brandId, category, sizeLabel: effectiveSize, howItFits },
    ]);
    setSizeLabel("");
  }

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <h1 className="font-display text-3xl">Que talle usas hoy</h1>
        <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          Esto es lo que mas mueve la aguja. Una prenda que ya usas y te queda bien
          dice mas de tu cuerpo que una cinta metrica mal apoyada.
        </p>
      </header>

      <div className="space-y-3 rounded-xl border p-4" style={{ background: "var(--surface)" }}>
        <label className="block space-y-1">
          <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>Marca</span>
          <select
            value={brandId}
            onChange={(e) => setBrandId(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
            style={{ background: "var(--bg)", borderColor: "var(--line-strong)" }}
          >
            {REFERENCE_BRANDS.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>Prenda</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as GarmentCategory)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ background: "var(--bg)", borderColor: "var(--line-strong)" }}
            >
              {CALIBRATION_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>Talle</span>
            <select
              value={effectiveSize}
              onChange={(e) => setSizeLabel(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ background: "var(--bg)", borderColor: "var(--line-strong)" }}
            >
              {options.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["me queda ajustado", "me queda bien", "me queda holgado"] as const).map((h) => (
            <Chip key={h} active={howItFits === h} onClick={() => setHowItFits(h)}>
              {h}
            </Chip>
          ))}
        </div>

        <button
          type="button"
          onClick={add}
          disabled={!effectiveSize}
          className="w-full rounded-lg border py-2 text-sm font-medium disabled:opacity-40"
          style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
        >
          Agregar
        </button>
      </div>

      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map((e, i) => {
            const brand = REFERENCE_BRANDS.find((b) => b.id === e.referenceBrandId);
            return (
              <li
                key={`${e.referenceBrandId}-${e.category}`}
                className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm"
                style={{ background: "var(--surface)" }}
              >
                <span className="flex-1">
                  <strong>{brand?.name}</strong> · {e.category} · talle {e.sizeLabel}
                  <span style={{ color: "var(--muted)" }}> ({e.howItFits})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setEntries(entries.filter((_, j) => j !== i))}
                  className="text-xs"
                  style={{ color: "var(--muted)" }}
                >
                  Quitar
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
