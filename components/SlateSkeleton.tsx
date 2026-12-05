import styles from "./SlateView.module.css";

export function SlateSkeleton() {
  return (
    <section aria-busy="true" aria-label="Meccsek betöltése">
      <div className={styles.toolbar}>
        <h1 className={styles.title}>Mai meccsek</h1>
      </div>
      <div className={styles.skeleton}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={styles.skeletonRow} />
        ))}
      </div>
    </section>
  );
}
