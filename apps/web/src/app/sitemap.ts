import type { MetadataRoute } from "next";

const SITE_URL = "https://maplewealth.kasimkazmi.com";

const PUBLIC_PATHS = ["/", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}`, lastModified: new Date() }));
}
