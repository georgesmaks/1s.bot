import { signInAnonymously } from "firebase/auth";
import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { firebaseAuth, firebaseConfigured, firestore } from "@/lib/firebase";
import type { ApiCheckResult } from "@/lib/inspect";

export type CheckHistoryItem = {
  id: string; url: string; status: ApiCheckResult["status"]; httpStatus: number | null;
  durationMs: number; checkedAt: string; contentType: string | null; summary: string;
};

async function getOwner() {
  if (!firebaseConfigured || !firebaseAuth || !firestore) return null;
  if (firebaseAuth.currentUser) return firebaseAuth.currentUser;
  const credential = await signInAnonymously(firebaseAuth);
  return credential.user;
}

export async function saveProviderProfile(input:{name:string;description:string;website:string;docs:string}):Promise<{id:string;name:string}> {
  const owner=await getOwner();
  if(!owner||!firestore) throw new Error("Firebase catalog is not configured. Provider details cannot be saved in the cloud yet.");
  const existing=await getDocs(query(collection(firestore,"providerCatalog"),where("name","==",input.name.trim()),limit(1)));
  if(!existing.empty) return {id:existing.docs[0].id,name:input.name.trim()};
  const ref=await addDoc(collection(firestore,"providerCatalog"),{
    name:input.name.trim().slice(0,80),
    description:input.description.trim().slice(0,300)||"Custom API provider",
    website:input.website.trim(),
    docs:input.docs.trim(),
    verified:false,
    createdAt:serverTimestamp(),
  });
  return {id:ref.id,name:input.name.trim()};
}

export type ProviderProfile = { id: string; name: string; description: string; website: string; docs: string };

export async function loadProviderProfiles(): Promise<ProviderProfile[]> {
  if (!firestore) return [];
  const records = await getDocs(query(
    collection(firestore, "providerCatalog"),
    orderBy("createdAt", "desc"),
    limit(100),
  ));
  return records.docs.flatMap((snapshot) => {
    const data = snapshot.data();
    if (typeof data.name !== "string" || !data.name.trim()) return [];
    return [{
      id: snapshot.id,
      name: data.name.slice(0, 80),
      description: typeof data.description === "string" ? data.description.slice(0, 300) : "Custom API provider",
      website: typeof data.website === "string" ? data.website : "",
      docs: typeof data.docs === "string" ? data.docs : "",
    }];
  });
}

export async function saveCheck(result: ApiCheckResult): Promise<void> {
  const owner = await getOwner();
  if (!owner || !firestore) return;
  await addDoc(collection(firestore, "users", owner.uid, "checks"), {
    url: result.url.slice(0, 2048), status: result.status, httpStatus: result.http.status,
    durationMs: Math.max(0, Math.min(120000, Math.round(result.http.durationMs))),
    checkedAt: result.checkedAt, contentType: result.http.contentType?.slice(0, 200) ?? null,
    summary: result.summary.slice(0, 300), createdAt: serverTimestamp(),
  });
}

export async function loadHistory(): Promise<CheckHistoryItem[]> {
  const owner = await getOwner();
  if (!owner || !firestore) return [];
  const records = await getDocs(query(
    collection(firestore, "users", owner.uid, "checks"),
    orderBy("checkedAt", "desc"), limit(30),
  ));
  return records.docs.map((snapshot) => {
    const data = snapshot.data();
    return {
      id: snapshot.id, url: typeof data.url === "string" ? data.url : "",
      status: data.status === "healthy" || data.status === "warning" ? data.status : "error",
      httpStatus: typeof data.httpStatus === "number" ? data.httpStatus : null,
      durationMs: typeof data.durationMs === "number" ? data.durationMs : 0,
      checkedAt: typeof data.checkedAt === "string" ? data.checkedAt : new Date().toISOString(),
      contentType: typeof data.contentType === "string" ? data.contentType : null,
      summary: typeof data.summary === "string" ? data.summary : "",
    };
  });
}
