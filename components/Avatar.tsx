const UKURAN = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-16 w-16 text-xl",
} as const;

export default function Avatar({
  name,
  color,
  size = "md",
}: {
  name: string;
  color: string;
  size?: keyof typeof UKURAN;
}) {
  // "Danu Pratama" -> "DP"
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-[var(--ink)] ${UKURAN[size]}`}
      style={{ backgroundColor: color }}
    >
      {initials}
    </span>
  );
}