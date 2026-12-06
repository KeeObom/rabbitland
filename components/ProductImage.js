"use client";

import { useState } from "react";
import ImageSwatch from "./ImageSwatch";

// Shows the product photo if it loads, otherwise a labelled placeholder
// swatch — so a product without a photo yet never shows a broken image.
//
// fit="cover"   fills the box, trimming edges if the shapes differ (cards, grids)
// fit="contain" always shows the whole photo (product page)
export default function ProductImage({ src, alt, className = "", tone = "sage", fit = "cover" }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed || !/^https?:\/\//.test(src)) {
    return <ImageSwatch label={alt} className={className} tone={tone} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={`${fit === "contain" ? "object-contain" : "object-cover"} ${className}`}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
