const TONES = ["bg-terracotta", "bg-gold", "bg-sage", "bg-mud", "bg-navy"];

export function Avatar({ name, i = 0, size = 32 }: { name: string; i?: number; size?: number }) {
  return (
    <span
      title={name}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-white ${TONES[i % TONES.length]}`}
    >
      {name[0]?.toUpperCase()}
    </span>
  );
}

export function AvatarStack({ names, max = 5, size = 30 }: { names: string[]; max?: number; size?: number }) {
  return (
    <span className="flex -space-x-2">
      {names.slice(0, max).map((n, i) => (
        <Avatar key={i} name={n} i={i} size={size} />
      ))}
      {names.length > max && (
        <span style={{ width: size, height: size }} className="grid place-items-center rounded-full bg-cement-light text-[11px] font-semibold text-charcoal ring-2 ring-white">
          +{names.length - max}
        </span>
      )}
    </span>
  );
}
