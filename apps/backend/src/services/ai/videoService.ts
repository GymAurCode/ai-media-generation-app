/**
 * Video Generation Service — Stability AI (Stable Video Diffusion)
 *
 * Text → Video:
 *   1. Generate a 768×768 seed frame via SDXL text-to-image
 *   2. POST the PNG buffer to /v2beta/image-to-video  (multipart/form-data)
 *   3. Poll /v2beta/image-to-video/result/{id} until status 200
 *
 * Image → Video:
 *   1. Download the source image buffer
 *   2. POST directly to /v2beta/image-to-video
 *   3. Poll until done
 *
 * Key constraints from Stability AI SVD API:
 *   - Image must be exactly 768×768, 1024×576, or 576×1024
 *   - cfg_scale and motion_bucket_id must be numbers (not strings)
 *   - Image should be sent as PNG
 *   - Poll result endpoint: 202 = in-progress, 200 = done
 */

import axios from "axios";
import FormData from "form-data";
import { env } from "../../config/env.js";
import { downloadToBuffer } from "../../utils/http.js";

export type VideoGenerationResult = {
  buffer: Buffer;
  contentType: string;
  provider: "stability";
};

// ---------------------------------------------------------------------------
// Stability SVD polling
// ---------------------------------------------------------------------------

async function pollStabilityVideoJob(generationId: string): Promise<Buffer> {
  const POLL_INTERVAL_MS = 10_000; // 10 s between polls
  const MAX_ATTEMPTS = 60;         // up to 10 min total

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));

    const resp = await axios.get<ArrayBuffer>(
      `https://api.stability.ai/v2beta/image-to-video/result/${generationId}`,
      {
        headers: {
          Authorization: `Bearer ${env.STABILITY_API_KEY}`,
          Accept: "video/*",
        },
        responseType: "arraybuffer",
        validateStatus: (s) => s === 200 || s === 202,
      }
    );

    if (resp.status === 200) {
      return Buffer.from(resp.data);
    }
    // 202 = still processing, keep polling
  }

  throw new Error("Stability AI video generation timed out after 10 minutes");
}

// ---------------------------------------------------------------------------
// Core: submit image buffer → get video buffer
// ---------------------------------------------------------------------------

async function submitImageToVideo(imageBuffer: Buffer): Promise<VideoGenerationResult> {
  if (!env.STABILITY_API_KEY) {
    throw new Error("STABILITY_API_KEY is not configured");
  }

  const form = new FormData();

  // Image must be PNG; append with explicit content-type
  form.append("image", imageBuffer, {
    filename: "frame.png",
    contentType: "image/png",
  });

  // cfg_scale and motion_bucket_id MUST be numbers, not strings
  // Append as plain number strings that the API parses as numbers
  form.append("cfg_scale", "1.8");
  form.append("motion_bucket_id", "127");

  const initResp = await axios.post<{ id: string }>(
    "https://api.stability.ai/v2beta/image-to-video",
    form,
    {
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${env.STABILITY_API_KEY}`,
      },
      timeout: 60_000,
    }
  );

  const generationId = initResp.data?.id;
  if (!generationId) {
    throw new Error(
      `Stability AI image-to-video did not return a generation id. Response: ${JSON.stringify(initResp.data)}`
    );
  }

  const buffer = await pollStabilityVideoJob(generationId);
  return { buffer, contentType: "video/mp4", provider: "stability" };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Text → Video via Stability AI.
 *
 * Generates a 768×768 PNG seed frame with SDXL, then animates it with SVD.
 * 768×768 is the safest square resolution accepted by the image-to-video endpoint.
 */
export async function generateVideoFromText(
  prompt: string
): Promise<VideoGenerationResult> {
  if (!env.STABILITY_API_KEY) {
    throw new Error("STABILITY_API_KEY is not configured");
  }

  // Step 1 — generate seed frame at 768×768 (square, accepted by SVD)
  const seedResp = await axios.post<{
    artifacts: Array<{ base64: string; finishReason: string }>;
  }>(
    "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image",
    {
      text_prompts: [{ text: prompt, weight: 1 }],
      cfg_scale: 7,
      height: 768,
      width: 768,
      samples: 1,
      steps: 30,
    },
    {
      headers: {
        Authorization: `Bearer ${env.STABILITY_API_KEY}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      timeout: 120_000,
    }
  );

  const seedBase64 = seedResp.data.artifacts?.[0]?.base64;
  if (!seedBase64) {
    throw new Error("Stability AI SDXL did not return a seed image for video generation");
  }

  // SDXL returns PNG base64 — decode directly, no format conversion needed
  const seedBuffer = Buffer.from(seedBase64, "base64");

  // Step 2 — animate the seed frame
  return submitImageToVideo(seedBuffer);
}

/**
 * Image + Prompt → Video via Stability AI.
 * Downloads the source image and sends it to the SVD endpoint.
 */
export async function generateVideoFromImage(
  _prompt: string,
  imageUrl: string
): Promise<VideoGenerationResult> {
  if (!env.STABILITY_API_KEY) {
    throw new Error("STABILITY_API_KEY is not configured");
  }

  const { buffer } = await downloadToBuffer(imageUrl);
  return submitImageToVideo(buffer);
}
