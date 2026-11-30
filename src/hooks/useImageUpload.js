import { useCallback, useEffect, useRef, useState } from "react";

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SIZE_MB = 5;

/**
 * Holds one chosen image: { url, name, size, file }. `file` is what gets uploaded; The preview URL is a blob: URL that only exists
 * in this browser tab, and it is revoked whenever the image is replaced, removed or the page closes.
 */
export function useImageUpload() {
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const urlRef = useRef(null);

  const revoke = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };

  useEffect(() => revoke, []);

  const select = useCallback((file) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Please choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`That image is too large. Please choose one under ${MAX_SIZE_MB} MB.`);
      return;
    }
    revoke();
    urlRef.current = URL.createObjectURL(file);
    setError("");
    setImage({ url: urlRef.current, name: file.name, size: file.size, file });
  }, []);

  const remove = useCallback(() => {
    revoke();
    setImage(null);
    setError("");
  }, []);

  return { image, error, select, remove };
}
