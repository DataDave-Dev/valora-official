import { BrandPanel } from "./brand-panel";
import { MobileBrand } from "./mobile-brand";
import { PageTransition } from "./page-transition";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh w-full grid-cols-1 md:grid-cols-2">
      <BrandPanel />
      <main className="flex flex-1 items-center justify-center bg-background p-4 sm:p-6 md:p-10">
        <div className="w-full max-w-lg space-y-6 animate-in fade-in-0 zoom-in-95 duration-700 ease-out">
          <MobileBrand />
          <div className="space-y-7 rounded-xl border border-border bg-card p-8 text-card-foreground shadow-lg sm:p-10">
            <PageTransition>{children}</PageTransition>
          </div>
        </div>
      </main>
    </div>
  );
}