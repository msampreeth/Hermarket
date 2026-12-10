"use client";

import DashboardGuard from "@/components/DashboardGuard";
import { useAuth } from "@/context/AuthContext";

/**
 * Customer Dashboard (/dashboard/customer)
 * Protected for signed-in users with role === "customer".
 */
function CustomerDashboardContent() {
  const { profile, user } = useAuth();

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <span className="inline-block rounded-full bg-plum-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-plum-800">
          Customer Account
        </span>
        <h1 className="mt-3 text-2xl font-bold text-plum-900 sm:text-3xl">
          Welcome, {profile?.full_name || "Shopper"}
        </h1>
        <p className="mt-2 text-sm text-plum-700">
          Signed in as {user?.email}. Your saved favourites and marketplace
          activity will appear here in the next phases.
        </p>
      </div>
    </section>
  );
}

export default function CustomerDashboardPage() {
  return (
    <DashboardGuard requiredRole="customer">
      <CustomerDashboardContent />
    </DashboardGuard>
  );
}
