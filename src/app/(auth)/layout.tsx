import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/brand/logo";
import { getSettings } from "@/lib/settings";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { general, branding } = await getSettings();
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 md:px-12">
        <Link href="/" aria-label="Home">
          <Logo name={general.brandName} />
        </Link>
        <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          {children}
        </main>
        <p className="text-xs text-muted">© {new Date().getFullYear()} {general.brandName}</p>
      </div>
      <div className="noise relative hidden overflow-hidden border-l border-border bg-bg-2 lg:block">
        <Image src={branding.profilePhoto} alt="" fill sizes="50vw" className="object-cover object-[45%_38%] opacity-50 grayscale" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="max-w-md font-display text-4xl font-semibold leading-tight tracking-tight">{general.tagline}</p>
          <p className="mt-4 text-sm text-muted">Track inquiries, review quotations, pay securely and download invoices — all in one place.</p>
        </div>
      </div>
    </div>
  );
}
