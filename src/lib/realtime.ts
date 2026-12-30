"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

let client: SupabaseClient | null = null;

/** True when public Supabase Realtime config is present (anon key only). */
export const realtimeConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function getClient(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return client;
}

/**
 * Subscribes to a Supabase Realtime broadcast channel/event pair. The NestJS
 * backend publishes with `httpSend` on `conversation:<id>` and `user:<id>`.
 * Returns a cleanup function; never throws when Realtime is unavailable.
 */
export function subscribeBroadcast(
  channelName: string,
  event: string,
  onEvent: (payload: unknown) => void,
): () => void {
  if (!realtimeConfigured) return () => {};
  try {
    const supabase = getClient();
    const channel = supabase
      .channel(channelName)
      .on("broadcast", { event }, (message) => onEvent(message.payload))
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  } catch {
    return () => {};
  }
}
