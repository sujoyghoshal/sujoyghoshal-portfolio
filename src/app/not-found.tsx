import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";

export default function NotFound() {
  return (
    <main className="bg-grid flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoMark className="size-12 text-fg" />
      <p className="mt-8 font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 font-display text-5xl font-semibold tracking-tight md:text-7xl">Page not found.</h1>
      <p className="mt-4 text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="mt-8 inline-flex h-11 items-center rounded-full bg-fg px-6 text-sm font-medium text-bg">
        Back to home
      </Link>
    </main>
  );
}
