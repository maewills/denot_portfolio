import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {
    root: __dirname,
  },
  async redirects() {
    return [
      // Clean branded URL for the portfolio; swap the destination if the
      // portfolio moves (temporary redirect so browsers don't cache it).
      {
        source: "/portfolio",
        destination:
          "https://glossy-time-21a.notion.site/Megan-Williams-Product-Experience-Web-Designer-eb86f6ccb2c1839da28601613be432e5",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
