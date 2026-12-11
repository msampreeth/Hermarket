"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLocation } from "@/context/LocationContext";
import Logo from "@/components/Logo";

/**
 * Inner Navbar content that reads the current route with usePathname().
 * Wrapped in <Suspense> below so dynamic routes work with Cache Components.
 */
function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, profile, loading, signOut } = useAuth();
  const { location, openGate } = useLocation();

  // Track whether the mobile dropdown menu is open
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Track logout button loading state
  const [loggingOut, setLoggingOut] = useState(false);

  // Pick the right dashboard URL for the signed-in user's role
  const role = profile?.role || user?.user_metadata?.role;
  const dashboardHref =
    role === "seller" ? "/dashboard/seller" : "/dashboard/customer";

  const isHomeActive = pathname === "/";
  const isProductsActive =
    pathname === "/products" || pathname?.startsWith("/products/");
  const isDashboardActive = pathname?.startsWith("/dashboard");
  const hideLocationPill =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname?.startsWith("/dashboard");

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
    setLoggingOut(false);
    setIsMenuOpen(false);
    router.push("/");
  }

  return (
    <>
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6"
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
          {/* Brand logo and wordmark */}
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="shrink-0 transition-opacity hover:opacity-90"
          >
            <Logo />
          </Link>

          {/* Blinkit-style location pill with edit pencil (hidden on auth & dashboard routes) */}
          {!hideLocationPill && (
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                openGate("change");
              }}
              aria-label="Change location"
              title="Change location"
              className="inline-flex min-w-0 max-w-[165px] items-center gap-1.5 rounded-full border border-plum-200 bg-plum-50/80 px-2.5 py-1.5 text-xs font-semibold text-plum-900 transition-colors hover:border-coral-300 hover:bg-coral-50 sm:max-w-[240px] sm:px-3"
            >
              <span className="shrink-0" aria-hidden="true">
                📍
              </span>
              <span className="truncate">
                {location?.label || "Select area"}
              </span>
              {/* Pencil (edit) icon */}
              <svg
                className="h-3.5 w-3.5 shrink-0 text-coral-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Desktop navigation links with active state */}
        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/"
            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              isHomeActive
                ? "bg-plum-50 font-semibold text-plum-900"
                : "text-plum-800 hover:bg-plum-50/70 hover:text-coral-600"
            }`}
          >
            Home
          </Link>
          <Link
            href="/products"
            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              isProductsActive
                ? "bg-plum-50 font-semibold text-plum-900"
                : "text-plum-800 hover:bg-plum-50/70 hover:text-coral-600"
            }`}
          >
            Products
          </Link>
        </div>

        {/* Desktop auth actions */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <span className="rounded-xl bg-plum-50 px-4 py-2 text-sm text-plum-600">
              Loading...
            </span>
          ) : user ? (
            <>
              <Link
                href={dashboardHref}
                className={`rounded-xl px-4 py-2 text-sm font-medium shadow-sm transition-colors ${
                  isDashboardActive
                    ? "bg-coral-500 text-white"
                    : "bg-plum-800 text-white hover:bg-plum-700"
                }`}
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-xl border border-plum-200 px-4 py-2 text-sm font-medium text-plum-800 transition-colors hover:bg-plum-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                  pathname === "/login"
                    ? "border-plum-600 bg-plum-50 text-plum-900"
                    : "border-plum-200 text-plum-800 hover:bg-plum-50"
                }`}
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-coral-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-coral-600"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger menu button */}
        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-expanded={isMenuOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-plum-200 p-2 text-plum-800 transition-colors hover:bg-plum-50 md:hidden"
        >
          {isMenuOpen ? (
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile dropdown menu */}
      {isMenuOpen && (
        <div className="border-t border-plum-100 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              onClick={() => setIsMenuOpen(false)}
              className={`rounded-xl px-3 py-2 text-sm font-medium ${
                isHomeActive
                  ? "bg-plum-50 font-semibold text-plum-900"
                  : "text-plum-900 hover:bg-plum-50"
              }`}
            >
              Home
            </Link>
            <Link
              href="/products"
              onClick={() => setIsMenuOpen(false)}
              className={`rounded-xl px-3 py-2 text-sm font-medium ${
                isProductsActive
                  ? "bg-plum-50 font-semibold text-plum-900"
                  : "text-plum-900 hover:bg-plum-50"
              }`}
            >
              Products
            </Link>

            <div className="mt-2 flex flex-col gap-2 border-t border-plum-100 pt-3">
              {loading ? (
                <span className="rounded-xl bg-plum-50 px-4 py-2 text-center text-sm text-plum-600">
                  Loading...
                </span>
              ) : user ? (
                <>
                  <Link
                    href={dashboardHref}
                    onClick={() => setIsMenuOpen(false)}
                    className="rounded-xl bg-plum-800 px-4 py-2 text-center text-sm font-medium text-white hover:bg-plum-700"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-xl border border-plum-200 px-4 py-2 text-center text-sm font-medium text-plum-800 hover:bg-plum-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setIsMenuOpen(false)}
                    className="rounded-xl border border-plum-200 px-4 py-2 text-center text-sm font-medium text-plum-800 hover:bg-plum-50"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setIsMenuOpen(false)}
                    className="rounded-xl bg-coral-500 px-4 py-2 text-center text-sm font-medium text-white hover:bg-coral-600"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Static fallback header rendered briefly while Suspense resolves on dynamic routes.
 */
function NavbarFallback() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
      <Link href="/">
        <Logo />
      </Link>
      <div className="hidden items-center gap-2 md:flex">
        <span className="rounded-xl px-3.5 py-2 text-sm text-plum-800">
          Home
        </span>
        <span className="rounded-xl px-3.5 py-2 text-sm text-plum-800">
          Products
        </span>
      </div>
    </div>
  );
}

/**
 * Sticky top navigation bar shared across all pages.
 */
export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-plum-200/80 bg-white/95 shadow-sm backdrop-blur-sm">
      <Suspense fallback={<NavbarFallback />}>
        <NavbarContent />
      </Suspense>
    </header>
  );
}
