import { loadAsset } from "@/lib/assay/load";

export const dynamic = "force-dynamic";

/** Machine-readable assay for one asset, e.g. /api/asset/gold or /api/asset/nvidia. */
export async function GET(_req: Request, ctx: RouteContext<"/api/asset/[slug]">) {
  const { slug } = await ctx.params;
  const res = await loadAsset(slug);
  if (!res.ok) return Response.json({ error: res.error }, { status: res.notFound ? 404 : 502 });
  const { assay, history, sigmaDaily, receipts } = res.value;
  return Response.json(
    {
      asset: assay,
      sigmaDaily,
      history: history.map(({ points, ...stats }) => ({ ...stats, hours: points.length })),
      receipts,
    },
    { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } },
  );
}
