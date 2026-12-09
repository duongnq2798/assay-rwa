import type { Grade as G } from "@/lib/assay/analytics";

export function Grade({ grade, title }: { grade: G; title?: string }) {
  const cls = grade === "—" ? "g-none" : `g-${grade}`;
  return (
    <span className={`grade ${cls}`} title={title ?? (grade === "—" ? "Not graded" : `Assay grade ${grade}`)}>
      {grade === "—" ? "·" : grade}
    </span>
  );
}
