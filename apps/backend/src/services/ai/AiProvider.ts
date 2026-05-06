export type AiImageResult =
  | { kind: "url"; url: string }
  | { kind: "base64"; base64: string; mimeType: string }
  | { kind: "buffer"; buffer: Buffer; mimeType: string };

export type AiVideoResult =
  | { kind: "url"; url: string }
  | { kind: "buffer"; buffer: Buffer; mimeType: string };

export interface AiProvider {
  name: string;
  textToImage(input: { prompt: string; userId: string }): Promise<AiImageResult>;
  textToVideo(input: { prompt: string; userId: string }): Promise<AiVideoResult>;
  imageToVideo(input: { prompt: string; imageUrl: string; userId: string }): Promise<AiVideoResult>;
}

