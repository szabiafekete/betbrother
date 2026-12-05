"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AppHeader.module.css";

const LINKS = [
  { href: "/", label: "Mai meccsek" },
  { href: "/fogadasok", label: "Fogadásaim" },
  { href: "/statisztika", label: "Statisztika" },
  { href: "/strategiak", label: "Stratégiák" },
  { href: "/beallitasok", label: "Beállítások" },
] as const;

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Fő menü" className={styles.nav}>
      <ul>
        {LINKS.map((l) => {
          const current = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={current ? "page" : undefined}>
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
