import { BrandMark } from "@/components/brand-mark";

export function MobileBrand() {
  return (
    <div className="flex items-center justify-center gap-2 md:hidden">
      <BrandMark className="size-5 text-primary" />
      <span className="text-lg font-semibold tracking-tight text-foreground">
        Valora
      </span>
    </div>
  );
}
