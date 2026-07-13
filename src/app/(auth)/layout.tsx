import { BrandPanel } from "./brand-panel";
import { MobileBrand } from "./mobile-brand";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh w-full grid-cols-1 md:grid-cols-2">
      <BrandPanel />
      <main className="flex flex-1 items-center justify-center bg-background p-4 sm:p-6 md:p-10">
        <div className="w-full max-w-md space-y-6">
          <MobileBrand />
          <div className="space-y-6 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg sm:p-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}