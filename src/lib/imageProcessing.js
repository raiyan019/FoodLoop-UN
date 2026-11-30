// Prepares a donor's photo for upload. Re-drawing it on a canvas and re-encoding as JPEG:
//   * removes ALL metadata (EXIF: GPS location, camera model, timestamps), which matters because a
//     phone photo taken at the donor's home can reveal their exact address;
//   * applies the camera's rotation, then shrinks big photos so uploads are fast;
//   * guarantees the file really is an image (it must decode to be re-drawn).
// fitWithin is pure and tested. The canvas part needs a browser.

export const MAX_DIMENSION = 1600;

export function fitWithin(width, height, max = MAX_DIMENSION) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function decode(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image_decode_failed"));
    };
    img.src = url;
  });
}

/** @returns {Promise<File>} a clean JPEG File (named photo.jpg) */
export async function prepareImageForUpload(file, { maxDimension = MAX_DIMENSION, quality = 0.85 } = {}) {
  const img = await decode(file);
  const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight, maxDimension);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // transparent PNGs become white instead of black
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("image_encode_failed");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}
