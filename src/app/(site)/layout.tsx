import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { CustomCursor } from "@/components/motion/cursor";
import { LoadingScreen } from "@/components/motion/loader";
import { SmoothScroll } from "@/components/motion/providers";
import { getSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <LoadingScreen name={settings.general.brandName} />
      <CustomCursor />
      <SmoothScroll />
      <Navbar brandName={settings.general.brandName} logoUrl={settings.branding.logoUrl} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
