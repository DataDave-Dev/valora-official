export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.8 7.2 L12 19.2 L19.2 7.2" />
      <path d="M8.4 4.8 L12 10.8 L15.6 4.8" strokeWidth="1.75" opacity="0.6" />
    </svg>
  );
}
