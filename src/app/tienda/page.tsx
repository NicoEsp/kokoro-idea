"use client";

import Link from "next/link";
import { useState } from "react";

import { GarmentSwatch } from "@/components/GarmentSwatch";
import { BRANDS } from "@/data/brands";
import { COLLECTIONS, productsOfCollection } from "@/data/products";
import { formatArs } from "@/lib/format";
import { scoreColor } from "@/components/FitReadout";
import { useStore } from "@/lib/store";

/**
 * Tienda de demostracion. Deliberadamente NO se parece a Kokoro: es el
 * ecommerce de la marca, y Kokoro aparece encima como una capa. Asi se ve para
 * que sirve la extension sin tener que instalar nada.
 */
export default function TiendaPage() {
  const [brandId, setBrandId] = useState(BRANDS[0].id);
  const { profile, fitFor } = useStore();

  const brand = BRANDS.find((b) => b.id === brandId)!;
  const collection = COLLECTIONS.find((c) => c.brandId === brandId)!;
  const products = productsOfCollection(collection);

  return (
    <div>
      <div className="border-b" style={{ background: "var(--surface)" }}>
        <div className="mx-auto max-w-5xl px-5 py-3">
          <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--muted)" }}>
            Estas navegando el ecommerce de la marca
          </p>
        </div>
      </div>

      <div
        className="px-5 py-10 text-center"
        style={{ background: brand.accent, color: "#fff" }}
      >
        <p className="text-[11px] uppercase tracking-[0.28em] opacity-80">{collection.season}</p>
        <h1 className="font-display mt-1 text-4xl sm:text-5xl">{brand.name}</h1>
        <p className="mt-2 text-sm opacity-90">{brand.tagline}</p>
      </div>

      <div className="mx-auto max-w-5xl px-5 py-6">
        <div className="scroll-x -mx-1 mb-6 flex gap-2 px-1">
          {BRANDS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBrandId(b.id)}
              className="whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition-colors"
              style={{
                borderColor: b.id === brandId ? b.accent : "var(--line-strong)",
                background: b.id === brandId ? b.accent : "transparent",
                color: b.id === brandId ? "#fff" : "var(--ink-soft)",
              }}
            >
              {b.name}
            </button>
          ))}
        </div>

        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl">{collection.name}</h2>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            {products.length} prendas
          </p>
        </div>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => {
            const fit = profile ? fitFor(product) : null;
            const score = fit?.recommended?.score;

            return (
              <li key={product.id}>
                <Link href={`/tienda/${product.id}`} className="group block">
                  <div
                    className="relative aspect-[3/4] overflow-hidden rounded-lg border"
                    style={{ background: "var(--surface-2)" }}
                  >
                    <GarmentSwatch
                      product={product}
                      className="h-full w-full p-4 transition-transform duration-300 group-hover:scale-105"
                    />
                    {typeof score === "number" && (
                      <span
                        className="absolute left-2 top-2 flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{ background: "var(--surface)", color: scoreColor(score) }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: scoreColor(score) }} />
                        {fit?.recommended?.size} · {score}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm leading-snug">{product.name}</p>
                  <p className="text-sm" style={{ color: "var(--muted)" }}>
                    {formatArs(product.priceArs)}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        {!profile && (
          <div
            className="mt-10 rounded-xl border p-5 text-center"
            style={{ background: "var(--surface)" }}
          >
            <p className="font-display text-lg">Todavia no sabemos como sos</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              Armá tu perfil y cada prenda de esta grilla te muestra tu talle y tu
              puntaje de calce, acá y en cualquier otra tienda.
            </p>
            <Link
              href="/onboarding"
              className="mt-4 inline-block rounded-full px-5 py-2 text-sm font-semibold"
              style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
            >
              Armar mi perfil
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
