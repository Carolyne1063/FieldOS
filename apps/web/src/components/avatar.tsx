export function Avatar({
  name,
  size = 'md',
  dotClass,
}: {
  name: string;
  size?: 'sm' | 'md';
  dotClass?: string;
}) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || '?';
  const box = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm';

  return (
    <div
      aria-hidden="true"
      className={`relative flex flex-none items-center justify-center rounded-full bg-raised font-medium ${box}`}
    >
      {initials}
      {dotClass ? (
        <span
          className={`absolute -bottom-px -right-px h-3 w-3 rounded-full border-2 border-surface ${dotClass}`}
        />
      ) : null}
    </div>
  );
}