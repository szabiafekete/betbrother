import Image from "next/image";
import { teamLogoUrl } from "@/lib/teams";
import { cn } from "@/lib/utils";

/** ESPN team logo; the dark-background variant shows in dark mode. Decorative: the team name sits next to it. */
export function TeamLogo({ team, size = 20, className }: { team: string; size?: number; className?: string }) {
  const light = teamLogoUrl(team, "light");
  const dark = teamLogoUrl(team, "dark");
  if (!light || !dark) return null;
  const common = { width: size, height: size, unoptimized: true, className: cn("shrink-0 object-contain", className) };
  return (
    <>
      <Image src={light} alt="" {...common} className={cn(common.className, "dark:hidden")} />
      <Image src={dark} alt="" {...common} className={cn(common.className, "hidden dark:block")} />
    </>
  );
}
