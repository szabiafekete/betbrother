import { InfoIcon } from "lucide-react";
import type { Metadata } from "next";
import { StrategyGuide } from "@/components/strategy-guide";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { INTRO } from "@/content/strategiak";

export const metadata: Metadata = { title: "Stratégiák · BetBrother" };

export default function StrategiesPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Alert>
        <InfoIcon />
        <AlertDescription>{INTRO}</AlertDescription>
      </Alert>
      <StrategyGuide />
    </div>
  );
}
