import { signInAnonymously } from "firebase/auth";
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
import { firebaseAuth, firebaseConfigured, firestore } from "@/lib/firebase";
import type { ApiCheckResult } from "@/lib/inspect";

export function sanitizeHistoryUrl(input: string): string {
  try {
    const url = new URL(input);
    url.search = "";
    url.hash = "";
    url.username = "";
    url.password = "";
    return url.href;
  } catch {
    return "";
  }
}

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

async function getOwner() {
  if (!firebaseConfigured || !firebaseAuth || !firestore) return null;
  if (firebaseAuth.currentUser) return firebaseAuth.currentUser;
  const credential = await signInAnonymously(firebaseAuth);
  return credential.user;
}

export async function saveCheck(result: ApiCheckResult): Promise<void> {
  const owner = await getOwner();
  if (!owner || !firestore) return;
  await addDoc(collection(firestore, "users", owner.uid, "checks"), {
    url: sanitizeHistoryUrl(result.url).slice(0, 2048),
    status: result.status,
    httpStatus: result.http.status,
    durationMs: Math.max(0, Math.min(120000, Math.round(result.http.durationMs))),
    checkedAt: result.checkedAt,
    contentType: result.http.contentType?.slice(0, 200) ?? null,
    summary: result.summary.slice(0, 300),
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
      url: sanitizeHistoryUrl(typeof data.url === "string" ? data.url : ""),
      status: data.status === "healthy" || data.status === "warning" ? data.status : "error",
      httpStatus: typeof data.httpStatus === "number" ? data.httpStatus : null,
      durationMs: typeof data.durationMs === "number" ? data.durationMs : 0,
      checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : new Date().toISOString(),
      contentType: typeof data.contentType === "string" ? data.contentType : null,
      summary: typeof data.summary === "string" ? data.summary : "",
    };
  });
}
