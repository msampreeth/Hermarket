"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";

/**
 * Login page (/login)
 * Signs in with email and password, loads the user's profile,
 * and redirects to the seller or customer dashboard based on role.
 */
export default function LoginPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();

  // Form field state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // UI feedback state
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Basic client-side validation
  function validateForm() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address.";
    }
    if (!password) {
      return "Please enter your password.";
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage(
        "Supabase is not configured yet. Please add your keys to .env.local first."
      );
      return;
    }

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message || "Invalid email or password.");
        setSubmitting(false);
        return;
      }

      if (!data?.user) {
        setErrorMessage("Could not sign in. Please try again.");
        setSubmitting(false);
        return;
      }

      // Load the user's profile row to find their role
      const loadedProfile = await refreshProfile(data.user.id, {
        retries: 3,
        delayMs: 300,
      });

      if (!loadedProfile) {
        setErrorMessage(
          "Signed in, but we could not load your profile. Please try again."
        );
        setSubmitting(false);
        return;
      }

      router.push(
        loadedProfile.role === "seller"
          ? "/dashboard/seller"
          : "/dashboard/customer"
      );
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  // Show loading state while checking existing session
  if (authLoading) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-plum-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-plum-700">Checking your session...</p>
        </div>
      </section>
    );
  }

  // If already logged in, offer a direct link to their dashboard
  if (user) {
    const currentRole = profile?.role || user?.user_metadata?.role;
    const dashboardHref =
      currentRole === "seller" ? "/dashboard/seller" : "/dashboard/customer";

    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-plum-100 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-plum-900">
            You are already signed in
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            Head to your dashboard to continue.
          </p>
          <Link
            href={dashboardHref}
            className="mt-6 inline-block rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-plum-700"
          >
            Go to Dashboard
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-12">
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-plum-900 sm:text-3xl">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-plum-700">
          Log in to your HerMarket customer or seller account.
        </p>

        {/* Friendly notice when Supabase env keys are missing */}
        {!isSupabaseConfigured && (
          <div className="mt-4 rounded-xl border border-coral-200 bg-coral-50 p-4 text-sm text-plum-900">
            Supabase keys are missing in <code className="font-mono">.env.local</code>.
            Login will work once your project keys are added.
          </div>
        )}

        {/* Error feedback */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-plum-900"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-plum-900"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full rounded-xl bg-plum-800 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-plum-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-plum-700">
          New to HerMarket?{" "}
          <Link
            href="/register"
            className="font-semibold text-coral-600 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
