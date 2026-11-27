import { useState } from "react";
import { Leaf } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Photo with a graceful fallback. If the image fails to load (offline, blocked,
 * bad URL) we show a calm placeholder instead of a broken-image icon.
 */
export default function FoodImage({ src, alt, className, priority = false }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn("flex items-center justify-center bg-sand text-forest/35", className)}
      >
        <Leaf className="h-10 w-10" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}
