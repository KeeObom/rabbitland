"use client";

import { useEffect } from "react";

// Counts taps on every WhatsApp link on the public site (anything pointing
// to wa.me), without changing the links themselves. Each tap is sent to
// /api/track/whatsapp in the background, so opening WhatsApp is never slowed down.
// Taps inside /admin (e.g. "WhatsApp customer") are not counted.

function sourceOf(anchor, message) {
  if (anchor.dataset.waSource) return anchor.dataset.waSource;
  if (anchor.getAttribute("aria-label") === "Chat with us on WhatsApp") return "bubble";
  const m = message.toLowerCase();
  if (m.includes("i'd like to order:")) return "checkout";
  if (m.includes("i'd like to order")) return "order";
  if (m.includes("available") || m.includes("availability")) return "availability";
  if (m.includes("training") || m.includes("class")) return "training";
  if (m.includes("payment")) return "payment-help";
  return "other";
}

export default function WhatsAppTracker() {
  useEffect(() => {
    function onClick(e) {
      const a = e.target.closest?.('a[href*="wa.me/"]');
      if (!a || window.location.pathname.startsWith("/admin")) return;

      let message = "";
      try {
        message = new URL(a.href).searchParams.get("text") || "";
      } catch {}

      const body = JSON.stringify({
        page: window.location.pathname,
        source: sourceOf(a, message),
        message: message.slice(0, 500),
      });

      try {
        const blob = new Blob([body], { type: "application/json" });
        if (!navigator.sendBeacon?.("/api/track/whatsapp", blob)) {
          fetch("/api/track/whatsapp", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
        }
      } catch {}
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
