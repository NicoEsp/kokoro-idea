import type { Metadata } from "next";

import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Kokoro — tu talle en cada marca",
  description:
    "Capa de calce y gamificacion sobre ecommerce de moda: probate la coleccion en un avatar con tus medidas y enterate que talle pedir antes de comprar.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body className="min-h-screen">
        <StoreProvider>
          <Nav />
          <main>{children}</main>
          <footer
            className="mt-24 border-t px-5 py-10 text-xs leading-relaxed"
            style={{ color: "var(--muted)" }}
          >
            <div className="mx-auto max-w-5xl space-y-2">
              <p>
                Prototipo. Marcas, prendas y tablas de talles son ficticias. Tus
                medidas no salen de este navegador: no hay servidor detras.
              </p>
              <p>Kokoro · nombre de trabajo</p>
            </div>
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
