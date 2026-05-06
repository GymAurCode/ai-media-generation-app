/**
 * Image Generation Service — Stability AI (SDXL)
 *
 * Endpoint: POST https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image
 * Response:  { artifacts: [{ base64: string, finishReason: string }] }
 *
 * Returns a raw Buffer so the workflow can upload directly to Cloudinary.
 * Never returns raw AI URLs or base64 to callers.
 */

import axios from "axios";
import { env } from "../../config/env.js";

export type ImageGenerationResult = {
  buffer: Buffer;
  contentType: string;
};

const STABILITY_API_URL =
  "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image";

/**
 * Generate an image from a text prompt using Stability AI SDXL.
 */
export async function generateImageFromText(prompt: string): Promise<ImageGenerationResult> {
  if (!env.STABILITY_API_KEY) {
    throw new Error("STABILITY_API_KEY is not configured");
  }

  const response = await axios.post<{
    artifacts: Array<{ base64: string; finishReason: string; seed: number }>;
  }>(
    STABILITY_API_URL,
    {
      text_prompts: [{ text: prompt, weight: 1 }],
      cfg_scale: 7,
      height: 1024,
      width: 1024,
      steps: 30,
      samples: 1,
    },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.STABILITY_API_KEY}`,
        Accept: "application/json",
      },
      timeout: 120_000,
    }
  );

  const artifact = response.data?.artifacts?.[0];
  if (!artifact?.base64) {
    throw new Error("Stability AI returned no image data");
  }

  const buffer = Buffer.from(artifact.base64, "base64");
  return { buffer, contentType: "image/png" };
}
