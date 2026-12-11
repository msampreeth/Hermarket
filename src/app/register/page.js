"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Registration page (/register)
 * Creates a new Supabase Auth user with full_name, phone, role, and preferred_language,
 * waits for the database trigger to create the profile row, saves preferred_language,
 * and redirects by role.
 */
export default function RegisterPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const { language, t } = useLanguage();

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
      return t("auth.errInvalidName");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return t("auth.errInvalidEmail");
    }
    if (password.length < 6) {
      return t("auth.errShortPassword");
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7) {
      return t("auth.errInvalidPhone");
    }
    if (role !== "seller" && role !== "customer") {
      return t("auth.errInvalidRole");
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage(t("auth.supabaseMissingBanner"));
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
            preferred_language: language,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message || t("auth.errSignUpGeneric"));
        setSubmitting(false);
        return;
      }

      // If email confirmation is turned on in Supabase, session will be null
      if (!data?.session || !data?.user) {
        setSuccessMessage(t("auth.confirmEmailSent"));
        setSubmitting(false);
        return;
      }

      // Retry loading the profile row created by the database trigger
      const loadedProfile = await refreshProfile(data.user.id, {
        retries: 6,
        delayMs: 500,
      });

      // Ensure preferred_language is saved to profiles table
      try {
        await supabase
          .from("profiles")
          .update({ preferred_language: language })
          .eq("id", data.user.id);
      } catch {
        // Ignore non-blocking error
      }

      const targetRole = loadedProfile?.role || role;
      router.push(
        targetRole === "seller" ? "/dashboard/seller" : "/dashboard/customer"
      );
    } catch {
      setErrorMessage(t("common.somethingWrong"));
      setSubmitting(false);
    }
  }

  // Show loading state while checking existing session
  if (authLoading) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-plum-100 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-plum-700">{t("auth.checkingSession")}</p>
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
            {t("auth.alreadySignedIn")}
          </h1>
          <p className="mt-2 text-sm text-plum-700">
            {t("auth.alreadySignedInSub")}
          </p>
          <Link
            href={dashboardHref}
            className="mt-6 inline-block rounded-xl bg-plum-800 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-plum-700"
          >
            {t("auth.goToDashboard")}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-12">
      <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-plum-900 sm:text-3xl">
          {t("auth.joinTitle")}
        </h1>
        <p className="mt-1.5 text-sm text-plum-700">
          {t("auth.registerSubtitle")}
        </p>

        {/* Friendly notice when Supabase env keys are missing */}
        {!isSupabaseConfigured && (
          <div className="mt-4 rounded-xl border border-coral-200 bg-coral-50 p-4 text-sm text-plum-900">
            {t("auth.supabaseMissingBanner")}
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
              {t("auth.goToLogin")} &rarr;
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
              {t("auth.fullNameLabel")}
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("auth.fullNamePlaceholder")}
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
              {t("auth.emailLabel")}
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.emailPlaceholder")}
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
              {t("auth.passwordLabel")}
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("auth.passwordMinPlaceholder")}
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
              {t("auth.phoneLabel")}
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t("auth.phonePlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Role choice: Customer vs Seller */}
          <div>
            <span className="block text-sm font-medium text-plum-900">
              {t("auth.roleQuestion")}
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
                <p className="text-sm font-semibold text-plum-900">
                  {t("auth.customerLabel")}
                </p>
                <p className="mt-0.5 text-xs text-plum-700">
                  {t("auth.customerSub")}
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
                <p className="text-sm font-semibold text-plum-900">
                  {t("auth.sellerLabel")}
                </p>
                <p className="mt-0.5 text-xs text-plum-700">
                  {t("auth.sellerSub")}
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
            {submitting
              ? t("auth.creatingAccount")
              : t("auth.createAccountButton")}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-plum-700">
          {t("auth.alreadyHaveAccount")}{" "}
          <Link
            href="/login"
            className="font-semibold text-plum-800 hover:text-coral-600 hover:underline"
          >
            {t("auth.loginHere")}
          </Link>
        </p>
      </div>
    </section>
  );
}
