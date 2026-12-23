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

function validHttpUrl(value: string): boolean {
  try { const url = new URL(value); return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname); }
  catch { return false; }
}

export async function saveProviderProfile(input:{name:string;description:string;website:string;docs:string}):Promise<{id:string;name:string}> {
  const name = input.name.trim();
  const website = input.website.trim();
  const docs = input.docs.trim();
  if (!name || name.length > 80) throw new Error("Enter a provider name (up to 80 characters).");
  if (!validHttpUrl(website)) throw new Error("Enter a valid provider website starting with https://.");
  if (!validHttpUrl(docs)) throw new Error("Enter a valid API documentation URL starting with https://.");
  const owner=await getOwner();
  if(!owner||!firestore) throw new Error("Firebase catalog is not configured. Provider details cannot be saved in the cloud yet.");
  const existing=await getDocs(query(collection(firestore,"providerCatalog"),where("name","==",name),limit(1)));
  if(!existing.empty) return {id:existing.docs[0].id,name};
  const ref=await addDoc(collection(firestore,"providerCatalog"),{
    name:name.slice(0,80),
    description:input.description.trim().slice(0,300)||"Custom API provider",
    website,
    docs,
    verified:false,
    createdAt:serverTimestamp(),
  });
  return {id:ref.id,name};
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
    if (typeof data.name !== "string" || !data.name.trim() || typeof data.website !== "string" || !validHttpUrl(data.website) || typeof data.docs !== "string" || !validHttpUrl(data.docs)) return [];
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
