import { ActivityIcon } from "lucide-react";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";

export type QuotaInfo = { used: number; limit: number; updatedAt: string | null };

/** API usage in the sidebar footer; collapses to an icon with a tooltip. */
export function QuotaCard({ quota }: { quota: QuotaInfo | null }) {
  const share = quota ? Math.min(quota.used / quota.limit, 1) : 0;
  const label = quota ? `Mai API-kérések: ${quota.used} / ${quota.limit}` : "Mai API-kérések: –";
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton tooltip={label} className="h-auto cursor-default flex-col items-stretch gap-1.5 py-2 hover:bg-transparent active:bg-transparent">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <ActivityIcon className="size-4" />
            <span className="group-data-[collapsible=icon]:hidden">Mai API-kérések</span>
            <span className="ml-auto font-medium tabular-nums text-foreground group-data-[collapsible=icon]:hidden">
              {quota ? `${quota.used} / ${quota.limit}` : "–"}
            </span>
          </span>
          <span className="h-1.5 overflow-hidden rounded-full bg-muted group-data-[collapsible=icon]:hidden" aria-hidden="true">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
          </span>
          {quota?.updatedAt && (
            <span className="text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">Szorzók frissítve: {quota.updatedAt}</span>
          )}
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
