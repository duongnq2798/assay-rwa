import type { NextConfig } from "next";

// Data freshness is controlled per CMC request with `fetch(..., { next: { revalidate } })`
// (see src/lib/cmc/rwa.ts), so the classic caching model is used here.
const nextConfig: NextConfig = {
  cacheComponents: false,
  poweredByHeader: false,
};

export default nextConfig;
