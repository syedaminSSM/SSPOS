import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { requireCatalogAdmin } from "@/lib/catalog-api";

const maxImageSize = 5 * 1024 * 1024;
const uploadDirectory = path.join(process.cwd(), "storage", "product-images");

function detectImage(bytes: Uint8Array) {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { extension: "png", contentType: "image/png" } as const;
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { extension: "jpg", contentType: "image/jpeg" } as const;
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return { extension: "webp", contentType: "image/webp" } as const;
  }
  return null;
}

export async function POST(request: Request) {
  const admin = await requireCatalogAdmin();
  if (admin instanceof Response) return admin;

  const maxRequestSize = maxImageSize + 256 * 1024;
  const contentLength = request.headers.get("content-length");
  if (
    contentLength !== null &&
    /^\d+$/.test(contentLength) &&
    Number(contentLength) > maxRequestSize
  ) {
    return Response.json(
      { error: "Upload request is too large." },
      { status: 413 },
    );
  }

  const contentType = request.headers.get("content-type");
  if (!contentType?.toLowerCase().startsWith("multipart/form-data;")) {
    return Response.json({ error: "Upload a valid image file." }, { status: 400 });
  }
  if (!request.body) {
    return Response.json({ error: "Upload a valid image file." }, { status: 400 });
  }

  let exceededLimit = false;
  let bytesSeen = 0;
  const cappedBody = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytesSeen += chunk.byteLength;
        if (bytesSeen > maxRequestSize) {
          exceededLimit = true;
          controller.error(new Error("Upload request is too large."));
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );

  let formData: FormData;
  try {
    formData = await new Response(cappedBody, {
      headers: { "content-type": contentType },
    }).formData();
  } catch {
    return Response.json(
      {
        error: exceededLimit
          ? "Upload request is too large."
          : "Upload a valid image file.",
      },
      { status: exceededLimit ? 413 : 400 },
    );
  }
  const file = formData.get("file");
  const kind = formData.get("kind");
  if (!(file instanceof File)) {
    return Response.json({ error: "Choose an image file to upload." }, { status: 400 });
  }
  if (
    kind !== "category-icon" &&
    kind !== "brand-image" &&
    kind !== "product-image"
  ) {
    return Response.json({ error: "Choose a valid image type." }, { status: 400 });
  }
  if (file.size < 1 || file.size > maxImageSize) {
    return Response.json(
      { error: "Images must be smaller than 5 MB." },
      { status: 400 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const image = detectImage(bytes);
  if (!image) {
    return Response.json(
      { error: "Use a valid PNG, JPEG, or WebP image." },
      { status: 400 },
    );
  }
  if (kind === "category-icon" && image.extension !== "png") {
    return Response.json(
      { error: "Category icons must be PNG images." },
      { status: 400 },
    );
  }

  await mkdir(uploadDirectory, { recursive: true });
  const filename = `${randomUUID()}.${image.extension}`;
  await writeFile(path.join(uploadDirectory, filename), bytes, { flag: "wx" });
  return Response.json(
    {
      imagePath: `/api/catalog/images/${filename}`,
      contentType: image.contentType,
    },
    { status: 201 },
  );
}
