import Link from "next/link";
import styles from "./AppHeader.module.css";
import { NavLinks } from "./NavLinks";

export type QuotaInfo = { used: number; limit: number; updatedAt: string | null };

export function AppHeader({ quota }: { quota: QuotaInfo | null }) {
  const share = quota ? Math.min(quota.used / quota.limit, 1) : 0;
  return (
    <header className={styles.band}>
      <div className={styles.inner}>
        <Link href="/" className={styles.wordmark}>
          BetBrother
        </Link>
        <NavLinks />
        <p className={styles.quota}>
          <span className={styles.quotaLabel}>Mai API-kérések</span>
          <span className={styles.quotaValue}>{quota ? `${quota.used} / ${quota.limit}` : "–"}</span>
          <span className={styles.quotaTrack} aria-hidden="true">
            <span style={{ inlineSize: `${share * 100}%` }} />
          </span>
          {quota?.updatedAt && <span className={styles.updated}>Frissítve {quota.updatedAt}</span>}
        </p>
      </div>
    </header>
  );
}
