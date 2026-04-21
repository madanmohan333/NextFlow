import type { NextFlowEdge, NextFlowNode } from "@/lib/types";

export const sampleNodes: NextFlowNode[] = [
  {
    id: "sample-image",
    type: "uploadImage",
    position: { x: -520, y: -190 },
    data: { label: "Product Photo", kind: "uploadImage", values: { url: "" }, status: "idle" }
  },
  {
    id: "sample-crop",
    type: "cropImage",
    position: { x: -205, y: -200 },
    data: {
      label: "Centered Crop",
      kind: "cropImage",
      values: { image_url: "", x_percent: 10, y_percent: 10, width_percent: 80, height_percent: 80 },
      status: "idle"
    }
  },
  {
    id: "sample-system-1",
    type: "text",
    position: { x: -520, y: 80 },
    data: {
      label: "Copywriter System",
      kind: "text",
      values: { text: "You are a professional marketing copywriter. Generate a compelling one-paragraph product description." },
      status: "idle"
    }
  },
  {
    id: "sample-user-1",
    type: "text",
    position: { x: -205, y: 80 },
    data: {
      label: "Product Brief",
      kind: "text",
      values: { text: "Product: Wireless Bluetooth Headphones. Features: Noise cancellation, 30-hour battery, foldable design." },
      status: "idle"
    }
  },
  {
    id: "sample-llm-1",
    type: "llm",
    position: { x: 130, y: -60 },
    data: {
      label: "Product Description",
      kind: "llm",
      values: { model: "gemini-2.0-flash", system_prompt: "", user_message: "" },
      outputs: { output: "" },
      status: "idle"
    }
  },
  {
    id: "sample-video",
    type: "uploadVideo",
    position: { x: -520, y: 390 },
    data: { label: "Product Demo", kind: "uploadVideo", values: { url: "" }, status: "idle" }
  },
  {
    id: "sample-frame",
    type: "extractFrame",
    position: { x: -205, y: 390 },
    data: { label: "Hero Frame", kind: "extractFrame", values: { video_url: "", timestamp: "1" }, status: "idle" }
  },
  {
    id: "sample-system-2",
    type: "text",
    position: { x: 130, y: 330 },
    data: {
      label: "Social System",
      kind: "text",
      values: { text: "You are a social media manager. Create a tweet-length marketing post based on the product image and video frame." },
      status: "idle"
    }
  },
  {
    id: "sample-llm-2",
    type: "llm",
    position: { x: 485, y: 140 },
    data: {
      label: "Launch Tweet",
      kind: "llm",
      values: { model: "gemini-2.0-flash", system_prompt: "", user_message: "" },
      outputs: { output: "" },
      status: "idle"
    }
  }
];

export const sampleEdges: NextFlowEdge[] = [
  { id: "e-image-crop", source: "sample-image", target: "sample-crop", sourceHandle: "output", targetHandle: "image_url", animated: true, data: { portType: "image" } },
  { id: "e-crop-llm1", source: "sample-crop", target: "sample-llm-1", sourceHandle: "output", targetHandle: "images", animated: true, data: { portType: "image" } },
  { id: "e-system-llm1", source: "sample-system-1", target: "sample-llm-1", sourceHandle: "output", targetHandle: "system_prompt", animated: true, data: { portType: "text" } },
  { id: "e-user-llm1", source: "sample-user-1", target: "sample-llm-1", sourceHandle: "output", targetHandle: "user_message", animated: true, data: { portType: "text" } },
  { id: "e-video-frame", source: "sample-video", target: "sample-frame", sourceHandle: "output", targetHandle: "video_url", animated: true, data: { portType: "video" } },
  { id: "e-system-llm2", source: "sample-system-2", target: "sample-llm-2", sourceHandle: "output", targetHandle: "system_prompt", animated: true, data: { portType: "text" } },
  { id: "e-llm1-llm2", source: "sample-llm-1", target: "sample-llm-2", sourceHandle: "output", targetHandle: "user_message", animated: true, data: { portType: "text" } },
  { id: "e-crop-llm2", source: "sample-crop", target: "sample-llm-2", sourceHandle: "output", targetHandle: "images", animated: true, data: { portType: "image" } },
  { id: "e-frame-llm2", source: "sample-frame", target: "sample-llm-2", sourceHandle: "output", targetHandle: "images", animated: true, data: { portType: "image" } }
];
