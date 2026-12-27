import { NextResponse } from "next/server";
import { siteLocales } from "@/lib/localeConfig";

export function proxy(request) {
  const firstSegment = request.nextUrl.pathname.split("/")[1]?.toLowerCase();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(
    "x-site-locale",
    siteLocales.includes(firstSegment) ? firstSegment : "id"
  );

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
