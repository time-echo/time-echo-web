import { NextRequest } from "next/server";
import { backendFetch } from "@/lib/server/backend-client";
import { handleRouteError, successResponse } from "@/lib/server/api-response";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const { token } = await context.params;
    const backendRes = await backendFetch(
      `/shared_letters/${encodeURIComponent(token)}/open`,
      {
        method: "POST",
        token: null,
      },
    );

    return successResponse(backendRes.data, backendRes.status);
  } catch (err) {
    return handleRouteError(err);
  }
}
