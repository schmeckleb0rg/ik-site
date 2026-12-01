import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase-server";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
  "image/gif",
  "video/mp4",
  "video/webm",
];
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = (formData.get("folder") as string) || "general";
    // Sanitize folder to prevent path traversal
    const folder = rawFolder.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 30) || "general";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `File type ${file.type} not allowed` },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: "File exceeds 10 MB limit" },
        { status: 400 }
      );
    }

    const MIME_EXT: Record<string, string> = {
      "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
      "image/svg+xml": "svg", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm",
    };
    const ext = MIME_EXT[file.type] || file.name.split(".").pop() || "bin";
    const safeName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const supabase = createServiceClient();
    const buffer = Buffer.from(await file.arrayBuffer());

    let { error } = await supabase.storage
      .from("portfolio-uploads")
      .upload(safeName, buffer, {
        contentType: file.type,
        upsert: false,
      });

    // Auto-create bucket if it doesn't exist
    if (error && (error.message.includes("Bucket not found") || error.message.includes("bucket"))) {
      await supabase.storage.createBucket("portfolio-uploads", { public: true });
      const retry = await supabase.storage
        .from("portfolio-uploads")
        .upload(safeName, buffer, {
          contentType: file.type,
          upsert: false,
        });
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("portfolio-uploads").getPublicUrl(safeName);

    return NextResponse.json({ url: publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
