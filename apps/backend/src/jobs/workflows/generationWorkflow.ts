import { Generation } from "../../models/Generation.js";
import { AiService } from "../../services/ai/AiService.js";
import { StorageService } from "../../services/storage/StorageService.js";
import { downloadToBuffer } from "../../utils/http.js";

export type GenerationJobData = {
  generationId: string;
  userId: string;
};

/**
 * Resolve an AiImageResult to a { buffer, contentType } pair ready for upload.
 */
async function resolveImageResult(
  result: Awaited<ReturnType<AiService["textToImage"]>>
): Promise<{ buffer: Buffer; contentType: string }> {
  if (result.kind === "buffer") {
    return { buffer: result.buffer, contentType: result.mimeType };
  }
  if (result.kind === "base64") {
    return { buffer: Buffer.from(result.base64, "base64"), contentType: result.mimeType };
  }
  // kind === "url"
  return downloadToBuffer(result.url);
}

/**
 * Resolve an AiVideoResult to a { buffer, contentType } pair ready for upload.
 */
async function resolveVideoResult(
  result: Awaited<ReturnType<AiService["textToVideo"]>>
): Promise<{ buffer: Buffer; contentType: string }> {
  if (result.kind === "buffer") {
    return { buffer: result.buffer, contentType: result.mimeType };
  }
  // kind === "url"
  return downloadToBuffer(result.url);
}

export async function processGenerationJob(data: GenerationJobData) {
  const gen = await Generation.findOne({ _id: data.generationId, userId: data.userId });
  if (!gen) return;

  gen.status = "processing";
  gen.error = "";
  await gen.save();

  const ai = new AiService();
  const storage = new StorageService();

  try {
    let uploaded: { url: string; contentType: string };

    if (gen.type === "text_to_image") {
      const result = await ai.textToImage({ prompt: gen.prompt, userId: data.userId });
      const { buffer, contentType } = await resolveImageResult(result);
      const up = await storage.uploadBuffer({ buffer, contentType, folder: `umx/${data.userId}/images` });
      uploaded = { url: up.url, contentType };
    } else if (gen.type === "text_to_video") {
      const result = await ai.textToVideo({ prompt: gen.prompt, userId: data.userId });
      const { buffer, contentType } = await resolveVideoResult(result);
      const up = await storage.uploadBuffer({ buffer, contentType, folder: `umx/${data.userId}/videos` });
      uploaded = { url: up.url, contentType };
    } else {
      // image_to_video
      const result = await ai.imageToVideo({
        prompt: gen.prompt,
        imageUrl: gen.sourceImageUrl,
        userId: data.userId
      });
      const { buffer, contentType } = await resolveVideoResult(result);
      const up = await storage.uploadBuffer({ buffer, contentType, folder: `umx/${data.userId}/videos` });
      uploaded = { url: up.url, contentType };
    }

    gen.status = "completed";
    gen.resultUrl = uploaded.url;
    gen.resultMimeType = uploaded.contentType;
    gen.provider = ai.providerName;
    await gen.save();
  } catch (err) {
    gen.status = "failed";
    gen.error = err instanceof Error ? err.message : "Unknown error";
    await gen.save();
    throw err;
  }
}
