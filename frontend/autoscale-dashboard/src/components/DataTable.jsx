export default function DataTable({ columns, rows, rowKey = 'id', caption, minWidth = 640 }) {
  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-navy-700/70 text-xs text-ink-500">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-3 py-2.5 font-medium ${c.align === 'right' ? 'text-right' : ''} ${c.className ?? ''}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-700/50">
          {rows.map((row) => (
            <tr key={row[rowKey]} className="transition-colors hover:bg-navy-800/60">
              {columns.map((c) => (
                <td key={c.key} className={`px-3 py-3 align-middle text-ink-300 ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${c.cellClassName ?? ''}`}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
