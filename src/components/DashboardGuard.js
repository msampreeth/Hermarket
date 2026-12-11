"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Protects dashboard pages with translated loading, error, and wrong-role states.
 */
export default function DashboardGuard({ requiredRole, children }) {
  const router = useRouter();
  const { user, profile, loading, profileError, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const [retrying, setRetrying] = useState(false);

  // Redirect unauthenticated users to /login
  useEffect(() => {
    if (isSupabaseConfigured && !loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  // 1. Handle missing Supabase keys
  if (!isSupabaseConfigured) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-coral-200 bg-coral-50 p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-plum-900">
            {t("dashboard.supabaseNotConfigured")}
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            {t("dashboard.supabaseNotConfiguredSub")}
          </p>
        </div>
      </section>
    );
  }

  // 2. Loading state while checking auth & profile
  if (loading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-plum-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-plum-700">
            {t("dashboard.loadingDashboard")}
          </p>
        </div>
      </section>
    );
  }

  // 3. Not logged in: show redirecting message while router.replace runs
  if (!user) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-plum-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-plum-700">
            {t("dashboard.redirectingToLogin")}
          </p>
        </div>
      </section>
    );
  }

  // 4. Signed in, but profile row failed to load
  if (!profile) {
    async function handleRetry() {
      setRetrying(true);
      await refreshProfile(user.id, { retries: 3, delayMs: 400 });
      setRetrying(false);
    }

    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-plum-900">
            {t("dashboard.couldNotLoadProfile")}
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            {profileError || t("dashboard.couldNotLoadProfileSub")}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRetry}
              disabled={retrying}
              className="rounded-xl bg-plum-800 px-4 py-2 text-sm font-medium text-white hover:bg-plum-700 disabled:opacity-60"
            >
              {retrying ? t("common.retrying") : t("common.tryAgain")}
            </button>
            <Link
              href="/"
              className="rounded-xl border border-plum-200 px-4 py-2 text-sm font-medium text-plum-800 hover:bg-plum-50"
            >
              {t("common.backToHome")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // 5. Wrong role: show friendly message with link to their own dashboard
  if (profile.role !== requiredRole) {
    const ownDashboardHref =
      profile.role === "seller" ? "/dashboard/seller" : "/dashboard/customer";
    const ownDashboardLabel =
      profile.role === "seller"
        ? t("dashboard.goToSellerDashboard")
        : t("dashboard.goToCustomerDashboard");

    const requiredRoleLabel =
      requiredRole === "seller"
        ? t("dashboard.roleSeller")
        : t("dashboard.roleCustomer");
    const actualRoleLabel =
      profile.role === "seller"
        ? t("dashboard.roleSeller")
        : t("dashboard.roleCustomer");

    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-coral-200 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-plum-900">
            {t("dashboard.wrongDashboardTitle")}
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            {t("dashboard.wrongDashboardSub", {
              requiredRole: requiredRoleLabel,
              actualRole: actualRoleLabel,
            })}
          </p>
          <Link
            href={ownDashboardHref}
            className="mt-5 inline-block rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600"
          >
            {ownDashboardLabel}
          </Link>
        </div>
      </section>
    );
  }

  // 6. Authorized: render the protected dashboard content
  return children;
}
