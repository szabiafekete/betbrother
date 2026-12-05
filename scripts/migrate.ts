/** `npm run db:migrate`; also runs before every Vercel build (`vercel-build`). */
import { runMigrations, shouldMigrate } from "@/db/migrate";

const url = process.env.DATABASE_URL;
if (!url || !shouldMigrate(process.env)) {
  console.log("Skipping migrations (no DATABASE_URL, or a preview build).");
} else {
  runMigrations(url).then(
    () => console.log("Database is up to date."),
    (err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    },
  );
}
