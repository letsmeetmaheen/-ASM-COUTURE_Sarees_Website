import { NextResponse, type NextRequest } from "next/server";

// Fast cookie gate only — real session + role checks happen server-side in each layout/action.
const PROTECTED = [/^\/admin/, /^\/account\/(?!login|register|forgot-password|reset-password)/, /^\/account$/];
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PROTECTED.some((r) => r.test(pathname)) && !req.cookies.get("asme_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/account/login"; url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = { matcher: ["/admin/:path*", "/account/:path*", "/account"] };
