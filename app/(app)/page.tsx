import { Suspense } from "react";
import { SlateSkeleton } from "@/components/slate/slate-skeleton";
import { SlateView } from "@/components/slate/slate-view";
import { loadSlate } from "@/lib/slate/load";

export default function SlatePage() {
  return (
    <Suspense fallback={<SlateSkeleton />}>
      <Slate />
    </Suspense>
  );
}

async function Slate() {
  return <SlateView {...await loadSlate()} />;
}
