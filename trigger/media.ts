import { task } from "@trigger.dev/sdk/v3";
import { readFile } from "node:fs/promises";
import { basename, extname, isAbsolute, join } from "node:path";
import type { CropImageTaskPayload, ExtractFrameTaskPayload, MediaTaskOutput } from "@/lib/task-types";

type TransloaditResultFile = {
  ssl_url?: string;
  url?: string;
};

type TransloaditAssembly = {
  ok?: string;
  error?: string;
  message?: string;
  assembly_ssl_url?: string;
  results?: Record<string, TransloaditResultFile[]>;
};

type InputFile = {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizePercent(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function mimeTypeFromFileName(fileName: string) {
  switch (extname(fileName).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".mp4":
      return "video/mp4";
    case ".mov":
      return "video/quicktime";
    case ".webm":
      return "video/webm";
    case ".m4v":
      return "video/x-m4v";
    default:
      return "application/octet-stream";
  }
}

async function readInputFile(url: string): Promise<InputFile> {
  if (url.startsWith("blob:")) {
    throw new Error("Upload did not finish. Please upload the file again.");
  }

  if (url.startsWith("/uploads/")) {
    const fileName = basename(url);
    return {
      buffer: await readFile(join(process.cwd(), "public", url.replace(/^\//, ""))),
      fileName,
      mimeType: mimeTypeFromFileName(fileName)
    };
  }

  if (isAbsolute(url) && !/^https?:\/\//i.test(url)) {
    const fileName = basename(url);
    return {
      buffer: await readFile(url),
      fileName,
      mimeType: mimeTypeFromFileName(fileName)
    };
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download media: ${response.status}`);
  }

  const remoteUrl = new URL(url);
  const fileName = basename(remoteUrl.pathname) || "input";
  return {
    buffer: Buffer.from(await response.arrayBuffer()),
    fileName,
    mimeType: response.headers.get("content-type") ?? mimeTypeFromFileName(fileName)
  };
}

async function waitForAssemblyCompletion(assemblyUrl: string) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const response = await fetch(assemblyUrl);
    if (!response.ok) {
      throw new Error(`Transloadit status check failed: ${response.status}`);
    }

    const status = (await response.json()) as TransloaditAssembly;
    if (status.ok === "ASSEMBLY_COMPLETED") {
      return status;
    }
    if (status.error) {
      throw new Error(status.error || status.message || "Transloadit assembly failed.");
    }

    await sleep(1000);
  }

  throw new Error("Transloadit assembly timed out.");
}

async function runTransloaditAssembly(inputUrl: string, stepName: string, stepConfig: Record<string, unknown>) {
  const key = process.env.TRANSLOADIT_KEY;
  if (!key) throw new Error("TRANSLOADIT_KEY is not configured.");

  const input = await readInputFile(inputUrl);
  const params = {
    auth: {
      key,
      expires: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    },
    steps: {
      [stepName]: {
        ...stepConfig,
        use: ":original",
        result: true
      }
    }
  };

  const form = new FormData();
  form.append("params", JSON.stringify(params));
  form.append("file", new Blob([Uint8Array.from(input.buffer)], { type: input.mimeType }), input.fileName);

  const response = await fetch("https://api2.transloadit.com/assemblies", {
    method: "POST",
    body: form
  });
  if (!response.ok) {
    throw new Error(`Transloadit upload failed: ${response.status}`);
  }

  const initial = (await response.json()) as TransloaditAssembly;
  const completed =
    initial.ok === "ASSEMBLY_COMPLETED"
      ? initial
      : initial.assembly_ssl_url
        ? await waitForAssemblyCompletion(initial.assembly_ssl_url)
        : (() => {
            throw new Error(initial.error || initial.message || "Transloadit assembly did not return a status URL.");
          })();

  const first = completed.results?.[stepName]?.[0];
  const outUrl = first?.ssl_url ?? first?.url;
  if (!outUrl) {
    throw new Error("Transloadit did not return an output URL.");
  }

  return outUrl;
}

export async function runCropImageTask(payload: CropImageTaskPayload): Promise<MediaTaskOutput> {
  const x1 = sanitizePercent(payload.xPercent);
  const y1 = sanitizePercent(payload.yPercent);
  const x2 = sanitizePercent(payload.xPercent + payload.widthPercent);
  const y2 = sanitizePercent(payload.yPercent + payload.heightPercent);

  return {
    resultUrl: await runTransloaditAssembly(payload.imageUrl, "cropped", {
      robot: "/image/resize",
      format: "png",
      crop: {
        x1: `${x1}%`,
        y1: `${y1}%`,
        x2: `${x2}%`,
        y2: `${y2}%`
      }
    })
  };
}

export async function runExtractFrameTask(payload: ExtractFrameTaskPayload): Promise<MediaTaskOutput> {
  return {
    resultUrl: await runTransloaditAssembly(payload.videoUrl, "frame", {
      robot: "/video/thumbs",
      ffmpeg_stack: "v6",
      format: "png",
      offsets: [payload.timestamp || 0]
    })
  };
}

export const cropImageTask = task({
  id: "crop-image-task",
  run: runCropImageTask
});

export const extractFrameTask = task({
  id: "extract-frame-task",
  run: runExtractFrameTask
});
