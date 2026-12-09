import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const UPLOADS_ROOT = path.resolve(process.cwd(), "storage", "uploads");

function detectImageExtension(fileBuffer: Buffer): string {
  if (
    fileBuffer.length >= 4 &&
    fileBuffer[0] === 0x89 &&
    fileBuffer[1] === 0x50 &&
    fileBuffer[2] === 0x4e &&
    fileBuffer[3] === 0x47
  ) {
    return "png";
  }
  if (
    fileBuffer.length >= 4 &&
    fileBuffer.subarray(0, 4).toString("ascii") === "RIFF"
  ) {
    return "webp";
  }
  if (
    fileBuffer.length >= 3 &&
    fileBuffer.subarray(0, 3).toString("ascii") === "GIF"
  ) {
    return "gif";
  }
  if (fileBuffer.subarray(0, 256).toString("utf8").includes("<svg")) {
    return "svg";
  }
  return "jpg";
}

async function saveBufferLocally(
  fileBuffer: Buffer,
  folder = "aura_apparel",
  extOverride?: string
): Promise<{ url: string; publicId: string }> {
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, "") || "aura_apparel";
  const ext = (extOverride || detectImageExtension(fileBuffer)).replace(
    /[^a-zA-Z0-9]/g,
    ""
  );
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const dir = path.join(UPLOADS_ROOT, safeFolder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), fileBuffer);
  return {
    url: `/api/uploads/${safeFolder}/${filename}`,
    publicId: `local-${safeFolder}-${filename}`,
  };
}

export async function uploadToCloudinary(
  fileBuffer: Buffer,
  folder = "aura_apparel"
): Promise<{ url: string; publicId: string }> {
  // If Cloudinary credentials are not present, save to local disk storage instead of bloating MongoDB with Base64
  if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return saveBufferLocally(fileBuffer, folder);
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload failed"));
        } else {
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      }
    );

    uploadStream.end(fileBuffer);
  });
}

export async function persistDataUriIfNeeded(
  url: string,
  folder = "aura_apparel"
): Promise<string> {
  if (!url || !url.startsWith("data:image/")) return url;
  const marker = ";base64,";
  const markerIdx = url.indexOf(marker);
  if (markerIdx === -1) return url;
  const base64Data = url.slice(markerIdx + marker.length);
  if (!base64Data) return url;
  const buffer = Buffer.from(base64Data, "base64");
  const res = await uploadToCloudinary(buffer, folder);
  return res.url;
}

export async function persistDataUriImagesInProductPayload<T extends Record<string, any>>(
  payload: T
): Promise<T> {
  const cache = new Map<string, string>();
  const resolveUrl = async (u: unknown) => {
    if (typeof u !== "string" || !u.startsWith("data:image/")) return u;
    if (cache.has(u)) return cache.get(u)!;
    const saved = await persistDataUriIfNeeded(u, "aura_apparel");
    cache.set(u, saved);
    return saved;
  };

  const target: any = payload;
  if (typeof target.brandLogo === "string" && target.brandLogo.startsWith("data:image/")) {
    target.brandLogo = await resolveUrl(target.brandLogo);
  }
  if (Array.isArray(target.images)) {
    target.images = await Promise.all(target.images.map(resolveUrl));
  }
  if (Array.isArray(target.media)) {
    target.media = await Promise.all(
      target.media.map(async (m: any) =>
        m && typeof m === "object"
          ? {
              ...m,
              ...(typeof m.url === "string" ? { url: await resolveUrl(m.url) } : {}),
              ...(typeof m.poster === "string"
                ? { poster: await resolveUrl(m.poster) }
                : {}),
            }
          : m
      )
    );
  }
  if (Array.isArray(target.colors)) {
    target.colors = await Promise.all(
      target.colors.map(async (c: any) =>
        c && typeof c === "object" && Array.isArray(c.images)
          ? { ...c, images: await Promise.all(c.images.map(resolveUrl)) }
          : c
      )
    );
  }
  return payload;
}

export default cloudinary;
