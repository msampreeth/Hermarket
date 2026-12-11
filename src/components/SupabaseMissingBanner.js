"use client";

import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Translated banner shown at the top of the app if Supabase env keys are missing.
 */
export default function SupabaseMissingBanner() {
  const { t } = useLanguage();

  if (isSupabaseConfigured) {
    return null;
  }

  return (
    <div className="border-b border-coral-200 bg-coral-50 px-4 py-2.5 text-center text-sm text-plum-900">
      {t("common.supabaseBannerPrefix")}{" "}
      <code className="rounded bg-coral-100 px-1.5 py-0.5 font-mono text-xs">
        NEXT_PUBLIC_SUPABASE_URL
      </code>{" "}
      {t("common.supabaseBannerAnd")}{" "}
      <code className="rounded bg-coral-100 px-1.5 py-0.5 font-mono text-xs">
        NEXT_PUBLIC_SUPABASE_ANON_KEY
      </code>{" "}
      {t("common.supabaseBannerTo")}{" "}
      <code className="font-mono text-xs">.env.local</code>{" "}
      {t("common.supabaseBannerSuffix")}
    </div>
  );
}

