import { cn } from "@/lib/utils";

type UserAvatarProps = {
  image?: string | null;
  initials: string;
  className?: string;
};

/**
 * Avatar del usuario: muestra la imagen si existe, si no las iniciales.
 * Tamano y tipografia los aporta `className` en cada callsite.
 */
export function UserAvatar({ image, initials, className }: UserAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-full",
        "bg-muted font-semibold text-foreground",
        "ring-1 ring-inset ring-border/70",
        className,
      )}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="size-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}
