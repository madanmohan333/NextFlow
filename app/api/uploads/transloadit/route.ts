import { auth } from "@clerk/nextjs/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";

const uploadSchema = z.object({
  mediaType: z.enum(["image", "video"])
});

function sanitizeExtension(fileName: string, mediaType: "image" | "video") {
  const ext = extname(fileName).toLowerCase();
  if (ext) return ext;
  return mediaType === "image" ? ".png" : ".mp4";
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file");
  const parsed = uploadSchema.safeParse({ mediaType: formData.get("mediaType") });
  if (!parsed.success || !(file instanceof File)) {
    return NextResponse.json({ error: "Invalid upload request" }, { status: 400 });
  }

  const uploadDir = join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const extension = sanitizeExtension(file.name, parsed.data.mediaType);
  const fileName = `${parsed.data.mediaType}-${randomUUID()}${extension}`;
  const absolutePath = join(uploadDir, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absolutePath, buffer);

  return NextResponse.json({ url: `/uploads/${fileName}` });
}
