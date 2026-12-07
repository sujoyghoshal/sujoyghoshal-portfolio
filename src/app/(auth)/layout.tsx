import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/brand/logo";
import { getSettings } from "@/lib/settings";
import { profilePhotoSource } from "@/lib/public-media";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { general, branding } = await getSettings();
  const photo = profilePhotoSource(branding.profilePhoto);
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="portfolio-hero flex flex-col px-6 py-8 md:px-12">
        <Link href="/" aria-label="Home">
          <Logo name={general.brandName} src={branding.logoUrl} />
        </Link>
        <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          {children}
        </main>
        <p className="text-xs text-muted">© {new Date().getFullYear()} {general.brandName}</p>
      </div>
      <div className="portrait-stage relative m-5 hidden overflow-hidden rounded-3xl lg:block">
        {photo && <Image src={photo} alt="" fill sizes="50vw" className="object-cover object-[45%_50%]" />}
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#251542]/95 via-[#251542]/80 to-transparent px-10 pb-10 pt-28 text-white xl:px-14 xl:pb-14">
          <p className="max-w-lg font-display text-4xl font-bold leading-tight tracking-tight xl:text-5xl">{general.tagline}</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed">Track inquiries, review quotations, pay securely and download invoices.</p>
        </div>
      </div>
    </div>
  );
}
