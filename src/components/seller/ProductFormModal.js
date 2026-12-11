"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { CATEGORIES } from "@/lib/categories";
import { useLanguage } from "@/context/LanguageContext";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2MB limit

/**
 * Modal dialog for adding or editing a seller's product.
 * Handles image preview, 2MB/image-only validation, Supabase Storage upload,
 * and saving to the `products` table.
 */
export default function ProductFormModal({
  userId,
  storeId,
  defaultCategory,
  product,
  onClose,
  onSaved,
}) {
  const { t } = useLanguage();
  const isEditing = Boolean(product);

  // Form fields
  const [name, setName] = useState(product?.name || "");
  const [price, setPrice] = useState(
    product?.price !== undefined && product?.price !== null
      ? String(product.price)
      : ""
  );
  const [category, setCategory] = useState(
    product?.category || defaultCategory || "bakery"
  );
  const [description, setDescription] = useState(product?.description || "");

  // Image selection & preview state
  const [selectedFile, setSelectedFile] = useState(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [savedImageUrl, setSavedImageUrl] = useState(product?.image_url || "");

  // UI feedback state
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Hidden file input refs for Camera and Gallery buttons
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // Revoke object URL when replaced or modal unmounts to prevent memory leaks
  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  // Handle file selection from either "Take photo" or "Choose from gallery"
  function handleFileChange(event) {
    const file = event.target.files?.[0];
    // Reset input value so picking the same file again still triggers onChange
    event.target.value = "";

    if (!file) return;
    setErrorMessage("");

    // 1. Validate image file type
    if (!file.type || !file.type.startsWith("image/")) {
      setErrorMessage(t("dashboard.errOnlyImages"));
      return;
    }

    // 2. Validate 2MB file size limit
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMessage(t("dashboard.errImageTooLarge"));
      return;
    }

    // Create a local browser preview before uploading
    const nextPreviewUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setLocalPreviewUrl(nextPreviewUrl);
  }

  function handleRemovePhoto() {
    setSelectedFile(null);
    setLocalPreviewUrl("");
    setSavedImageUrl("");
  }

  function validateForm() {
    if (!name.trim()) {
      return t("dashboard.errProductName");
    }
    const numericPrice = Number(price);
    if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      return t("dashboard.errProductPrice");
    }
    if (!category) {
      return t("dashboard.errProductCategory");
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (!supabase || !userId || !storeId) {
      setErrorMessage(t("dashboard.errMissingStoreInfo"));
      return;
    }

    setSaving(true);

    try {
      let finalImageUrl = savedImageUrl || null;

      // Upload new photo to the "product-images" bucket if one was chosen
      if (selectedFile) {
        const cleanFileName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const storagePath = `${userId}/${Date.now()}-${cleanFileName}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(storagePath, selectedFile, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          setErrorMessage(
            uploadError.message || t("dashboard.errUploadPhoto")
          );
          setSaving(false);
          return;
        }

        const { data: publicData } = supabase.storage
          .from("product-images")
          .getPublicUrl(storagePath);

        finalImageUrl = publicData?.publicUrl || null;
      }

      const payload = {
        store_id: storeId,
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        category,
        image_url: finalImageUrl,
      };

      if (isEditing) {
        const { data, error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", product.id)
          .eq("store_id", storeId)
          .select("*")
          .single();

        if (error) {
          setErrorMessage(error.message || t("dashboard.errUpdateProduct"));
          setSaving(false);
          return;
        }

        onSaved(data, true);
      } else {
        const { data, error } = await supabase
          .from("products")
          .insert(payload)
          .select("*")
          .single();

        if (error) {
          setErrorMessage(error.message || t("dashboard.errAddProduct"));
          setSaving(false);
          return;
        }

        onSaved(data, false);
      }
    } catch {
      setErrorMessage(t("common.somethingWrong"));
      setSaving(false);
    }
  }

  const activePreview = localPreviewUrl || savedImageUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-plum-950/50 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-plum-100 bg-white p-6 shadow-xl sm:p-7">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-plum-100 pb-4">
          <h3 id="product-modal-title" className="text-xl font-bold text-plum-900">
            {isEditing
              ? t("dashboard.editProductTitle")
              : t("dashboard.addProductTitle")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t("common.close")}
            className="rounded-lg p-1.5 text-plum-600 transition-colors hover:bg-plum-50 hover:text-plum-900"
          >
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
          </button>
        </div>

        {/* Error banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Product Name */}
          <div>
            <label
              htmlFor="product-name"
              className="block text-sm font-medium text-plum-900"
            >
              {t("dashboard.productNameLabel")}
            </label>
            <input
              id="product-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("dashboard.productNamePlaceholder")}
              required
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Price & Category */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-price"
                className="block text-sm font-medium text-plum-900"
              >
                {t("dashboard.priceLabel")}
              </label>
              <input
                id="product-price"
                type="number"
                min="1"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={t("dashboard.pricePlaceholder")}
                required
                className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
              />
            </div>

            <div>
              <label
                htmlFor="product-category"
                className="block text-sm font-medium text-plum-900"
              >
                {t("dashboard.categoryLabel")}
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-plum-200 bg-white px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.emoji} {t(`categories.${cat.value}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="product-description"
              className="block text-sm font-medium text-plum-900"
            >
              {t("dashboard.descriptionLabel")}
            </label>
            <textarea
              id="product-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("dashboard.descriptionPlaceholder")}
              className="mt-1.5 w-full rounded-xl border border-plum-200 px-3.5 py-2.5 text-sm text-plum-950 outline-none transition-colors focus:border-plum-600 focus:ring-2 focus:ring-plum-100"
            />
          </div>

          {/* Photo upload with preview */}
          <div>
            <span className="block text-sm font-medium text-plum-900">
              {t("dashboard.productPhotoLabel")}{" "}
              <span className="text-xs font-normal text-plum-600">
                {t("dashboard.max2mb")}
              </span>
            </span>

            {/* Preview box */}
            {activePreview ? (
              <div className="mt-2 overflow-hidden rounded-xl border border-plum-200 bg-plum-50">
                <img
                  src={activePreview}
                  alt={name || t("dashboard.currentProductPhoto")}
                  className="h-48 w-full object-cover"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 text-xs">
                  <span className="truncate text-plum-700">
                    {selectedFile
                      ? selectedFile.name
                      : t("dashboard.currentProductPhoto")}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="font-semibold text-red-600 hover:underline"
                  >
                    {t("dashboard.removePhoto")}
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-2 flex h-32 items-center justify-center rounded-xl border border-dashed border-plum-200 bg-plum-50/60 px-4 text-center text-xs text-plum-600">
                {t("dashboard.noPhotoSelected")}
              </div>
            )}

            {/* Hidden inputs for Camera & Gallery */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Two photo action buttons */}
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-plum-200 bg-plum-50 px-4 py-2.5 text-sm font-medium text-plum-800 transition-colors hover:bg-plum-100 disabled:opacity-60"
              >
                <span aria-hidden="true">📷</span>
                <span>{t("dashboard.takePhoto")}</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-4 py-2.5 text-sm font-medium text-plum-800 transition-colors hover:bg-plum-50 disabled:opacity-60"
              >
                <span aria-hidden="true">🖼️</span>
                <span>{t("dashboard.chooseFromGallery")}</span>
              </button>
            </div>
          </div>

          {/* Modal Footer Buttons */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-plum-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-plum-200 px-4 py-2.5 text-sm font-medium text-plum-800 transition-colors hover:bg-plum-50 disabled:opacity-60"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? t("common.saving")
                : isEditing
                  ? t("dashboard.saveChanges")
                  : t("dashboard.addProduct")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

