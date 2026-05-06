import type { AiProvider } from "./AiProvider.js";
import { OpenAIAiProvider } from "./OpenAIAiProvider.js";

export class AiService {
  private provider: AiProvider;

  constructor(provider: AiProvider = new OpenAIAiProvider()) {
    this.provider = provider;
  }

  get providerName() {
    return this.provider.name;
  }

  textToImage(input: { prompt: string; userId: string }) {
    return this.provider.textToImage(input);
  }

  textToVideo(input: { prompt: string; userId: string }) {
    return this.provider.textToVideo(input);
  }

  imageToVideo(input: { prompt: string; imageUrl: string; userId: string }) {
    return this.provider.imageToVideo(input);
  }
}

