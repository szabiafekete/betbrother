/** `npm run db:migrate`; also runs before every Vercel build (`vercel-build`). */
import { runMigrations } from "@/db/migrate";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is not set; skipping migrations.");
} else {
  runMigrations(url).then(
    () => console.log("Database is up to date."),
    (err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    },
  );
}
