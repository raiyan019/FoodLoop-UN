// Food photo uploads to the "food-images" bucket (created by the Phase 2 migration).
// Photos go to <user id>/<random uuid>.jpg. The storage policies only allow a donor to write inside
// a folder named after their own id, and the server enforces the 5 MB and image-type limits too.
import { supabase } from "@/lib/supabase";
import { prepareImageForUpload } from "@/lib/imageProcessing";

const BUCKET = "food-images";

/** Cleans the photo (strips location metadata, resizes), uploads it, and returns its public URL. */
export async function uploadFoodImage(file, userId) {
  if (!supabase) throw new Error("Supabase is not configured");
  const prepared = await prepareImageForUpload(file);
  const path = `${userId}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, prepared, {
    contentType: "image/jpeg",
    cacheControl: "31536000", // file names are unique, so browsers can cache them for a year
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

/** Best effort: used to avoid leaving an orphan photo behind when saving the donation fails. */
export async function removeFoodImage(path) {
  if (!supabase || !path) return;
  try {
    await supabase.storage.from(BUCKET).remove([path]);
  } catch (error) {
    if (import.meta.env.DEV) console.warn("[storage] could not remove orphan photo", error);
  }
}
