import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { SmoothScroll } from "@/components/motion/providers";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <SmoothScroll />
      <Navbar brandName={settings.general.brandName} logoUrl={settings.branding.logoUrl} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
