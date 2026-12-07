import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";

export function profilePhotoSource(source: string): string | null {
  if (!source) return null;
  if (source !== "/images/profile.jpg" || existsSync(join(process.cwd(), "public/images/profile.jpg"))) return source;
  return existsSync(join(process.cwd(), "public/images/profile_bkp.jpg")) ? "/images/profile_bkp.jpg" : null;
}

export function resumeDownloadSource(source: string): string | null {
  if (!source.startsWith("/resume/")) return source || null;
  const path = new URL(source, "http://localhost").pathname;
  return existsSync(join(process.cwd(), "public", path)) ? source : null;
}
