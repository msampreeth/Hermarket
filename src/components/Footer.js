/**
 * Site footer shared across all pages.
 */
export default function Footer() {
  return (
    <footer className="border-t border-plum-200 bg-plum-900 text-plum-100">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left">
        <p className="text-sm font-semibold text-white">
          Her<span className="text-coral-400">Market</span>
        </p>
        <p className="text-xs text-plum-200">
          Empowering women entrepreneurs — home bakers, tailors, craft &amp;
          jewellery makers.
        </p>
      </div>
    </footer>
  );
}

