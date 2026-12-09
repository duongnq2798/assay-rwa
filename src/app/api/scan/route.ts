import { loadScan } from "@/lib/assay/load";

export const dynamic = "force-dynamic";

/** Machine-readable scanner output: every asset's assay plus the CMC receipts behind it. */
export async function GET() {
  const scan = await loadScan();
  if (!scan.ok) return Response.json({ error: scan.error }, { status: 502 });
  const { assays, issuers, universeSize, receipts, generatedAt } = scan.value;
  return Response.json(
    { generatedAt, universeSize, assets: assays, issuers, receipts },
    { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } },
  );
}
