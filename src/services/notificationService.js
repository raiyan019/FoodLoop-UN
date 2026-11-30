// Notifications are CREATED by database triggers (browsers cannot insert them). This file only reads
// the signed-in user's own notifications, marks them read, and listens for new ones.
import { supabase } from "@/lib/supabase";

const COLUMNS = "id, title, message, type, related_donation_id, related_request_id, is_read, created_at";

export async function fetchNotifications(limit = 30) {
  if (!supabase) return [];
  const { data, error } = await supabase.from("notifications").select(COLUMNS).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data;
}

export async function markNotificationRead(id) {
  if (!supabase) return;
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
  if (!supabase) return;
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", userId).eq("is_read", false);
  if (error) throw error;
}

/**
 * Live updates via Supabase Realtime. Row Level Security applies: the server only sends this user their
 * own rows. If Realtime isn't enabled the callback simply never fires and the app still refreshes on
 * load and when the tab regains focus. Returns an unsubscribe function.
 */
export function subscribeToNotifications(userId, onChange) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`notifications:${userId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
