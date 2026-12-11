/**
 * Temporary Logo Preview Page (/logo-preview)
 * Displays 6 original inline SVG logo concepts in both Large (56px) and Small (24px)
 * sizes on light and dark backgrounds using the HerMarket plum & coral palette.
 */

function Concept1Mark({ sizeClass = "h-14 w-14" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${sizeClass} shrink-0`}
    >
      <rect width="48" height="48" rx="14" fill="#4c1d3d" />
      {/* Lowercase "h" whose wide arch doubles as a basket handle */}
      <path
        d="M14 10V36"
        stroke="#fffaf8"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M14 24.5C14 16.2 20 13.5 25.5 13.5C31 13.5 34.5 17.2 34.5 24.5V27"
        stroke="#ffd0c7"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Bold coral woven basket base */}
      <path
        d="M19.5 26.5H36.5L34.2 36.5C33.9 37.7 32.8 38.5 31.6 38.5H23.4C22.2 38.5 21.1 37.7 20.8 36.5L19.5 26.5Z"
        fill="#e86852"
      />
      {/* Simple basket rim highlight */}
      <path
        d="M23.5 31.5H32.5"
        stroke="#fffaf8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Concept2Mark({ sizeClass = "h-14 w-14" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${sizeClass} shrink-0`}
    >
      <rect width="48" height="48" rx="14" fill="#4c1d3d" />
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
  );
}

function Concept3Mark({ sizeClass = "h-14 w-14" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${sizeClass} shrink-0`}
    >
      <rect width="48" height="48" rx="14" fill="#4c1d3d" />
      {/* Woman's profile silhouette facing right */}
      <path
        d="M17 38V31.5C14.5 29.8 13 26.8 13 23.2C13 16.8 18.2 12 24.5 12C29.2 12 32.8 14.8 33.8 19.2L35.8 23.3C36.2 24.1 35.6 25 34.7 25H33.5V27.8C33.5 29.7 32 31.2 30.1 31.2H27.8V38H17Z"
        fill="#fffaf8"
      />
      {/* Hair sweeping back into a bold coral leaf */}
      <path
        d="M21 12.5C15.5 12.5 10.5 17 10.5 23.2C10.5 27.2 12.8 30.5 16.5 32C15 28.5 15.8 24 19 21.5C21.5 19.5 24.5 18.8 27 19.2C26.2 15.2 24 12.5 21 12.5Z"
        fill="#e86852"
      />
      <path
        d="M15.5 26.5C12.5 25.5 10.2 22.8 10.5 19.5C13.8 19.8 16 22.2 16.2 25.5"
        fill="#f4846f"
      />
    </svg>
  );
}

function Concept4Mark({ sizeClass = "h-14 w-14" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${sizeClass} shrink-0`}
    >
      {/* Circular plum badge */}
      <circle cx="24" cy="24" r="23" fill="#4c1d3d" />
      <circle
        cx="24"
        cy="24"
        r="20"
        stroke="#7c3a65"
        strokeWidth="1.5"
      />
      {/* Flowing coral thread */}
      <path
        d="M34.5 13.5C38.5 17.5 37.5 24.5 31 27.5C24.5 30.5 16 28 12.5 34"
        stroke="#f4846f"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Bold cream needle */}
      <path
        d="M34 11L15 36"
        stroke="#fffaf8"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      {/* Needle eye cutout */}
      <circle cx="31.5" cy="14.3" r="1.4" fill="#4c1d3d" />
      {/* Coral craft spark */}
      <path
        d="M15.5 11.5L17.1 15.4L21 17L17.1 18.6L15.5 22.5L13.9 18.6L10 17L13.9 15.4L15.5 11.5Z"
        fill="#e86852"
      />
    </svg>
  );
}

function Concept5Mark({ sizeClass = "h-14 w-14" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${sizeClass} shrink-0`}
    >
      <rect width="48" height="48" rx="14" fill="#4c1d3d" />
      {/* Flowing ribbon "H" in cream */}
      <path
        d="M10.5 13V35M10.5 24H21.5M21.5 13V35"
        stroke="#fffaf8"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ribbon join sweeping seamlessly into "M" in coral */}
      <path
        d="M21.5 15L29.5 27L37.5 15V35"
        stroke="#e86852"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Soft coral ribbon highlight dot */}
      <circle cx="29.5" cy="14" r="2.2" fill="#ffd0c7" />
    </svg>
  );
}

function Concept6Mark({ sizeClass = "h-14 w-14" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${sizeClass} shrink-0`}
    >
      <rect width="48" height="48" rx="14" fill="#4c1d3d" />
      {/* Bag handle */}
      <path
        d="M18 17V14C18 10.7 20.7 8 24 8C27.3 8 30 10.7 30 14V17"
        stroke="#ffd0c7"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Bold cream shopping bag body */}
      <rect x="11" y="16" width="26" height="23" rx="5.5" fill="#fffaf8" />
      {/* Blooming 5-petal coral flower */}
      <circle cx="24" cy="22.5" r="3.2" fill="#e86852" />
      <circle cx="28.8" cy="26" r="3.2" fill="#e86852" />
      <circle cx="27" cy="31.5" r="3.2" fill="#e86852" />
      <circle cx="21" cy="31.5" r="3.2" fill="#e86852" />
      <circle cx="19.2" cy="26" r="3.2" fill="#e86852" />
      {/* Plum flower center */}
      <circle cx="24" cy="27.5" r="2.7" fill="#4c1d3d" />
    </svg>
  );
}

const CONCEPTS = [
  {
    label: "Concept 1",
    title: 'Lowercase "h" Basket Handle',
    description:
      'A bold lowercase "h" whose wide arch forms a market basket handle cradling a coral basket base.',
    Mark: Concept1Mark,
  },
  {
    label: "Concept 2",
    title: "Storefront Awning + Heart",
    description:
      "A rounded neighbourhood shop awning in coral above a warm storefront holding a heart.",
    Mark: Concept2Mark,
  },
  {
    label: "Concept 3",
    title: "Woman's Profile + Leaf Curl",
    description:
      "A clean side silhouette of a woman entrepreneur whose flowing hair curls into a coral botanical leaf.",
    Mark: Concept3Mark,
  },
  {
    label: "Concept 4",
    title: "Needle, Thread & Craft Spark",
    description:
      "A circular artisan emblem pairing a sewing needle and flowing coral thread with a maker spark.",
    Mark: Concept4Mark,
  },
  {
    label: "Concept 5",
    title: 'Ribbon-Joined "HM" Monogram',
    description:
      'Bold rounded "H" and "M" letterforms linked in a continuous two-tone plum and coral ribbon.',
    Mark: Concept5Mark,
  },
  {
    label: "Concept 6",
    title: "Shopping Bag + Blooming Flower",
    description:
      "A classic tote bag stamped with a 5-petal blooming coral flower symbolizing growth.",
    Mark: Concept6Mark,
  },
];

export default function LogoPreviewPage() {
  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-12">
      <div>
        <span className="inline-block rounded-full bg-coral-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-coral-600">
          Logo Exploration
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-plum-900">
          6 New HerMarket Logo Concepts
        </h1>
        <p className="mt-1.5 text-sm text-plum-700 sm:text-base">
          Each original SVG mark is shown large (56px) and small (24px favicon
          size) on both light and dark backgrounds. Tell me which concept number
          you prefer!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {CONCEPTS.map(({ label, title, description, Mark }) => (
          <article
            key={label}
            className="rounded-3xl border border-plum-100 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-plum-800 px-3 py-1 text-xs font-bold text-white">
                {label}
              </span>
              <h2 className="text-lg font-bold text-plum-900">{title}</h2>
            </div>
            <p className="mt-1.5 text-sm text-plum-700">{description}</p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Light background */}
              <div className="space-y-4 rounded-2xl border border-plum-100 bg-[#fffaf8] p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-plum-600">
                  Light background
                </p>

                {/* Large (56px) */}
                <div className="flex items-center gap-3">
                  <Mark sizeClass="h-14 w-14" />
                  <span className="text-2xl font-bold tracking-tight text-plum-900">
                    Her<span className="text-coral-500">Market</span>
                  </span>
                </div>

                {/* Small (24px) */}
                <div className="flex items-center gap-2 border-t border-plum-100 pt-3">
                  <Mark sizeClass="h-6 w-6" />
                  <span className="text-base font-bold tracking-tight text-plum-900">
                    Her<span className="text-coral-500">Market</span>
                  </span>
                </div>
              </div>

              {/* Dark background */}
              <div className="space-y-4 rounded-2xl bg-[#261420] p-5 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-plum-200">
                  Dark background
                </p>

                {/* Large (56px) */}
                <div className="flex items-center gap-3">
                  <Mark sizeClass="h-14 w-14" />
                  <span className="text-2xl font-bold tracking-tight text-plum-100">
                    Her<span className="text-coral-400">Market</span>
                  </span>
                </div>

                {/* Small (24px) */}
                <div className="flex items-center gap-2 border-t border-white/10 pt-3">
                  <Mark sizeClass="h-6 w-6" />
                  <span className="text-base font-bold tracking-tight text-plum-100">
                    Her<span className="text-coral-400">Market</span>
                  </span>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
