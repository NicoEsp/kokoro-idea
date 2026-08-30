import Link from "next/link";

import { HeroDemo } from "@/components/HeroDemo";

const STEPS = [
  {
    title: "Se arma un cuerpo, no un formulario",
    body: "Altura y peso alcanzan para empezar. Las medidas finas se corrigen solas cruzando los talles que ya usa en marcas que conoce, que es evidencia de comportamiento y no de memoria.",
  },
  {
    title: "Se prueba la coleccion, prenda por prenda",
    body: "Cada item de la campana aparece puesto en su avatar, con el talle que le corresponde y el mapa de donde aprieta y donde sobra. Se probaria o pasa, y si pasa dice por que.",
  },
  {
    title: "La marca recibe lo que su ecommerce no puede ver",
    body: "Que items generan intencion, en que talles, y sobre todo el motivo de cada descarte. En su propia tienda solo queda registro de lo que si se compro.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto max-w-5xl px-5 pb-12 pt-10 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            <p
              className="text-[11px] uppercase tracking-[0.22em]"
              style={{ color: "var(--accent)" }}
            >
              Prototipo · Kokoro
            </p>
            <h1 className="font-display text-4xl leading-[1.08] sm:text-5xl">
              Una capa de calce sobre el ecommerce de moda que ya usás.
            </h1>
            <p className="max-w-xl text-base leading-relaxed" style={{ color: "var(--ink-soft)" }}>
              Kokoro contesta una sola pregunta en el momento de la decision:{" "}
              <em>a mi, esto, como me queda</em>. Cargás tus medidas una vez y cada prenda de
              cada marca te dice tu talle, antes de comprar y antes de devolver.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/onboarding"
                className="rounded-full px-6 py-3 text-sm font-semibold"
                style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
              >
                Armar mi perfil
              </Link>
              <Link
                href="/tienda"
                className="rounded-full border px-6 py-3 text-sm"
                style={{ borderColor: "var(--line-strong)", color: "var(--ink-soft)" }}
              >
                Ver la tienda demo
              </Link>
            </div>
          </div>

          <HeroDemo />
        </div>
      </section>

      <section className="border-y" style={{ background: "var(--surface)" }}>
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-12 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="space-y-2">
              <span
                className="grid h-7 w-7 place-items-center rounded-full font-display text-sm"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                {i + 1}
              </span>
              <h2 className="font-display text-lg leading-snug">{step.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="font-display text-2xl">Recorrer el prototipo</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          Estan los dos lados del producto: lo que ve la usuaria y lo que compra la marca.
        </p>

        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card
            href="/onboarding"
            title="Onboarding"
            body="Cinco pasos, con el avatar transformandose en vivo y la calibracion por talles conocidos corrigiendo las medidas declaradas."
          />
          <Card
            href="/tienda"
            title="Tienda demo + extension"
            body="Un ecommerce cualquiera con el panel de Kokoro superpuesto. Es como se ve la extension antes de existir como extension."
          />
          <Card
            href="/jugar"
            title="Probador"
            body="La mecanica principal: una prenda por vez, puesta en tu avatar, probaria o paso, y el motivo del descarte."
          />
          <Card
            href="/marca"
            title="Panel de marca"
            body="Lo que se vende: intencion por item, motivos de descarte, curva antropometrica real y los huecos de talles que la marca no cubre."
          />
        </ul>
      </section>
    </div>
  );
}

function Card({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <li>
      <Link
        href={href}
        className="block h-full rounded-xl border p-5 transition-colors hover:border-[var(--accent)]"
        style={{ background: "var(--surface)" }}
      >
        <h3 className="font-display text-lg">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          {body}
        </p>
      </Link>
    </li>
  );
}
