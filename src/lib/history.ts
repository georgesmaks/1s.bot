import { signInAnonymously } from "firebase/auth";
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
import { firebaseAuth, firebaseConfigured, firestore } from "@/lib/firebase";
import type { ApiCheckResult } from "@/lib/inspect";

export type CheckHistoryItem = {
  id: string;
  url: string;
  status: ApiCheckResult["status"];
  httpStatus: number | null;
  durationMs: number;
  checkedAt: string;
  contentType: string | null;
  summary: string;
};

export type CheckHistoryMetadata = Omit<CheckHistoryItem, "id">;

/**
 * Strip credentials, query strings, and fragments before persisting a checked URL
 * so secrets such as ?api_key=... never reach Firestore history.
 */
export function sanitizeCheckHistoryUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS URLs may be stored in check history.");
  }
  parsed.username = "";
  parsed.password = "";
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString().slice(0, 2048);
}

function normalizeHttpStatus(status: number | null | undefined): number | null {
  if (typeof status !== "number" || !Number.isInteger(status)) return null;
  if (status < 100 || status > 599) return null;
  return status;
}

function normalizeStatus(status: unknown): ApiCheckResult["status"] {
  if (status === "healthy" || status === "warning" || status === "error") return status;
  return "error";
}

export function buildCheckHistoryPayload(result: ApiCheckResult): CheckHistoryMetadata {
  const rawDuration = Number.isFinite(result.http.durationMs) ? result.http.durationMs : 0;
  const checkedAt = typeof result.checkedAt === "string" && result.checkedAt.length >= 10
    ? result.checkedAt.slice(0, 40)
    : new Date().toISOString();

  return {
    url: sanitizeCheckHistoryUrl(result.url),
    status: normalizeStatus(result.status),
    httpStatus: normalizeHttpStatus(result.http.status),
    durationMs: Math.max(0, Math.min(120000, Math.round(rawDuration))),
    checkedAt,
    contentType: typeof result.http.contentType === "string"
      ? result.http.contentType.slice(0, 200)
      : null,
    summary: typeof result.summary === "string" ? result.summary.slice(0, 300) : "",
  };
}

async function getOwner() {
  if (!firebaseConfigured || !firebaseAuth || !firestore) return null;
  if (firebaseAuth.currentUser) return firebaseAuth.currentUser;
  const credential = await signInAnonymously(firebaseAuth);
  return credential.user;
}

export async function saveCheck(result: ApiCheckResult): Promise<void> {
  const owner = await getOwner();
  if (!owner || !firestore) return;
  const payload = buildCheckHistoryPayload(result);
  await addDoc(collection(firestore, "users", owner.uid, "checks"), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}

export async function loadHistory(): Promise<CheckHistoryItem[]> {
  const owner = await getOwner();
  if (!owner || !firestore) return [];
  const records = await getDocs(query(
    collection(firestore, "users", owner.uid, "checks"),
    orderBy("checkedAt", "desc"),
    limit(30),
  ));
  return records.docs.map((snapshot) => {
    const data = snapshot.data();
    return {
      id: snapshot.id,
      url: typeof data.url === "string" ? data.url : "",
      status: normalizeStatus(data.status),
      httpStatus: normalizeHttpStatus(data.httpStatus),
      durationMs: typeof data.durationMs === "number" ? data.durationMs : 0,
      checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : new Date().toISOString(),
      contentType: typeof data.contentType === "string" ? data.contentType : null,
      summary: typeof data.summary === "string" ? data.summary : "",
    };
  });
}

export async function deleteCheck(checkId: string): Promise<void> {
  const trimmedId = checkId.trim();
  if (!trimmedId) return;
  const owner = await getOwner();
  if (!owner || !firestore) return;
  await deleteDoc(doc(firestore, "users", owner.uid, "checks", trimmedId));
}
