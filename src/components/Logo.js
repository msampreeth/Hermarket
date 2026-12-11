/**
 * HerMarket brand mark (Concept 2): a rounded plum tile with a coral scalloped
 * storefront awning and heart, paired with the "HerMarket" wordmark.
 *
 * Props:
 * - variant: "light" (default, for light backgrounds like Navbar) or "dark" (for plum Footer)
 * - showText: whether to display the "HerMarket" wordmark beside the icon
 */
export default function Logo({ variant = "light", showText = true }) {
  const isDarkBg = variant === "dark";

  return (
    <span className="inline-flex items-center gap-2.5">
      {/* Concept 2: Storefront Awning + Heart SVG mark */}
      <svg
        width="36"
        height="36"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-9 w-9 shrink-0 drop-shadow-xs"
      >
        <rect
          width="48"
          height="48"
          rx="14"
          fill={isDarkBg ? "#632b50" : "#4c1d3d"}
        />
        {/* Storefront body */}
        <rect x="11" y="20" width="26" height="18" rx="3.5" fill="#fffaf8" />
        {/* Coral scalloped awning */}
        <path
          d="M9 18L12.5 10.5H35.5L39 18C39 20.2 37.2 21.8 35 21.8C32.8 21.8 31 20.2 31 18C31 20.2 29.2 21.8 27 21.8C24.8 21.8 23 20.2 23 18C23 20.2 21.2 21.8 19 21.8C16.8 21.8 15 20.2 15 18C15 20.2 13.2 21.8 11 21.8C9.8 21.8 9 20.2 9 18Z"
          fill="#e86852"
        />
        {/* Heart inside storefront */}
        <path
          d="M24 34.5C24 34.5 18.2 30.8 18.2 27.1C18.2 25.3 19.6 24 21.3 24C22.4 24 23.4 24.6 24 25.5C24.6 24.6 25.6 24 26.7 24C28.4 24 29.8 25.3 29.8 27.1C29.8 30.8 24 34.5 24 34.5Z"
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
