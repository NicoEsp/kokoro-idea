"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/tienda", label: "Tienda demo" },
  { href: "/jugar", label: "Probador" },
  { href: "/perfil", label: "Mi calce" },
  { href: "/marca", label: "Panel de marca" },
];

export function Nav() {
  const pathname = usePathname();
  const { profile, hydrated } = useStore();

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur"
      style={{ background: "color-mix(in srgb, var(--bg) 88%, transparent)" }}
    >
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-3">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight">
          Kokoro
        </Link>

        <nav className="scroll-x -mx-1 flex flex-1 items-center gap-1 px-1">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors"
                style={{
                  background: active ? "var(--accent-soft)" : "transparent",
                  color: active ? "var(--accent)" : "var(--muted)",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {hydrated && !profile && (
          <Link
            href="/onboarding"
            className="hidden whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium sm:block"
            style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
          >
            Armar mi perfil
          </Link>
        )}
      </div>
    </header>
  );
}
