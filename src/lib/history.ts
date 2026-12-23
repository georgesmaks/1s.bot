import { signInAnonymously, type User } from "firebase/auth";
import posthog from "posthog-js";
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp } from "firebase/firestore";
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

// The Firebase uid is the app's only stable user key (the app signs users in anonymously).
// Identify with it once per uid; posthog-js persists the identity across page loads.
function identifyOwner(user: User) {
  if (posthog.__loaded && posthog.get_distinct_id() !== user.uid) {
    posthog.identify(user.uid, { is_anonymous_account: user.isAnonymous });
  }
}

async function getOwner() {
  if (!firebaseConfigured || !firebaseAuth || !firestore) return null;
  if (firebaseAuth.currentUser) {
    identifyOwner(firebaseAuth.currentUser);
    return firebaseAuth.currentUser;
  }
  const credential = await signInAnonymously(firebaseAuth);
  identifyOwner(credential.user);
  return credential.user;
}

export async function saveCheck(result: ApiCheckResult): Promise<void> {
  const owner = await getOwner();
  if (!owner || !firestore) return;
  await addDoc(collection(firestore, "users", owner.uid, "checks"), {
    url: result.url.slice(0, 2048),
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
      url: typeof data.url === "string" ? data.url : "",
      status: data.status === "healthy" || data.status === "warning" ? data.status : "error",
      httpStatus: typeof data.httpStatus === "number" ? data.httpStatus : null,
      durationMs: typeof data.durationMs === "number" ? data.durationMs : 0,
      checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : new Date().toISOString(),
      contentType: typeof data.contentType === "string" ? data.contentType : null,
      summary: typeof data.summary === "string" ? data.summary : "",
    };
  });
}
