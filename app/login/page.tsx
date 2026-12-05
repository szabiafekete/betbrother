import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Belépés · BetBrother" };

export default function LoginPage() {
  return (
    <main>
      <h1>BetBrother</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
