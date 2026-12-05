import { AppHeader } from "@/components/AppHeader";
import styles from "./shell.module.css";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Preview values; step 8b reads the real quota from the database.
  const quota = { used: 2, limit: 1000, updatedAt: "21:25" };
  return (
    <>
      <AppHeader quota={quota} />
      <main className={styles.main}>{children}</main>
    </>
  );
}
