import { Platform } from "react-native";
import type { User } from "../state/auth/AuthContext";

const DEFAULT_BASE_URL =
  Platform.OS === "android" ? "http://10.0.2.2:8080" : "http://localhost:8080";

const BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL as string | undefined) ?? DEFAULT_BASE_URL;

type ApiError = { error: { code: string; message: string; details?: unknown } };

async function parseJsonOrThrow(resp: Response) {
  const text = await resp.text();
  const json = text.length ? (JSON.parse(text) as unknown) : null;
  if (!resp.ok) {
    const msg =
      typeof (json as any)?.error?.message === "string"
        ? (json as any).error.message
        : `Request failed (${resp.status})`;
    throw new Error(msg);
  }
  return json;
}

async function fetchJson(path: string, init: RequestInit & { accessToken?: string } = {}) {
  const headers: Record<string, string> = { ...(init.headers as any) };
  if (!headers["Content-Type"] && !(init.body instanceof FormData)) headers["Content-Type"] = "application/json";
  if (init.accessToken) headers.Authorization = `Bearer ${init.accessToken}`;

  const resp = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  return parseJsonOrThrow(resp);
}

export const api = {
  baseUrl: BASE_URL,

  async register(input: { email: string; password: string; name?: string }) {
    return (await fetchJson("/api/auth/register", { method: "POST", body: JSON.stringify(input) })) as {
      user: User;
      accessToken: string;
      refreshToken: string;
    };
  },

  async login(input: { email: string; password: string }) {
    return (await fetchJson("/api/auth/login", { method: "POST", body: JSON.stringify(input) })) as {
      user: User;
      accessToken: string;
      refreshToken: string;
    };
  },

  async refresh(refreshToken: string) {
    return (await fetchJson("/api/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) })) as {
      accessToken: string;
      refreshToken: string;
    };
  },

  async getMe(accessToken: string) {
    return (await fetchJson("/api/me", { method: "GET", accessToken })) as { user: User };
  },

  async updateMe(accessToken: string, input: { name?: string; avatarUrl?: string }) {
    return (await fetchJson("/api/me", { method: "PUT", accessToken, body: JSON.stringify(input) })) as { user: User };
  },

  async createTextToImage(accessToken: string, prompt: string) {
    return (await fetchJson("/api/generate/image", { method: "POST", accessToken, body: JSON.stringify({ prompt }) })) as {
      generationId: string;
      jobId: string;
      status: string;
    };
  },

  async createTextToVideo(accessToken: string, prompt: string) {
    return (await fetchJson("/api/generate/video", { method: "POST", accessToken, body: JSON.stringify({ prompt }) })) as {
      generationId: string;
      jobId: string;
      status: string;
    };
  },

  async createImageToVideo(accessToken: string, input: { prompt: string; file: { uri: string; name: string; type: string } }) {
    const fd = new FormData();
    fd.append("prompt", input.prompt);
    fd.append("image", { uri: input.file.uri, name: input.file.name, type: input.file.type } as any);

    return (await fetchJson("/api/generate/video-from-image", { method: "POST", accessToken, body: fd })) as {
      generationId: string;
      jobId: string;
      status: string;
    };
  },

  async listGenerations(accessToken: string, limit = 50) {
    return (await fetchJson(`/api/generations?limit=${limit}`, { method: "GET", accessToken })) as {
      generations: Array<{
        id: string;
        type: string;
        prompt: string;
        sourceImageUrl: string;
        status: string;
        error: string;
        resultUrl: string;
        resultMimeType: string;
        createdAt: string;
      }>;
    };
  },

  async getGeneration(accessToken: string, id: string) {
    return (await fetchJson(`/api/generations/${id}`, { method: "GET", accessToken })) as {
      generation: {
        id: string;
        type: string;
        prompt: string;
        sourceImageUrl: string;
        status: string;
        error: string;
        resultUrl: string;
        resultMimeType: string;
        createdAt: string;
      };
    };
  },

  async createCheckoutSession(accessToken: string, input: { successUrl: string; cancelUrl: string }) {
    return (await fetchJson("/api/billing/checkout-session", { method: "POST", accessToken, body: JSON.stringify(input) })) as {
      url: string;
    };
  }
};

