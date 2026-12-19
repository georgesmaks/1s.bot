"use client";

import { useEffect } from "react";
import { firebaseApp } from "@/lib/firebase";

let initialized = false;

export function FirebaseClientServices() {
  useEffect(() => {
    if (!firebaseApp || initialized) return;
    initialized = true;
    let cancelled = false;

    void (async () => {
      try {
        const { isSupported: analyticsSupported, getAnalytics, logEvent } = await import("firebase/analytics");
        if (!cancelled && await analyticsSupported()) {
          const analytics = getAnalytics(firebaseApp);
          logEvent(analytics, "syn_app_open", { app_section: "web" });
        }
      } catch { /* Analytics is optional and must never block the tools. */ }

      try {
        const { isSupported: performanceSupported, getPerformance } = await import("firebase/performance");
        if (!cancelled && await performanceSupported()) getPerformance(firebaseApp);
      } catch { /* Performance collection is optional. */ }

      try {
        const { getRemoteConfig, fetchAndActivate, setDefaults } = await import("firebase/remote-config");
        if (cancelled) return;
        const remoteConfig = getRemoteConfig(firebaseApp);
        remoteConfig.settings.minimumFetchIntervalMillis = 12 * 60 * 60 * 1000;
        setDefaults(remoteConfig, {
          syn_tools_dns_enabled: true,
          syn_tools_tls_enabled: true,
          syn_tools_headers_enabled: true,
          syn_tools_uptime_enabled: true,
          syn_tools_api_tester_enabled: true,
          syn_optional_integrations_enabled: false,
        });
        await fetchAndActivate(remoteConfig).catch(() => false);
      } catch { /* Local defaults keep the product usable when Remote Config is unavailable. */ }

      const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY;
      if (siteKey && !cancelled) {
        try {
          const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import("firebase/app-check");
          initializeAppCheck(firebaseApp, {
            provider: new ReCaptchaEnterpriseProvider(siteKey),
            isTokenAutoRefreshEnabled: true,
          });
        } catch { /* Never enable enforcement from client initialization. */ }
      }
    })();

    return () => { cancelled = true; };
  }, []);

  return null;
}
