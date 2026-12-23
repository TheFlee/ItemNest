interface StatsProps {
  items: { label: string; value: number }[];
}

export default function Stats({ items }: StatsProps) {
  return (
    <dl className="flex flex-wrap gap-x-12 gap-y-4">
      {items.map((item) => (
        <div key={item.label} className="flex flex-col-reverse">
          <dt className="text-sm text-[var(--text-secondary)]">{item.label}</dt>
          <dd className="text-2xl font-semibold tabular-nums text-[var(--text-primary)]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
