import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { backendFetch } from "@/lib/server/backend-client";

export const revalidate = 3600;

interface SpecialDatesSitemapResponse {
  data?: Array<{ slug?: string }>;
  meta?: { total_pages?: number };
}

async function fetchSpecialDateSlugs(): Promise<string[]> {
  const slugs = new Set<string>();

  try {
    let page = 1;
    let totalPages = 1;

    while (page <= totalPages && page <= 10) {
      const res = await backendFetch<SpecialDatesSitemapResponse>(
        "/special_dates",
        {
          method: "GET",
          params: { page, per_page: 100 },
          token: null,
          locale: "es",
          timeoutMs: 5000,
          next: { revalidate: 3600 },
        },
      );

      if (!res.ok) break;

      const items = Array.isArray(res.data?.data) ? res.data.data : [];
      for (const item of items) {
        if (typeof item?.slug === "string" && item.slug.trim()) {
          slugs.add(item.slug.trim());
        }
      }

      const nextTotal = res.data?.meta?.total_pages;
      totalPages =
        typeof nextTotal === "number" && nextTotal > 0 ? nextTotal : 1;
      page += 1;
    }
  } catch {
    return Array.from(slugs);
  }

  return Array.from(slugs);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();

  const publicRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "", changeFrequency: "weekly", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.5 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.5 },
  ];

  const staticEntries: MetadataRoute.Sitemap = publicRoutes.map(
    ({ path, changeFrequency, priority }) => {
      const url = `${siteUrl}${path}`;
      return {
        url,
        lastModified,
        changeFrequency,
        priority,
        alternates: {
          languages: {
            es: `${url}?locale=es`,
            en: `${url}?locale=en`,
          },
        },
      };
    },
  );

  const specialDateSlugs = await fetchSpecialDateSlugs();
  const specialDateEntries: MetadataRoute.Sitemap = specialDateSlugs.map(
    (slug) => {
      const url = `${siteUrl}/special-dates/${encodeURIComponent(slug)}`;
      return {
        url,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.8,
        alternates: {
          languages: {
            es: `${url}?locale=es`,
            en: `${url}?locale=en`,
          },
        },
      };
    },
  );

  return [...staticEntries, ...specialDateEntries];
}
