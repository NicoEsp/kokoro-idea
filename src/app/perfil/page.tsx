"use client";

import Link from "next/link";
import { useMemo } from "react";

import { Avatar } from "@/components/Avatar";
import { ConfidenceBadge } from "@/components/FitReadout";
import { BRANDS } from "@/data/brands";
import { PRODUCTS } from "@/data/products";
import { cm } from "@/lib/measurements";
import { useStore } from "@/lib/store";
import { CATEGORY_LABELS, CONSENT_COPY, ZONE_LABELS } from "@/lib/types";
import type { Confidence, ConsentLevel, GarmentCategory } from "@/lib/types";

/**
 * Mi calce: lo que la usuaria recibe a cambio de sus datos.
 *
 * La promesa del producto no es "descuentos": es no volver a errarle al talle.
 * Esta pantalla es la promesa cumplida, y por eso muestra tambien el rango de
 * talles dentro de una misma marca, que es la parte que nadie te dice.
 */
export default function PerfilPage() {
  const { profile, calibration, fitFor, updateProfile, resetProfile, hydrated, swipes } =
    useStore();

  const byBrand = useMemo(() => {
    if (!profile) return [];
    return BRANDS.map((brand) => {
      const categories = new Map<
        GarmentCategory,
        { sizes: string[]; confidence: Confidence }
      >();

      for (const product of PRODUCTS.filter((p) => p.brandId === brand.id)) {
        const result = fitFor(product);
        const size = result?.recommended?.size;
        if (!size || !result) continue;
        const entry = categories.get(product.category) ?? {
          sizes: [],
          confidence: result.confidence,
        };
        if (!entry.sizes.includes(size)) entry.sizes.push(size);
        categories.set(product.category, entry);
      }

      return { brand, categories: [...categories.entries()] };
    });
  }, [profile, fitFor]);

  if (!hydrated) return <div className="px-5 py-20" />;

  if (!profile || !calibration) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <h1 className="font-display text-3xl">Todavia no hay perfil</h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          Armá el tuyo y esta pagina te dice que talle pedir en cada marca.
        </p>
        <Link
          href="/onboarding"
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-semibold"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
        >
          Armar mi perfil
        </Link>
      </div>
    );
  }

  const m = calibration.measurements;

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-2xl border p-4" style={{ background: "var(--surface)" }}>
            <div className="mx-auto max-w-[180px]">
              <Avatar measurements={m} showFitMap={false} />
            </div>
            <dl className="mt-3 space-y-1.5 border-t pt-3 text-sm">
              <Row label="Altura" value={cm(m.height)} />
              <Row label={ZONE_LABELS.bust} value={cm(m.bust)} />
              <Row label={ZONE_LABELS.waist} value={cm(m.waist)} />
              <Row label={ZONE_LABELS.hip} value={cm(m.hip)} />
            </dl>
          </div>

          {calibration.adjustments.length > 0 && (
            <div
              className="rounded-xl border p-3.5 text-xs leading-relaxed"
              style={{ background: "var(--surface)", borderColor: "var(--accent)" }}
            >
              <p className="mb-1.5 font-semibold" style={{ color: "var(--accent)" }}>
                Calibrado con {profile.calibration.length}{" "}
                {profile.calibration.length === 1 ? "marca" : "marcas"}
              </p>
              {calibration.adjustments.map((adj) => (
                <p key={adj.zone} style={{ color: "var(--ink-soft)" }}>
                  {ZONE_LABELS[adj.zone]}: dijiste {cm(adj.declared)}, usamos {cm(adj.calibrated)}
                </p>
              ))}
            </div>
          )}

          <Link
            href="/onboarding"
            className="block rounded-full border py-2 text-center text-sm"
            style={{ borderColor: "var(--line-strong)", color: "var(--ink-soft)" }}
          >
            Editar mis medidas
          </Link>
        </aside>

        <div className="space-y-10">
          <section>
            <h1 className="font-display text-3xl">Tu talle en cada marca</h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              Calculado contra la tabla real de cada marca y el corte de cada prenda. Cuando
              ves dos talles en una misma fila, es porque dentro de esa marca el talle te
              cambia segun la prenda.
            </p>

            <div className="mt-5 space-y-5">
              {byBrand.map(({ brand, categories }) => (
                <div key={brand.id} className="rounded-xl border p-4" style={{ background: "var(--surface)" }}>
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: brand.accent }} />
                    <h2 className="font-display text-lg">{brand.name}</h2>
                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                      {brand.vanitySizingBiasCm > 0
                        ? "talla chico"
                        : brand.vanitySizingBiasCm < 0
                          ? "talla generoso"
                          : "talla estandar"}
                    </span>
                  </div>

                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {categories.map(([category, entry]) => (
                      <li key={category}>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          {CATEGORY_LABELS[category]}
                        </p>
                        <p className="font-display text-2xl leading-tight">
                          {entry.sizes.sort().join(" / ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl">Precision de tu perfil</h2>
              <ConfidenceBadge
                confidence={
                  calibration.strength >= 0.65
                    ? "alta"
                    : calibration.strength >= 0.35
                      ? "media"
                      : "baja"
                }
              />
            </div>
            <p className="mt-1 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              {profile.calibration.length === 0
                ? "Todavia no calibraste con ninguna marca. Decinos que talle usas en dos marcas que ya tenes en el placard y esto sube a precision alta."
                : `Calibrado con ${profile.calibration.length} ${profile.calibration.length === 1 ? "marca" : "marcas"}. Cada marca que agregues afina menos que la anterior: con tres ya llegaste al techo.`}
            </p>
            <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
              Prendas evaluadas hasta ahora: <strong style={{ color: "var(--ink)" }}>{swipes.length}</strong>
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl">Tus datos</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              Nivel actual: <strong style={{ color: "var(--ink)" }}>{CONSENT_COPY[profile.consent].title}</strong>.
              Bajarlo tiene efecto inmediato.
            </p>

            <div className="mt-4 space-y-2.5">
              {(Object.keys(CONSENT_COPY) as ConsentLevel[]).map((level) => {
                const copy = CONSENT_COPY[level];
                const active = profile.consent === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => updateProfile({ consent: level })}
                    className="w-full rounded-xl border p-4 text-left"
                    style={{
                      borderColor: active ? "var(--accent)" : "var(--line)",
                      background: active ? "var(--accent-soft)" : "var(--surface)",
                    }}
                  >
                    <p className="text-sm font-semibold">{copy.title}</p>
                    <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--ink-soft)" }}>
                      {copy.blurb}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={resetProfile}
              className="mt-5 rounded-full border px-4 py-2 text-sm"
              style={{ borderColor: "var(--fit-tight)", color: "var(--fit-tight)" }}
            >
              Borrar mi perfil y mi historial
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt style={{ color: "var(--muted)" }}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
