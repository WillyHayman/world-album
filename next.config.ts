import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { contentPolicy } from "./lib/csp";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Room for card artwork. The database allows files up to 2 MB.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    // The editors' tool gets a stricter policy from proxy.ts.
    {
      source: "/:path((?!admin(?:/|$)).*)",
      headers: [{ key: "Content-Security-Policy", value: contentPolicy() }],
    },
  ],
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
