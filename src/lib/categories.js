/**
 * Marketplace store & product categories used across HerMarket.
 */
export const CATEGORIES = [
  { value: "bakery", label: "Bakery", emoji: "🧁" },
  { value: "tailoring", label: "Tailoring", emoji: "🧵" },
  { value: "crafts", label: "Crafts", emoji: "🎨" },
  { value: "jewellery", label: "Jewellery", emoji: "💍" },
  { value: "clothing", label: "Clothing", emoji: "👗" },
  { value: "other", label: "Other", emoji: "✨" },
];

/**
 * Finds the category metadata object by its value key.
 * Falls back to the "other" category if not found.
 */
export function getCategoryInfo(value) {
  return (
    CATEGORIES.find((category) => category.value === value) ||
    CATEGORIES[CATEGORIES.length - 1]
  );
}

/**
 * Converts a store name into a URL-friendly slug.
 * Example: "Meena's Cakes" -> "meenas-cakes"
 */
export function slugify(text) {
  if (!text || typeof text !== "string") {
    return "";
  }

  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "") // Remove apostrophes so "Meena's" becomes "meenas"
    .replace(/[^a-z0-9]+/g, "-") // Replace spaces & punctuation with hyphens
    .replace(/^-+|-+$/g, ""); // Remove leading or trailing hyphens
}

