"use client";

import { useLanguage } from "@/context/LanguageContext";

/**
 * Reusable WhatsApp and Call action buttons for contacting a seller directly.
 */
export default function ContactSellerButtons({ phone, whatsappMessage }) {
  const { t } = useLanguage();
  const digitsOnly = (phone || "").replace(/\D/g, "");

  if (!digitsOnly) {
    return (
      <p className="text-sm text-plum-600">{t("store.noPhoneAdded")}</p>
    );
  }

  // Format for wa.me/91<digits-only phone>
  const waNumber =
    digitsOnly.length === 12 && digitsOnly.startsWith("91")
      ? digitsOnly
      : `91${digitsOnly}`;

  const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    whatsappMessage || t("store.defaultWhatsappMsg")
  )}`;
  const telUrl = `tel:+${waNumber}`;

  return (
    <div className="flex flex-col gap-2.5 sm:flex-row">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
      >
        <span aria-hidden="true">💬</span>
        <span>{t("store.whatsapp")}</span>
      </a>

      <a
        href={telUrl}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-plum-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-plum-800 shadow-xs transition-colors hover:bg-plum-50"
      >
        <span aria-hidden="true">📞</span>
        <span>{t("store.callSeller")}</span>
      </a>
    </div>
  );
}
