import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import type { Database } from '@fitness/types';
import { getSupabaseEnv } from './env';

/**
 * Chunked SecureStore adapter (Packet 002 §9.4-F). SecureStore caps values at
 * ~2KB, so the session JSON is split into chunks. The base key stores the chunk
 * count; chunks are stored at `key.<n>`.
 */
const CHUNK_SIZE = 1800;

const storage = {
  async getItem(key: string): Promise<string | null> {
    const meta = await SecureStore.getItemAsync(key);
    if (meta === null) return null;
    const count = Number.parseInt(meta, 10);
    if (Number.isNaN(count)) return meta;
    let value = '';
    for (let i = 0; i < count; i += 1) {
      const part = await SecureStore.getItemAsync(`${key}.${i}`);
      if (part === null) return null;
      value += part;
    }
    return value;
  },
  async setItem(key: string, value: string): Promise<void> {
    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }
    await SecureStore.setItemAsync(key, String(chunks.length));
    await Promise.all(chunks.map((chunk, i) => SecureStore.setItemAsync(`${key}.${i}`, chunk)));
  },
  async removeItem(key: string): Promise<void> {
    const meta = await SecureStore.getItemAsync(key);
    await SecureStore.deleteItemAsync(key);
    const count = meta ? Number.parseInt(meta, 10) : 0;
    if (!Number.isNaN(count)) {
      await Promise.all(
        Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(`${key}.${i}`)),
      );
    }
  },
};

const { url, anonKey } = getSupabaseEnv();

/** Mobile Supabase client. Auth is provider-managed; session persists in SecureStore. */
export const supabase: SupabaseClient<Database> = createClient<Database>(url, anonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
