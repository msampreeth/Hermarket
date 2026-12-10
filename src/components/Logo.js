/**
 * Original HerMarket brand mark: a rounded plum shopping bag with a soft coral heart,
 * paired with the "HerMarket" wordmark.
 *
 * Props:
 * - variant: "light" (default, for light backgrounds like Navbar) or "dark" (for plum Footer)
 * - showText: whether to display the "HerMarket" wordmark beside the icon
 */
export default function Logo({ variant = "light", showText = true }) {
  const isDarkBg = variant === "dark";

  return (
    <span className="inline-flex items-center gap-2.5">
      {/* Original SVG shopping bag + coral heart mark */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-9 w-9 shrink-0 drop-shadow-xs"
      >
        {/* Rounded plum badge */}
        <rect
          width="40"
          height="40"
          rx="11"
          fill={isDarkBg ? "#632b50" : "#4c1d3d"}
        />
        {/* Bag handle */}
        <path
          d="M15 15V12.5C15 9.74 17.24 7.5 20 7.5C22.76 7.5 25 9.74 25 12.5V15"
          stroke="#ffd0c7"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Shopping bag body */}
        <rect x="9.5" y="14" width="21" height="18" rx="4.5" fill="#fffaf8" />
        {/* Coral heart accent */}
        <path
          d="M20 28.2C20 28.2 14.2 24.45 14.2 20.6C14.2 18.8 15.65 17.4 17.4 17.4C18.52 17.4 19.48 17.98 20 18.86C20.52 17.98 21.48 17.4 22.6 17.4C24.35 17.4 25.8 18.8 25.8 20.6C25.8 24.45 20 28.2 20 28.2Z"
          fill="#e86852"
        />
      </svg>

      {showText && (
        <span
          className={`text-xl font-bold tracking-tight ${
            isDarkBg ? "text-white" : "text-plum-900"
          }`}
        >
          Her
          <span className={isDarkBg ? "text-coral-400" : "text-coral-500"}>
            Market
          </span>
        </span>
      )}
    </span>
  );
}

