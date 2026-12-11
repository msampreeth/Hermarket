"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { getCategoryInfo } from "@/lib/categories";
import { useLanguage } from "@/context/LanguageContext";
import ProductFormModal from "@/components/seller/ProductFormModal";

/**
 * "Your products" section on the seller dashboard.
 * Displays the seller's product cards in a responsive grid, handles add/edit modal,
 * and asks for confirmation before deleting a product.
 */
export default function ProductManager({
  userId,
  store,
  products,
  loadingProducts,
  productsError,
  onRetryLoad,
  onProductsChange,
}) {
  const { t } = useLanguage();
  // Modal state for adding or editing a product
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Inline delete confirmation & loading state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  function openAddModal() {
    setEditingProduct(null);
    setIsModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setIsModalOpen(true);
  }

  function handleProductSaved(savedProduct, wasEdit) {
    if (wasEdit) {
      onProductsChange(
        products.map((item) =>
          item.id === savedProduct.id ? savedProduct : item
        )
      );
    } else {
      onProductsChange([savedProduct, ...products]);
    }
    setIsModalOpen(false);
    setEditingProduct(null);
  }

  async function handleConfirmDelete(productId) {
    if (!supabase || !store) return;

    setDeletingId(productId);
    setDeleteError("");

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", productId)
        .eq("store_id", store.id);

      if (error) {
        setDeleteError(error.message || t("dashboard.errDeleteProduct"));
        setDeletingId(null);
        return;
      }

      onProductsChange(products.filter((item) => item.id !== productId));
      setConfirmDeleteId(null);
    } catch {
      setDeleteError(t("common.somethingWrong"));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-plum-100 bg-white p-6 shadow-sm sm:p-8">
      {/* Section Header */}
      <div className="flex flex-col gap-3 border-b border-plum-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-plum-900">
            {t("dashboard.yourProducts")}
          </h2>
          <p className="mt-1 text-sm text-plum-700">
            {t("dashboard.yourProductsSub")}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          disabled={!store}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-coral-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">+</span>
          <span>{t("dashboard.addProduct")}</span>
        </button>
      </div>

      {/* Delete error alert */}
      {deleteError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          {deleteError}
        </div>
      )}

      {/* 1. No storefront yet */}
      {!store && (
        <div className="mt-6 rounded-xl border border-dashed border-plum-200 bg-plum-50/60 p-8 text-center">
          <p className="text-sm font-medium text-plum-900">
            {t("dashboard.createStoreFirstTitle")}
          </p>
          <p className="mt-1 text-xs text-plum-700">
            {t("dashboard.createStoreFirstSub")}
          </p>
        </div>
      )}

      {/* 2. Loading products */}
      {store && loadingProducts && (
        <div className="mt-6 rounded-xl border border-plum-100 bg-plum-50/40 p-8 text-center">
          <p className="text-sm font-medium text-plum-700">
            {t("dashboard.loadingProducts")}
          </p>
        </div>
      )}

      {/* 3. Error loading products */}
      {store && !loadingProducts && productsError && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{productsError}</p>
          <button
            type="button"
            onClick={onRetryLoad}
            className="mt-3 rounded-xl bg-plum-800 px-4 py-2 text-xs font-semibold text-white hover:bg-plum-700"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      )}

      {/* 4. Empty products state */}
      {store && !loadingProducts && !productsError && products.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-plum-200 bg-plum-50/50 p-8 text-center">
          <p className="text-2xl" aria-hidden="true">
            🛍️
          </p>
          <h3 className="mt-2 text-base font-semibold text-plum-900">
            {t("dashboard.noProductsYet")}
          </h3>
          <p className="mt-1 text-sm text-plum-700">
            {t("dashboard.noProductsSellerSub")}
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 rounded-xl bg-coral-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-600"
          >
            {t("dashboard.addFirstProduct")}
          </button>
        </div>
      )}

      {/* 5. Products grid */}
      {store && !loadingProducts && !productsError && products.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const cat = getCategoryInfo(product.category);
            const isConfirming = confirmDeleteId === product.id;
            const isDeleting = deletingId === product.id;

            return (
              <article
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-plum-100 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {/* Plain <img> tag for product photo */}
                <div className="aspect-[4/3] w-full overflow-hidden bg-plum-50">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm font-medium text-plum-600">
                      {t("dashboard.noPhoto")}
                    </div>
                  )}
                </div>

                {/* Product info */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-plum-50 px-2.5 py-0.5 text-xs font-medium text-plum-800">
                      <span aria-hidden="true">{cat.emoji}</span>
                      <span>{t(`categories.${cat.value}`)}</span>
                    </span>
                    <span className="text-base font-bold text-plum-900">
                      ₹{Number(product.price).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <h3 className="mt-2.5 line-clamp-1 text-base font-semibold text-plum-900">
                    {product.name}
                  </h3>

                  {product.description ? (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-plum-700">
                      {product.description}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs italic text-plum-400">
                      {t("dashboard.noDescriptionAdded")}
                    </p>
                  )}

                  {/* Edit & Delete actions */}
                  <div className="mt-auto pt-4">
                    {isConfirming ? (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-2.5">
                        <p className="text-center text-xs font-medium text-red-800">
                          {t("dashboard.deleteConfirmPrompt")}
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(product.id)}
                            disabled={isDeleting}
                            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {isDeleting
                              ? t("dashboard.deleting")
                              : t("dashboard.yesDelete")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="rounded-lg border border-plum-200 bg-white px-3 py-1.5 text-xs font-medium text-plum-800 hover:bg-plum-50 disabled:opacity-60"
                          >
                            {t("common.cancel")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 border-t border-plum-100 pt-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="rounded-xl border border-plum-200 px-3 py-2 text-xs font-semibold text-plum-800 transition-colors hover:bg-plum-50"
                        >
                          {t("common.edit")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setConfirmDeleteId(product.id);
                          }}
                          className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                        >
                          {t("common.delete")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isModalOpen && store && (
        <ProductFormModal
          userId={userId}
          storeId={store.id}
          defaultCategory={store.category}
          product={editingProduct}
          onClose={() => {
            setIsModalOpen(false);
            setEditingProduct(null);
          }}
          onSaved={handleProductSaved}
        />
      )}
    </div>
  );
}

