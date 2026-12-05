import { ActivityIcon, CalendarDaysIcon, SparklesIcon, TicketIcon } from "lucide-react";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime, formatPct } from "@/lib/format";

type Props = { games: number; valueTips: number; evThreshold: number; openBets: number; requestsToday: number; fetchedAt: string | null; resetAt: string };

export function SectionCards({ games, valueTips, evThreshold, openBets, requestsToday, fetchedAt, resetAt }: Props) {
  const cards = [
    { label: "Meccsek", value: games, icon: CalendarDaysIcon, foot: "a következő 36 órában" },
    { label: "Value tippek", value: valueTips, icon: SparklesIcon, foot: `legalább ${formatPct(evThreshold)} value` },
    { label: "Nyitott fogadások", value: openBets, icon: TicketIcon, foot: "eredményre várnak" },
    {
      label: "Mai API-kérések",
      value: `${requestsToday} / 1000`,
      icon: ActivityIcon,
      foot: `${fetchedAt ? `Szorzók: ${formatDateTime(fetchedAt)}. ` : ""}Újraindul ${resetAt}-kor.`,
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs md:gap-4 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      {cards.map((c) => (
        <Card key={c.label} className="@container/card gap-2 py-4 md:gap-4 md:py-6">
          <CardHeader className="px-4 md:px-6">
            <CardDescription>{c.label}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{c.value}</CardTitle>
            <CardAction>
              <c.icon className="size-4 text-muted-foreground" aria-hidden="true" />
            </CardAction>
          </CardHeader>
          <CardFooter className="px-4 text-xs text-muted-foreground md:px-6 md:text-sm">{c.foot}</CardFooter>
        </Card>
      ))}
    </div>
  );
}
