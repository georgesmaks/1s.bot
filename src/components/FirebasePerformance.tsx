"use client";

import { useEffect } from "react";

/**
 * Firebase Performance Monitoring is browser-only. Load it after the page has
 * mounted so it never runs during Next.js server rendering or build-time work.
 */
export default function FirebasePerformance() {
  useEffect(() => {
    let cancelled = false;

    const initializePerformance = async () => {
      try {
        const [{ firebaseApp }, { getPerformance }] = await Promise.all([
          import("@/lib/firebase"),
          import("firebase/performance"),
        ]);

        if (!firebaseApp || cancelled) return;
        if (cancelled) return;

        getPerformance(firebaseApp);
      } catch (error) {
        // Performance monitoring must never prevent the site from working.
        if (process.env.NODE_ENV !== "production") {
          console.warn("Firebase Performance Monitoring could not initialize.", error);
        }
      }
    };

    if (document.readyState === "complete") {
      void initializePerformance();
    } else {
      window.addEventListener("load", initializePerformance, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", initializePerformance);
    };
  }, []);

  return null;
}
