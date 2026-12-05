import type { Metadata } from "next";
import { INTRO, STRATEGIES } from "@/content/strategiak";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Stratégiák · BetBrother" };

export default function StrategiesPage() {
  return (
    <article className={styles.page} aria-labelledby="strategies-title">
      <h1 id="strategies-title" className={styles.title}>
        Stratégiák
      </h1>
      <p className={styles.intro}>{INTRO}</p>
      <nav aria-label="Stratégiák listája" className={styles.toc}>
        <ul>
          {STRATEGIES.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.title}</a>
            </li>
          ))}
        </ul>
      </nav>
      {STRATEGIES.map((s) => (
        <section key={s.id} id={s.id} className={styles.entry} aria-labelledby={`${s.id}-title`}>
          <h2 id={`${s.id}-title`}>{s.title}</h2>
          <h3>Mit csinál</h3>
          <p>{s.whatItDoes}</p>
          <h3>Mikor használd</h3>
          <p>{s.whenToUse}</p>
          {s.params.length > 0 && (
            <table className={styles.params}>
              <thead>
                <tr>
                  <th scope="col">Beállítás</th>
                  <th scope="col">Alap</th>
                  <th scope="col">Javaslat</th>
                </tr>
              </thead>
              <tbody>
                {s.params.map((p) => (
                  <tr key={p.name}>
                    <th scope="row">{p.name}</th>
                    <td className={styles.default}>{p.default}</td>
                    <td>{p.suggestion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </article>
  );
}
