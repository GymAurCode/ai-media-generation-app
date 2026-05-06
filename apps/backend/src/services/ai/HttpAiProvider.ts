import axios from "axios";
import { env } from "../../config/env.js";
import { BadRequestError } from "../../utils/errors.js";
import type { AiImageResult, AiProvider, AiVideoResult } from "./AiProvider.js";

type Json = Record<string, unknown>;

function assertEndpoint(url?: string, name?: string) {
  if (!url || url.length === 0) throw new BadRequestError(`Missing ${name} endpoint configuration`);
  return url;
}

export class HttpAiProvider implements AiProvider {
  name = "http";

  async textToImage(input: { prompt: string; userId: string }): Promise<AiImageResult> {
    const endpoint = assertEndpoint(env.IMAGE_MODEL_API, "IMAGE_MODEL_API");
    const resp = await axios.post<Json>(endpoint, { prompt: input.prompt, userId: input.userId, type: "text_to_image" }, { timeout: 120_000 });

    const url = resp.data["url"];
    const base64 = resp.data["base64"];
    const mimeType = (resp.data["mimeType"] as string | undefined) ?? "image/png";
    if (typeof url === "string" && url.length > 0) return { kind: "url", url };
    if (typeof base64 === "string" && base64.length > 0) return { kind: "base64", base64, mimeType };
    throw new BadRequestError("AI provider did not return url/base64");
  }

  async textToVideo(input: { prompt: string; userId: string }): Promise<AiVideoResult> {
    const endpoint = assertEndpoint(env.VIDEO_MODEL_API, "VIDEO_MODEL_API");
    const resp = await axios.post<Json>(endpoint, { prompt: input.prompt, userId: input.userId, type: "text_to_video" }, { timeout: 300_000 });
    const url = resp.data["url"];
    if (typeof url === "string" && url.length > 0) return { kind: "url", url };
    throw new BadRequestError("AI provider did not return url");
  }

  async imageToVideo(input: { prompt: string; imageUrl: string; userId: string }): Promise<AiVideoResult> {
    const endpoint = assertEndpoint(env.VIDEO_MODEL_API, "VIDEO_MODEL_API");
    const resp = await axios.post<Json>(
      endpoint,
      { prompt: input.prompt, imageUrl: input.imageUrl, userId: input.userId, type: "image_to_video" },
      { timeout: 300_000 }
    );
    const url = resp.data["url"];
    if (typeof url === "string" && url.length > 0) return { kind: "url", url };
    throw new BadRequestError("AI provider did not return url");
  }
}

