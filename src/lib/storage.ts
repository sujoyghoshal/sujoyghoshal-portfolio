import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { integrations, env } from "./env";

/**
 * File storage.
 * - Cloudinary when configured (required on Vercel — its filesystem is read-only).
 * - Local disk fallback for development: public files → /public/uploads, private → /storage/private.
 * File types are verified by magic bytes, never by the client-supplied MIME type.
 */

export type Kind = "image" | "pdf" | "attachment";

const LIMITS: Record<Kind, number> = {
  image: 5 * 1024 * 1024,
  pdf: 8 * 1024 * 1024,
  attachment: 10 * 1024 * 1024,
};

type Sniffed = { ext: string; mime: string; family: "image" | "pdf" | "archive" | "text" };

function sniff(buf: Buffer, name: string): Sniffed | null {
  const hex = buf.subarray(0, 12).toString("hex");
  if (hex.startsWith("ffd8ff")) return { ext: "jpg", mime: "image/jpeg", family: "image" };
  if (hex.startsWith("89504e470d0a1a0a")) return { ext: "png", mime: "image/png", family: "image" };
  if (hex.startsWith("52494646") && buf.subarray(8, 12).toString() === "WEBP") return { ext: "webp", mime: "image/webp", family: "image" };
  if (hex.startsWith("25504446")) return { ext: "pdf", mime: "application/pdf", family: "pdf" };
  if (hex.startsWith("504b0304")) {
    const ext = name.toLowerCase().endsWith(".docx") ? "docx" : "zip";
    return { ext, mime: ext === "docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/zip", family: "archive" };
  }
  if (/\.(txt|md)$/i.test(name) && !buf.subarray(0, 4096).includes(0)) return { ext: "txt", mime: "text/plain", family: "text" };
  return null;
}

const ALLOWED: Record<Kind, Sniffed["family"][]> = {
  image: ["image"],
  pdf: ["pdf"],
  attachment: ["image", "pdf", "archive", "text"],
};

export class UploadError extends Error {}

if (integrations.cloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

async function validate(file: File, kind: Kind) {
  if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) throw new UploadError("No file provided.");
  if (file.size > LIMITS[kind]) throw new UploadError(`File too large (max ${LIMITS[kind] / 1024 / 1024} MB).`);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf, file.name);
  if (!type || !ALLOWED[kind].includes(type.family)) {
    throw new UploadError(
      kind === "image" ? "Upload a JPG, PNG or WebP image." : kind === "pdf" ? "Upload a PDF file." : "Allowed: PDF, images, DOCX, ZIP or TXT.",
    );
  }
  return { buf, type };
}

const safeName = (s: string) => s.replace(/[^\w.-]+/g, "_").slice(0, 80);

/** Public asset (images, resume). Returns a URL usable in <img>/<a>. */
export async function uploadPublic(file: File, kind: "image" | "pdf", folder: string): Promise<string> {
  const { buf, type } = await validate(file, kind);
  const id = `${Date.now()}-${randomBytes(6).toString("hex")}`;
  if (integrations.cloudinary) {
    const res = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          { folder: `sujoyghoshal/${folder}`, public_id: id, resource_type: type.family === "image" ? "image" : "raw", format: type.family === "image" ? undefined : type.ext },
          (err, result) => (err || !result ? reject(err ?? new Error("Upload failed")) : resolve(result)),
        )
        .end(buf);
    });
    return res.secure_url;
  }
  if (env.isProd && process.env.VERCEL) throw new UploadError("Configure Cloudinary to upload files in production.");
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  const filename = `${id}.${type.ext}`;
  await writeFile(path.join(dir, filename), buf);
  return `/uploads/${folder}/${filename}`;
}

/** Private file (inquiry attachments). Returns an opaque storage key. */
export async function uploadPrivate(file: File, folder: string): Promise<{ key: string; name: string; size: number }> {
  const { buf, type } = await validate(file, "attachment");
  const id = `${Date.now()}-${randomBytes(8).toString("hex")}`;
  if (integrations.cloudinary) {
    const resourceType = type.family === "image" ? "image" : "raw";
    const publicId = `sujoyghoshal/private/${folder}/${id}${resourceType === "raw" ? "." + type.ext : ""}`;
    await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ public_id: publicId, resource_type: resourceType, type: "authenticated" }, (err, r) => (err ? reject(err) : resolve(r)))
        .end(buf);
    });
    return { key: `cld:${resourceType}:${type.ext}:${publicId}`, name: safeName(file.name), size: file.size };
  }
  if (env.isProd && process.env.VERCEL) throw new UploadError("Configure Cloudinary to upload files in production.");
  const dir = path.join(process.cwd(), "storage", "private", folder);
  await mkdir(dir, { recursive: true });
  const filename = `${id}.${type.ext}`;
  await writeFile(path.join(dir, filename), buf);
  return { key: `local:${folder}/${filename}`, name: safeName(file.name), size: file.size };
}

/** Resolve a private key to either a short-lived signed URL or the file bytes. Caller must authorize first. */
export async function readPrivate(key: string): Promise<{ url: string } | { bytes: Buffer; ext: string }> {
  if (key.startsWith("cld:")) {
    const [, resourceType, ext, ...rest] = key.split(":");
    const publicId = rest.join(":");
    const url = cloudinary.utils.private_download_url(publicId, resourceType === "image" ? ext : "", {
      resource_type: resourceType,
      type: "authenticated",
      expires_at: Math.floor(Date.now() / 1000) + 300,
      attachment: true,
    });
    return { url };
  }
  if (key.startsWith("local:")) {
    const rel = key.slice(6);
    const base = path.join(process.cwd(), "storage", "private");
    const full = path.resolve(base, rel);
    if (!full.startsWith(base + path.sep)) throw new Error("Invalid key");
    return { bytes: await readFile(full), ext: path.extname(full).slice(1) };
  }
  throw new Error("Unknown storage key");
}
