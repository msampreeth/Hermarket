/**
 * Reusable card to display a single product in listings and storefronts.
 *
 * Props:
 * - image: URL string for the product photo (optional; falls back to placeholder)
 * - name: Product title
 * - price: Numeric or string price shown in Indian Rupees (₹)
 * - storeName: Name of the maker's store
 */
export default function ProductCard({ image, name, price, storeName }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-plum-100 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* Product image area */}
      <div className="aspect-[4/3] w-full overflow-hidden bg-plum-50">
        {image ? (
          <img
            src={image}
            alt={name || "Product image"}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm font-medium text-plum-600">
            No image
          </div>
        )}
      </div>

      {/* Product details */}
      <div className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-coral-600">
          {storeName || "Local Maker"}
        </p>
        <h3 className="mt-1 line-clamp-2 text-base font-semibold text-plum-900">
          {name || "Untitled Product"}
        </h3>
        <p className="mt-2 text-lg font-bold text-plum-800">
          ₹{price ?? 0}
        </p>
      </div>
    </article>
  );
}

