import "server-only";
import type { z } from "zod";

export const fieldErrors = (e: z.ZodError) => e.flatten().fieldErrors as Record<string, string[]>;
export const formObject = (fd: FormData) => Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
