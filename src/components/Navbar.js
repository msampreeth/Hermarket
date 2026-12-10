"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

/**
 * Top navigation bar shared across all pages.
 * Shows Login/Register when logged out, and Dashboard/Logout when logged in.
 */
export default function Navbar() {
  const router = useRouter();
  const { user, profile, loading, signOut } = useAuth();

  // Track whether the mobile dropdown menu is open
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Track logout button loading state
  const [loggingOut, setLoggingOut] = useState(false);

  // Pick the right dashboard URL for the signed-in user's role
  const role = profile?.role || user?.user_metadata?.role;
  const dashboardHref =
    role === "seller" ? "/dashboard/seller" : "/dashboard/customer";

  async function handleLogout() {
    setLoggingOut(true);
    await signOut();
    setLoggingOut(false);
    setIsMenuOpen(false);
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-plum-200 bg-white/95 backdrop-blur-sm">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6"
      >
        {/* Brand logo and name */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-plum-800"
          onClick={() => setIsMenuOpen(false)}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-plum-800 text-sm font-bold text-coral-100 shadow-sm">
            HM
          </span>
          <span>
            Her<span className="text-coral-500">Market</span>
          </span>
        </Link>

        {/* Desktop navigation links */}
        <div className="hidden items-center gap-6 md:flex">
          <Link
            href="/"
            className="text-sm font-medium text-plum-900 transition-colors hover:text-coral-500"
          >
            Home
          </Link>
          <Link
            href="/products"
            className="text-sm font-medium text-plum-900 transition-colors hover:text-coral-500"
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
                className="rounded-xl bg-plum-800 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-plum-700"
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
                className="rounded-xl border border-plum-200 px-4 py-2 text-sm font-medium text-plum-800 transition-colors hover:bg-plum-50"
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
          className="inline-flex items-center justify-center rounded-xl border border-plum-200 p-2 text-plum-800 transition-colors hover:bg-plum-50 md:hidden"
        >
          {isMenuOpen ? (
            // Close (X) icon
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
            // Hamburger icon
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
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-plum-900 hover:bg-plum-50"
            >
              Home
            </Link>
            <Link
              href="/products"
              onClick={() => setIsMenuOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-plum-900 hover:bg-plum-50"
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
    </header>
  );
}
