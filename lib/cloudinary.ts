import { v2 as cloudinary } from "cloudinary";

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export async function uploadToCloudinary(
  fileBuffer: Buffer,
  folder = "aura_apparel"
): Promise<{ url: string; publicId: string }> {
  // If Cloudinary credentials are not present, create a valid Base64 data URI fallback
  if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    const base64 = fileBuffer.toString("base64");
    let mimeType = "image/jpeg";
    if (fileBuffer.length >= 4 && fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && fileBuffer[2] === 0x4e && fileBuffer[3] === 0x47) {
      mimeType = "image/png";
    } else if (fileBuffer.length >= 4 && fileBuffer[0] === 0x00 && fileBuffer[1] === 0x00 && fileBuffer[2] === 0x01 && fileBuffer[3] === 0x00) {
      mimeType = "image/x-icon";
    } else if (fileBuffer.length >= 4 && fileBuffer.subarray(0, 4).toString("ascii") === "RIFF") {
      mimeType = "image/webp";
    } else if (fileBuffer.length >= 3 && fileBuffer.subarray(0, 3).toString("ascii") === "GIF") {
      mimeType = "image/gif";
    } else if (fileBuffer.subarray(0, 256).toString("utf8").includes("<svg")) {
      mimeType = "image/svg+xml";
    }
    return {
      url: `data:${mimeType};base64,${base64}`,
      publicId: `local-${Date.now()}`,
    };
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

export default cloudinary;

