import { SlateView } from "@/components/SlateView";
import { buildSlate } from "@/lib/analysis/slate";
import { toSlateView } from "@/lib/analysis/view";
import { SAMPLE_LOGGED, SAMPLE_NOW, sampleEvents, sampleOdds, sampleRatings } from "@/lib/demo/sample";
import { DEFAULT_SETTINGS } from "@/lib/settings";

export default function SlatePage() {
  // Design preview on sample data; step 8b switches this to the database.
  const events = sampleEvents();
  const rows = buildSlate(events, sampleOdds(), sampleRatings(), DEFAULT_SETTINGS, SAMPLE_NOW);
  const games = toSlateView(rows, events, SAMPLE_LOGGED);
  return <SlateView games={games} evThreshold={DEFAULT_SETTINGS.evThreshold} sample />;
}
