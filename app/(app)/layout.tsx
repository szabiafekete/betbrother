import { connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { QuotaCard } from "@/components/quota-card";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { getDb } from "@/db/client";
import { formatDateTime } from "@/lib/format";
import { getQuota } from "@/lib/propline";
import { DrizzleProplineRepo } from "@/lib/propline/repo";

const LIMIT = 1000;

async function readQuota() {
  await connection();
  try {
    const [quota, lastOdds] = await Promise.all([getQuota(), getDb().then((db) => new DrizzleProplineRepo(db).lastSuccessAt("odds"))]);
    return { used: quota.used, limit: LIMIT, updatedAt: lastOdds ? formatDateTime(lastOdds.toISOString()) : null };
  } catch (err) {
    console.error("quota read failed", err);
    return null;
  }
}

async function Quota() {
  return <QuotaCard quota={await readQuota()} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <SidebarProvider style={{ "--sidebar-width": "calc(var(--spacing) * 64)", "--header-height": "calc(var(--spacing) * 12)" } as CSSProperties}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring">
        Ugrás a tartalomra
      </a>
      <AppSidebar variant="inset" quota={<Suspense fallback={<QuotaCard quota={null} />}><Quota /></Suspense>} />
      <SidebarInset>
        <SiteHeader />
        <main id="main" tabIndex={-1} className="@container/main flex flex-1 flex-col gap-4 p-4 outline-none md:gap-6 lg:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
