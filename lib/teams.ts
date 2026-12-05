/** NBA team name (as PropLine sends it) → ESPN logo code. */
export const NBA_TEAMS: Record<string, string> = {
  "Atlanta Hawks": "atl",
  "Boston Celtics": "bos",
  "Brooklyn Nets": "bkn",
  "Charlotte Hornets": "cha",
  "Chicago Bulls": "chi",
  "Cleveland Cavaliers": "cle",
  "Dallas Mavericks": "dal",
  "Denver Nuggets": "den",
  "Detroit Pistons": "det",
  "Golden State Warriors": "gs",
  "Houston Rockets": "hou",
  "Indiana Pacers": "ind",
  "Los Angeles Clippers": "lac",
  "Los Angeles Lakers": "lal",
  "Memphis Grizzlies": "mem",
  "Miami Heat": "mia",
  "Milwaukee Bucks": "mil",
  "Minnesota Timberwolves": "min",
  "New Orleans Pelicans": "no",
  "New York Knicks": "ny",
  "Oklahoma City Thunder": "okc",
  "Orlando Magic": "orl",
  "Philadelphia 76ers": "phi",
  "Phoenix Suns": "phx",
  "Portland Trail Blazers": "por",
  "Sacramento Kings": "sac",
  "San Antonio Spurs": "sa",
  "Toronto Raptors": "tor",
  "Utah Jazz": "utah",
  "Washington Wizards": "wsh",
};

/** Small (64 px) ESPN team logo; the dark variant is made for dark backgrounds. */
export function teamLogoUrl(team: string, variant: "light" | "dark" = "light"): string | null {
  const code = NBA_TEAMS[team];
  if (!code) return null;
  const folder = variant === "dark" ? "500-dark" : "500";
  return `https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/${folder}/${code}.png&h=64&w=64`;
}
