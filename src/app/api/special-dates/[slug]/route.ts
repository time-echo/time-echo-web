import { NextRequest } from "next/server";
import { backendFetch } from "@/lib/server/backend-client";
import { handleRouteError, successResponse } from "@/lib/server/api-response";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const params: Record<string, string> = {};
    request.nextUrl.searchParams.forEach((val, key) => {
      params[key] = val;
    });

    const backendRes = await backendFetch(
      `/special_dates/${encodeURIComponent(slug)}`,
      {
        method: "GET",
        params,
      },
    );

    return successResponse(backendRes.data, backendRes.status);
  } catch (err) {
    return handleRouteError(err);
  }
}
