import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // /api/catalog reads the CSV files at run time; make sure they're deployed with it.
  outputFileTracingIncludes: {
    "/api/catalog": ["./data/gonzaga_business_data/*.csv"],
  },
  // Tailwind is set up in postcss.config.mjs. The starter's Turbopack CSS loader
  // (@tailwindcss/turbopack) was removed because the dev server didn't pick up new classes.
};

export default nextConfig;
