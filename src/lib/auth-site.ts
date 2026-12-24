/** Signs people in for every site on uptonm.dev. */
const AUTH_SITE = "https://auth.uptonm.dev/";
const THIS_SITE = "https://budget.uptonm.dev";

// Previews and local builds use Clerk's development instance, which that page
// doesn't know. They keep their own form at /signin.
const isLive =
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_live_") ??
  false;

/** Where to sign in on the live site. Undefined where /signin has its own form. */
export const signInPage = isLive
  ? `${AUTH_SITE}?redirect_url=${encodeURIComponent(`${THIS_SITE}/`)}`
  : undefined;

export const clerkOptions = { signInUrl: isLive ? AUTH_SITE : "/signin" };

/**
 * Whether a session was made for another site on uptonm.dev.
 *
 * Clerk's `authorizedParties` also refuses sessions that name no site (`azp`).
 * Clerk can hand over such a session when somebody arrives from the auth site,
 * and with that option they would be sent back and forth without end.
 * https://github.com/clerk/javascript/issues/9249
 */
export function isFromAnotherSite(session: { azp?: string }) {
  return isLive && !!session.azp && session.azp !== THIS_SITE;
}
