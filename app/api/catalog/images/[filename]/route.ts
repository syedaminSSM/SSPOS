import { readFile } from "node:fs/promises";
import path from "node:path";
import { getApiSession } from "@/lib/api-session";

const uploadDirectory = path.join(process.cwd(), "storage", "product-images");
const filenamePattern = /^[0-9a-f-]{36}\.(png|jpg|webp)$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const session = await getApiSession();
  if (!session) {
    return new Response("Sign in to view catalog images.", { status: 401 });
  }

  const { filename } = await context.params;
  if (!filenamePattern.test(filename)) {
    return new Response("Image was not found.", { status: 404 });
  }
  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(uploadDirectory, filename));
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return new Response("Image was not found.", { status: 404 });
    }
    throw error;
  }
  const contentType = filename.endsWith(".png")
    ? "image/png"
    : filename.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
