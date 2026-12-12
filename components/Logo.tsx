export default function Logo({
  className = "text-4xl",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={`font-[family-name:var(--font-display)] font-extrabold leading-none tracking-tight ${
        inverted ? "text-white" : "text-[var(--ink)]"
      } ${className}`}
    >
      kerja
      <span className="ml-1 rounded-lg bg-[var(--apricot)] px-2 py-1 text-[var(--ink)]">
        in
      </span>
    </span>
  );
}