export type LlmTaskPayload = {
  model: string;
  systemPrompt?: string;
  userMessage: string;
  imageUrls?: string[];
};

export type LlmTaskOutput = {
  text: string;
};

export type CropImageTaskPayload = {
  imageUrl: string;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
};

export type MediaTaskOutput = {
  resultUrl: string;
};

export type ExtractFrameTaskPayload = {
  videoUrl: string;
  timestamp: string | number;
};
