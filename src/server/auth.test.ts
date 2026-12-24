import { beforeEach, expect, mock, test } from "bun:test";

type Row = {
  id: string;
  clerkId: string | null;
  email: string | null;
  name: string | null;
  image: string | null;
  emailVerified: Date | null;
};
type Where = { id?: string; clerkId?: string; email?: string };

let rows: Row[] = [];
let signedIn: { id: string; email: string } | null = null;

mock.module("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: signedIn?.id ?? null }),
  currentUser: async () =>
    signedIn && {
      firstName: "Mike",
      primaryEmailAddress: { emailAddress: signedIn.email },
      emailAddresses: [],
    },
}));

const find = (where: Where) =>
  rows.find((row) =>
    Object.entries(where).every(([key, value]) => row[key as "id"] === value),
  ) ?? null;

mock.module("~/server/db", () => ({
  db: {
    user: {
      findUnique: async ({ where }: { where: Where }) => find(where),
      update: async ({ where, data }: { where: Where; data: Partial<Row> }) =>
        Object.assign(find(where) as Row, data),
      create: async ({ data }: { data: Omit<Row, "id"> }) => {
        const row = { id: `new-${rows.length}`, ...data };
        rows.push(row);
        return row;
      },
    },
  },
}));

const { auth } = await import("./auth");

const OWNER: Row = {
  id: "owner",
  clerkId: "user_mike",
  email: "mike@example.com",
  name: "Mike",
  image: null,
  emailVerified: null,
};

beforeEach(() => {
  rows = [{ ...OWNER }];
});

// It doesn't matter on which site somebody signed in: Clerk's id is the same.
test("the same Clerk account keeps its data", async () => {
  signedIn = { id: "user_mike", email: "mike@example.com" };
  expect((await auth())?.user.id).toBe("owner");
  expect(rows).toEqual([OWNER]);
});

test("a new email on the same Clerk account keeps the data", async () => {
  signedIn = { id: "user_mike", email: "new@example.com" };
  expect((await auth())?.user.id).toBe("owner");
  expect(rows).toHaveLength(1);
});

test("a new Clerk account with the same email gets the data back", async () => {
  signedIn = { id: "user_mike_2", email: "mike@example.com" };
  expect((await auth())?.user.id).toBe("owner");
  expect(rows).toMatchObject([{ id: "owner", clerkId: "user_mike_2" }]);
});

test("another account never sees the owner's data", async () => {
  signedIn = { id: "user_other", email: "other@example.com" };
  expect((await auth())?.user.id).toBe("new-1");
  expect(rows[0]).toEqual(OWNER);
});

test("nobody signed in, nobody found", async () => {
  signedIn = null;
  expect(await auth()).toBeNull();
  expect(rows).toEqual([OWNER]);
});
