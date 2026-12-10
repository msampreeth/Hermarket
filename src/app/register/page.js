"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";

/**
 * Registration page (/register)
 * Creates a new Supabase Auth user with full_name, phone, and role metadata,
 * waits for the database trigger to create the profile row, then redirects by role.
 */
export default function RegisterPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();

  // Form field state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("customer");

  // UI feedback state
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Validate form inputs before calling Supabase
  function validateForm() {
    if (!fullName.trim()) {
      return "Please enter your full name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address.";
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters long.";
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      return "Please enter a valid phone number.";
    }
    if (role !== "seller" && role !== "customer") {
      return "Please choose whether you are a customer or a seller.";
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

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
      // Sign up user and pass profile fields in user metadata for the DB trigger
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            role,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message || "Could not create your account.");
        setSubmitting(false);
        return;
      }

      // If email confirmation is turned on in Supabase, session will be null
      if (!data?.session || !data?.user) {
        setSuccessMessage(
          "Account created! Please check your email to confirm your address, then log in."
        );
        setSubmitting(false);
        return;
      }

      // Retry loading the profile row created by the database trigger
      const loadedProfile = await refreshProfile(data.user.id, {
        retries: 6,
        delayMs: 500,
      });

      const targetRole = loadedProfile?.role || role;
      router.push(
        targetRole === "seller" ? "/dashboard/seller" : "/dashboard/customer"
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
  if (user && !successMessage) {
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
    <section className="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-12">
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-plum-900 sm:text-3xl">
          Join HerMarket
        </h1>
        <p className="mt-1.5 text-sm text-plum-700">
          Create an account to shop local creations or open your own storefront.
        </p>

        {/* Friendly notice when Supabase env keys are missing */}
        {!isSupabaseConfigured && (
          <div className="mt-4 rounded-xl border border-coral-200 bg-coral-50 p-4 text-sm text-plum-900">
            Supabase keys are missing in <code className="font-mono">.env.local</code>.
            Registration will work once your project keys are added.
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

        {/* Email confirmation feedback */}
        {successMessage && (
          <div className="mt-4 rounded-xl border border-plum-200 bg-plum-50 p-4 text-sm text-plum-900">
            <p>{successMessage}</p>
            <Link
              href="/login"
              className="mt-2 inline-block font-semibold text-coral-600 hover:underline"
            >
              Go to Login &rarr;
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          {/* Full name */}
          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-medium text-plum-900"
            >
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ananya Rao"
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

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
              placeholder="At least 6 characters"
              minLength={6}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-medium text-plum-900"
            >
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210"
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Role choice: Customer vs Seller */}
          <div>
            <span className="block text-sm font-medium text-plum-900">
              I want to join as a
            </span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                  role === "customer"
                    ? "border-coral-500 bg-coral-50"
                    : "border-plum-200 bg-white hover:bg-plum-50"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="customer"
                  checked={role === "customer"}
                  onChange={(e) => setRole(e.target.value)}
                  className="sr-only"
                />
                <p className="text-sm font-semibold text-plum-900">Customer</p>
                <p className="mt-0.5 text-xs text-plum-700">
                  Discover and shop local makers
                </p>
              </label>

              <label
                className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                  role === "seller"
                    ? "border-coral-500 bg-coral-50"
                    : "border-plum-200 bg-white hover:bg-plum-50"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value="seller"
                  checked={role === "seller"}
                  onChange={(e) => setRole(e.target.value)}
                  className="sr-only"
                />
                <p className="text-sm font-semibold text-plum-900">Seller</p>
                <p className="mt-0.5 text-xs text-plum-700">
                  Sell baked goods, crafts &amp; more
                </p>
              </label>
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full rounded-xl bg-coral-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-plum-700">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-plum-800 hover:text-coral-600 hover:underline"
          >
            Login here
          </Link>
        </p>
      </div>
    </section>
  );
}
