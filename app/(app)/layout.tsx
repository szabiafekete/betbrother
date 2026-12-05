import { connection } from "next/server";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { formatTime } from "@/lib/format";
import { getQuota } from "@/lib/propline";
import { getDb } from "@/db/client";
import { DrizzleProplineRepo } from "@/lib/propline/repo";
import styles from "./shell.module.css";

const LIMIT = 1000;

async function readQuota() {
  await connection();
  try {
    const [quota, lastOdds] = await Promise.all([getQuota(), getDb().then((db) => new DrizzleProplineRepo(db).lastSuccessAt("odds"))]);
    return { used: quota.used, limit: LIMIT, updatedAt: lastOdds ? formatTime(lastOdds.toISOString()) : null };
  } catch (err) {
    console.error("quota read failed", err);
    return null;
  }
}

async function HeaderWithQuota() {
  return <AppHeader quota={await readQuota()} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#main" className="skip-link">
        Ugrás a tartalomra
      </a>
      <Suspense fallback={<AppHeader quota={null} />}>
        <HeaderWithQuota />
      </Suspense>
      <main id="main" className={styles.main} tabIndex={-1}>
        {children}
      </main>
    </>
  );
}
