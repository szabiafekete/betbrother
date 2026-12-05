import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "Belépés · BetBrother" };

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.wordmark}>BetBrother</h1>
        <p className={styles.sub}>NBA-szorzók és fogadásnapló</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
