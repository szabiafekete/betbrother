import { Suspense } from "react";
import { SlateView } from "@/components/SlateView";
import { SlateSkeleton } from "@/components/SlateSkeleton";
import { loadSlate } from "@/lib/slate/load";

export default function SlatePage() {
  return (
    <Suspense fallback={<SlateSkeleton />}>
      <Slate />
    </Suspense>
  );
}

async function Slate() {
  const data = await loadSlate();
  return <SlateView {...data} />;
}
