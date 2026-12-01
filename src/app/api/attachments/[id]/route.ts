import { NextResponse } from "next/server";
import { currentUser } from "@/lib/rbac";
import { db } from "@/lib/db";
import { readPrivate } from "@/lib/storage";
import { audit } from "@/lib/audit";

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain; charset=utf-8",
};

/** Inquiry attachment download — admins, or the client who owns the inquiry. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const inq = await db.inquiry.findUnique({ where: { id }, select: { attachmentKey: true, attachmentName: true, userId: true } });
  if (!inq?.attachmentKey || (user.role !== "ADMIN" && inq.userId !== user.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await audit("inquiry.attachment_download", "inquiry", id, user.id);
  const file = await readPrivate(inq.attachmentKey);
  if ("url" in file) return NextResponse.redirect(file.url);
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": MIME[file.ext] ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${(inq.attachmentName ?? `attachment.${file.ext}`).replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
