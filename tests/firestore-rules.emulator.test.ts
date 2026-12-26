import { readFileSync } from "node:fs";
import path from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const PROJECT_ID = "syn-api-check-26";
const RULES = readFileSync(path.join(process.cwd(), "firestore.rules"), "utf8");

function validCheckData(overrides: Record<string, unknown> = {}) {
  return {
    url: "https://api.example.com/v1/health",
    status: "healthy",
    httpStatus: 200,
    durationMs: 145,
    checkedAt: "2026-12-25T03:00:00.000Z",
    contentType: "application/json",
    summary: "Endpoint responded with HTTP 200 OK.",
    createdAt: serverTimestamp(),
    ...overrides,
  };
}

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: RULES,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("firestore.rules emulator verification", () => {
  it("allows an authenticated user to create, read, and delete their own check document", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();
    const ref = doc(aliceDb, "users", "alice", "checks", "check-1");

    await assertSucceeds(setDoc(ref, validCheckData()));
    await assertSucceeds(getDoc(ref));
    await assertSucceeds(deleteDoc(ref));
  });

  it("denies updating an existing check document even for the owner", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();
    const ref = doc(aliceDb, "users", "alice", "checks", "check-1");

    await assertSucceeds(setDoc(ref, validCheckData()));
    await assertFails(updateDoc(ref, { summary: "tampered" }));
  });

  it("denies unauthenticated access to user checks", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const ref = doc(anonDb, "users", "alice", "checks", "check-1");

    await assertFails(setDoc(ref, validCheckData()));
    await assertFails(getDoc(ref));
    await assertFails(deleteDoc(ref));
  });

  it("denies reading, creating, or deleting another user's checks", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();
    const bobDb = testEnv.authenticatedContext("bob").firestore();

    await assertSucceeds(setDoc(doc(aliceDb, "users", "alice", "checks", "check-1"), validCheckData()));
    await assertFails(getDoc(doc(bobDb, "users", "alice", "checks", "check-1")));
    await assertFails(setDoc(doc(bobDb, "users", "alice", "checks", "check-2"), validCheckData()));
    await assertFails(deleteDoc(doc(bobDb, "users", "alice", "checks", "check-1")));
  });

  it("rejects query strings, fragments, embedded credentials, and non-HTTP URLs", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();

    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "q"), validCheckData({
      url: "https://api.example.com/health?api_key=sk-secret",
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "f"), validCheckData({
      url: "https://api.example.com/health#token=secret",
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "c"), validCheckData({
      url: "https://user:pass@api.example.com/health",
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "s"), validCheckData({
      url: "javascript:alert(1)",
    })));
  });

  it("rejects extra fields, invalid types, invalid status, out-of-range durationMs, invalid checkedAt, and spoofed createdAt", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();

    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "extra"), validCheckData({
      apiKey: "sk-live-secret",
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "bad-status"), validCheckData({
      status: "compromised",
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "bad-http"), validCheckData({
      httpStatus: 999,
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "bad-duration"), validCheckData({
      durationMs: 120001,
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "bad-date"), validCheckData({
      checkedAt: "not-a-timestamp",
    })));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "checks", "spoof-time"), validCheckData({
      createdAt: new Date("2020-01-01T00:00:00.000Z"),
    })));
  });

  it("locks providerCatalog against all client reads and writes", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();
    const anonDb = testEnv.unauthenticatedContext().firestore();

    await assertFails(getDoc(doc(anonDb, "providerCatalog", "openai")));
    await assertFails(setDoc(doc(anonDb, "providerCatalog", "openai"), { name: "Fake" }));
    await assertFails(getDoc(doc(aliceDb, "providerCatalog", "openai")));
    await assertFails(setDoc(doc(aliceDb, "providerCatalog", "openai"), { name: "Fake" }));
    await assertFails(deleteDoc(doc(aliceDb, "providerCatalog", "openai")));
  });

  it("denies access to unauthorized collections by default", async () => {
    const aliceDb = testEnv.authenticatedContext("alice").firestore();

    await assertFails(getDoc(doc(aliceDb, "secrets", "config")));
    await assertFails(setDoc(doc(aliceDb, "secrets", "config"), { value: "x" }));
    await assertFails(setDoc(doc(aliceDb, "users", "alice", "preferences", "theme"), { dark: true }));
  });
});
