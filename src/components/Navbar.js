"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * Top navigation bar shared across all pages.
 * Includes the HerMarket brand, main links, auth buttons, and a mobile hamburger menu.
 */
export default function Navbar() {
  // Track whether the mobile dropdown menu is open
  const [isMenuOpen, setIsMenuOpen] = useState(false);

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

        {/* Desktop auth buttons */}
        <div className="hidden items-center gap-3 md:flex">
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
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

