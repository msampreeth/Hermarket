import Link from "next/link";
import Logo from "@/components/Logo";

/**
 * Polished site footer shared across all pages.
 */
export default function Footer() {
  return (
    <footer className="border-t border-plum-800 bg-plum-900 text-plum-100">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <Link href="/" className="inline-block">
              <Logo variant="dark" />
            </Link>
            <p className="mt-2.5 max-w-md text-sm text-plum-200">
              Empowering women entrepreneurs — home bakers, tailors, craft &amp;
              jewellery makers.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-5 text-sm">
            <Link
              href="/"
              className="text-plum-200 transition-colors hover:text-coral-400"
            >
              Home
            </Link>
            <Link
              href="/products"
              className="text-plum-200 transition-colors hover:text-coral-400"
            >
              Products
            </Link>
            <Link
              href="/login"
              className="text-plum-200 transition-colors hover:text-coral-400"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="text-plum-200 transition-colors hover:text-coral-400"
            >
              Start Selling
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-plum-800 pt-5 text-xs text-plum-200/80">
          Made with care for local women-led businesses on HerMarket.
        </div>
      </div>
    </footer>
  );
}
