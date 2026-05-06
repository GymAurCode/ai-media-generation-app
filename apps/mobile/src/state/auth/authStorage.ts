import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "umx_auth_v1";

// expo-secure-store doesn't support web — fall back to localStorage
const storage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === "web") {
      return localStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async removeItem(key: string): Promise<void> {
    if (Platform.OS === "web") {
      localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const authStorage = {
  async get(): Promise<{ accessToken?: string; refreshToken?: string } | null> {
    const raw = await storage.getItem(KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as { accessToken?: string; refreshToken?: string };
    } catch {
      return null;
    }
  },
  async set(input: { accessToken: string; refreshToken: string }) {
    await storage.setItem(KEY, JSON.stringify(input));
  },
  async clear() {
    await storage.removeItem(KEY);
  },
};

