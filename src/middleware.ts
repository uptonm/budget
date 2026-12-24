import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { clerkOptions, isFromAnotherSite, refusalPage } from "~/lib/auth-site";

export default clerkMiddleware(async (auth, request) => {
  const path = request.nextUrl.pathname;
  const isSignIn = path === "/signin" || path.startsWith("/signin/");

  // Without this site's session, Clerk has to hand over a new one.
  if (isSignIn && request.nextUrl.searchParams.has("again")) {
    const response = NextResponse.redirect(new URL("/", request.url));
    for (const { name } of request.cookies.getAll()) {
      if (name.startsWith("__session")) response.cookies.delete(name);
    }
    return response;
  }

  // The app is private; only /signin stays public.
  if (!isSignIn) {
    const { sessionClaims } = await auth.protect();
    if (isFromAnotherSite(sessionClaims)) {
      return new NextResponse(refusalPage(sessionClaims), {
        status: 403,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  }
}, clerkOptions);

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|json|jpe?g|png|gif|svg|webp|ico|ttf|woff2?|map)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
