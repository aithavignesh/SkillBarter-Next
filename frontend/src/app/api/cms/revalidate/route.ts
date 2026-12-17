import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isCmsAdminRole } from "@skillbarter/shared";

const backendOrigin = (process.env.BACKEND_API_URL || "http://localhost:4000").replace(/\/+$/, "");

async function authorizeRevalidation(req: NextRequest): Promise<boolean> {
  const secret = process.env.CMS_REVALIDATE_SECRET;
  const headerSecret = req.headers.get("x-cms-revalidate-secret");
  if (secret && headerSecret && headerSecret === secret) {
    return true;
  }

  const authHeader = req.headers.get("authorization");
  const cookieHeader = req.headers.get("cookie");
  if (!authHeader && !cookieHeader) return false;

  try {
    const res = await fetch(`${backendOrigin}/api/v1/auth/me`, {
      headers: {
        ...(authHeader ? { Authorization: authHeader } : {}),
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return false;
    const payload = (await res.json()) as { success?: boolean; data?: { user?: { role?: string } } };
    return Boolean(payload?.success && isCmsAdminRole(payload.data?.user?.role));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const authorized = await authorizeRevalidation(req);
  if (!authorized) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { paths?: string[] };
  revalidateTag("cms", "max");

  const defaultPaths = [
    "/",
    "/about",
    "/services",
    "/blog",
    "/careers",
    "/contact",
    "/clients",
    "/testimonials",
    "/faq",
    "/support/faq",
    "/privacy-policy",
    "/terms-of-service",
  ];
  const pathsToRevalidate = Array.from(new Set([...(Array.isArray(body.paths) ? body.paths : []), ...defaultPaths]));
  for (const target of pathsToRevalidate) {
    if (typeof target === "string" && target.startsWith("/")) {
      revalidatePath(target);
    }
  }

  return NextResponse.json({ success: true, revalidated: pathsToRevalidate });
}
