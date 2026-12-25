import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EXPECTED_FIREBASE_PROJECT_ID } from "@/lib/firebase";

const root = process.cwd();

describe("Firebase project and Firestore rules invariants", () => {
  it("targets syn-api-check-26 in code and .firebaserc", () => {
    expect(EXPECTED_FIREBASE_PROJECT_ID).toBe("syn-api-check-26");
    const firebaserc = JSON.parse(readFileSync(path.join(root, ".firebaserc"), "utf8")) as {
      projects?: { default?: string };
    };
    expect(firebaserc.projects?.default).toBe("syn-api-check-26");
  });

  it("configures Firestore rules, indexes, and local emulator ports in firebase.json", () => {
    const firebaseJson = JSON.parse(readFileSync(path.join(root, "firebase.json"), "utf8")) as {
      firestore?: { rules?: string; indexes?: string };
      emulators?: { auth?: { port?: number }; firestore?: { port?: number } };
    };
    expect(firebaseJson.firestore?.rules).toBe("firestore.rules");
    expect(firebaseJson.firestore?.indexes).toBe("firestore.indexes.json");
    expect(firebaseJson.emulators?.firestore?.port).toBe(8080);
    expect(firebaseJson.emulators?.auth?.port).toBe(9099);
  });

  it("enforces deny-by-default, user ownership, field validation, and locked providerCatalog in firestore.rules", () => {
    const rules = readFileSync(path.join(root, "firestore.rules"), "utf8");

    expect(rules).toContain("rules_version = '2';");
    expect(rules).not.toMatch(/allow\s+read,\s*write:\s*if\s+true/);
    expect(rules).toMatch(/request\.auth\s*!=\s*null\s*&&\s*request\.auth\.uid\s*==\s*userId/);
    expect(rules).toContain("match /providerCatalog/{providerId}");
    expect(rules).toMatch(/allow read, create, update, delete: if false;/);
    expect(rules).toContain("allow update: if false;");
    expect(rules).toContain("data.createdAt == request.time");
    expect(rules).toContain("url.matches('^https?://[^\\\\s?#]+$')");
    expect(rules).toContain("!url.matches('^https?://[^/]*@.*')");
    expect(rules).toContain("isValidIsoTimestampString(data.checkedAt)");
    expect(rules).toContain("match /{document=**}");
    expect(rules).toMatch(/allow read, write: if false;/);
  });
});
