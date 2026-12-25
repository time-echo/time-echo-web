import type { Metadata } from "next";
import { buildPageMetadata, resolveRequestLocale } from "@/lib/seo";
import { BackendClientError, backendFetch } from "@/lib/server/backend-client";

interface SpecialDateMetadataResponse {
  data?: {
    title?: string;
    description?: string;
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const locale = await resolveRequestLocale();
  const pathname = `/special-dates/${encodeURIComponent(slug)}`;

  try {
    const res = await backendFetch<SpecialDateMetadataResponse>(
      `/special_dates/${encodeURIComponent(slug)}`,
      {
        method: "GET",
        token: null,
        locale,
        timeoutMs: 5000,
        next: { revalidate: 3600 },
      },
    );

    const detail = res.data?.data;
    if (detail?.title) {
      return buildPageMetadata({
        pathname,
        titleOverride: detail.title,
        descriptionOverride: detail.description,
      });
    }
  } catch (err) {
    if (err instanceof BackendClientError && err.status === 404) {
      return buildPageMetadata({ pathname, noIndex: true });
    }
  }

  return buildPageMetadata({ pathname });
}

export default function SpecialDateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
