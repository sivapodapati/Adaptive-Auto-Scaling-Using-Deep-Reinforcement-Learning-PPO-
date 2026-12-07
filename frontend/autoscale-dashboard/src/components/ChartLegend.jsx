export default function ChartLegend({ items = [] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-300">
      {items.map((item) => (
        <li key={item.key ?? item.name} className="flex items-center gap-1.5">
          <span
            className="h-0.5 w-3.5 rounded"
            style={{
              background: item.dashed ? 'transparent' : item.color,
              borderTop: item.dashed ? `2px dashed ${item.color}` : undefined,
              height: item.dashed ? 0 : undefined,
            }}
            aria-hidden
          />
          {item.name}
        </li>
      ))}
    </ul>
  );
}
