import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { clerkOptions, isFromAnotherSite } from "~/lib/auth-site";

export default clerkMiddleware(async (auth, request) => {
  const path = request.nextUrl.pathname;
  const isSignIn = path === "/signin" || path.startsWith("/signin/");

  // The app is private; only /signin stays public.
  if (!isSignIn) {
    const { sessionClaims } = await auth.protect();
    if (isFromAnotherSite(sessionClaims)) {
      return new NextResponse("This session is for another site.", {
        status: 403,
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
