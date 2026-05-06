/**
 * StabilityAiProvider
 *
 * Implements the AiProvider interface using Stability AI for all generation:
 *   - Images: SDXL text-to-image (openaiImageService.ts)
 *   - Videos: SDXL seed frame → image-to-video (videoService.ts)
 *
 * Results are returned as raw buffers (kind: "buffer") so the workflow layer
 * can upload them directly to Cloudinary without any intermediate URLs.
 */

import type { AiProvider, AiImageResult, AiVideoResult } from "./AiProvider.js";
import { generateImageFromText } from "./openaiImageService.js";
import { generateVideoFromText, generateVideoFromImage } from "./videoService.js";

export class OpenAIAiProvider implements AiProvider {
  name = "stability";

  async textToImage(input: { prompt: string; userId: string }): Promise<AiImageResult> {
    const { buffer, contentType } = await generateImageFromText(input.prompt);
    return { kind: "buffer", buffer, mimeType: contentType };
  }

  async textToVideo(input: { prompt: string; userId: string }): Promise<AiVideoResult> {
    const { buffer, contentType } = await generateVideoFromText(input.prompt);
    return { kind: "buffer", buffer, mimeType: contentType };
  }

  async imageToVideo(input: {
    prompt: string;
    imageUrl: string;
    userId: string;
  }): Promise<AiVideoResult> {
    const { buffer, contentType } = await generateVideoFromImage(input.prompt, input.imageUrl);
    return { kind: "buffer", buffer, mimeType: contentType };
  }
}
