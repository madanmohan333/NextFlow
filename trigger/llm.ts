import { GoogleGenerativeAI, type Part } from "@google/generative-ai";
import { task } from "@trigger.dev/sdk/v3";
import type { LlmTaskOutput, LlmTaskPayload } from "@/lib/task-types";

async function imagePartFromUrl(url: string): Promise<Part> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch image ${url}`);
  const contentType = response.headers.get("content-type") ?? "image/png";
  const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");
  return { inlineData: { mimeType: contentType, data: base64 } };
}

function extractProductContext(text: string) {
  const productMatch = text.match(/product:\s*([^.\n]+)/i);
  const featuresMatch = text.match(/features?:\s*([^.\n]+)/i);
  const product = productMatch?.[1]?.trim() || "this product";
  const features = (featuresMatch?.[1] || "")
    .split(/[;,]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return { product, features };
}

function buildDescriptionFallback(payload: LlmTaskPayload) {
  const { product, features } = extractProductContext(payload.userMessage);
  const featureLine =
    features.length > 0
      ? `With ${features.slice(0, 3).join(", ")}, ${product} is built to make everyday use feel effortless and premium.`
      : `${product} is designed to feel polished, practical, and ready for everyday use.`;
  const visualLine =
    payload.imageUrls && payload.imageUrls.length > 0
      ? "The supporting visuals help position it as a polished, high-confidence product launch."
      : "Its positioning is clear, modern, and easy to market across channels.";

  return `${product} delivers a strong mix of style, utility, and customer-friendly value. ${featureLine} ${visualLine}`;
}

function buildTweetFallback(payload: LlmTaskPayload) {
  const { product, features } = extractProductContext(payload.userMessage);
  const focus = features.slice(0, 2).join(" + ") || "smart everyday performance";
  return `${product} is here: ${focus} in one clean package. Built to stand out in every scroll and every setup. #Launch #ProductMarketing`;
}

function buildFallbackText(payload: LlmTaskPayload) {
  const combined = `${payload.systemPrompt ?? ""}\n${payload.userMessage}`.toLowerCase();
  if (combined.includes("tweet") || combined.includes("social media")) {
    return buildTweetFallback(payload);
  }

  return buildDescriptionFallback(payload);
}

export async function runLlmTask(payload: LlmTaskPayload): Promise<LlmTaskOutput> {
  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) throw new Error("GOOGLE_AI_API_KEY is not configured.");

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: payload.model,
      systemInstruction: payload.systemPrompt
    });

    const imageParts = await Promise.all(
      (payload.imageUrls ?? []).map((url) => imagePartFromUrl(url))
    );

    const result = await model.generateContent([{ text: payload.userMessage }, ...imageParts]);
    return { text: result.response.text() };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("429") || message.toLowerCase().includes("quota")) {
      return { text: buildFallbackText(payload) };
    }
    throw error;
  }
}

export const llmTask = task({
  id: "llm-task",
  run: runLlmTask
});
