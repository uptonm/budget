import { expect, test } from "bun:test";

async function load(name: "live" | "test") {
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = `pk_${name}_x`;
  return (await import(`./auth-site?${name}`)) as typeof import("./auth-site");
}

test("the live site signs people in at auth.uptonm.dev and gets them back", async () => {
  const { clerkOptions, signInPage } = await load("live");
  expect(clerkOptions.signInUrl).toBe("https://auth.uptonm.dev/");
  expect(signInPage).toBe(
    "https://auth.uptonm.dev/?redirect_url=https%3A%2F%2Fbudget.uptonm.dev%2F",
  );
});

test.each([
  ["made for this site", { azp: "https://budget.uptonm.dev" }, false],
  ["made for the auth site", { azp: "https://auth.uptonm.dev" }, false],
  ["made for Agent Tools", { azp: "https://tools.uptonm.dev" }, true],
  ["made for Facet", { azp: "https://facet.uptonm.dev" }, true],
  ["made for a lookalike", { azp: "https://auth.uptonm.dev.example" }, true],
  ["that names no site", {}, false],
  ["with an empty site", { azp: "" }, false],
])("on the live site, a session %s", async (_, session, refused) => {
  const { isFromAnotherSite } = await load("live");
  expect(isFromAnotherSite(session)).toBe(refused);
});

test("previews keep their own form and take their own sessions", async () => {
  const { clerkOptions, isFromAnotherSite, signInPage } = await load("test");
  expect(clerkOptions.signInUrl).toBe("/signin");
  expect(signInPage).toBeUndefined();
  expect(isFromAnotherSite({ azp: "https://preview.example.com" })).toBe(false);
});

test("the refusal names the site and leads to a new session", async () => {
  const { refusalPage } = await load("live");
  const page = refusalPage({ azp: "https://tools.uptonm.dev" });
  expect(page).toContain("This session is for tools.uptonm.dev.");
  expect(page).toContain('href="/signin?again"');
});

test.each(["https://a.dev/<script>", "javascript:alert(1)", '"><b>', ""])(
  "the refusal doesn't repeat %o",
  async (azp) => {
    const { refusalPage } = await load("live");
    expect(refusalPage({ azp })).toContain("This session is for another site.");
  },
);
