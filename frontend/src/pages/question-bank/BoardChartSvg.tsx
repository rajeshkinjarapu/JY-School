import React from 'react';
import { DEFAULT_CHART_COLORS, type SlotChartConfig } from './boardSlotTypes';

interface BoardChartSvgProps {
  chart?: SlotChartConfig | null;
  printFriendly?: boolean;
}

const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
};

const describeArcSlice = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
};

export const BoardChartSvg: React.FC<BoardChartSvgProps> = ({ chart, printFriendly = false }) => {
  if (!chart || chart.kind === 'NONE') return null;

  if (chart.kind === 'IMAGE' && chart.imageUrl) {
    return (
      <div className="my-2 flex flex-col items-center">
        {chart.title && <div className="text-xs font-bold text-slate-800 mb-1.5 underline">{chart.title}</div>}
        <img
          src={chart.imageUrl}
          alt={chart.title || 'Diagram'}
          className="max-h-56 w-auto object-contain border border-slate-300 rounded p-1 bg-white"
        />
      </div>
    );
  }

  if (chart.kind === 'TABLE') {
    const headers = chart.tableHeaders || [];
    const rows = chart.tableRows || [];
    if (headers.length === 0 && rows.length === 0) return null;

    return (
      <div className="my-2">
        {chart.title && (
          <div className="text-xs font-bold text-slate-900 mb-1.5 text-center">{chart.title}</div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full max-w-xl mx-auto border-collapse border border-slate-800 text-xs bg-white">
            {headers.length > 0 && (
              <thead>
                <tr className={printFriendly ? 'bg-slate-100' : 'bg-indigo-50'}>
                  {headers.map((h, i) => (
                    <th key={i} className="border border-slate-800 px-3 py-1.5 text-left font-bold text-slate-900">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((cell, ci) => (
                    <td key={ci} className="border border-slate-800 px-3 py-1.5 text-slate-800">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (chart.kind === 'PIE') {
    const items = (chart.items || []).filter((it) => Number(it.value) > 0);
    if (items.length === 0) return null;
    const total = items.reduce((s, x) => s + Number(x.value), 0);
    let currentAngle = 0;

    return (
      <div className="my-2 flex flex-col items-center">
        {chart.title && <div className="text-xs font-bold text-slate-900 mb-2 text-center">{chart.title}</div>}
        <div className="flex flex-wrap items-center justify-center gap-6 bg-white border border-slate-300 rounded-lg px-5 py-3">
          <svg width="170" height="170" viewBox="0 0 180 180" className="shrink-0">
            {items.length === 1 ? (
              <circle
                cx="90"
                cy="90"
                r="76"
                fill={items[0].color || DEFAULT_CHART_COLORS[0]}
                stroke="#ffffff"
                strokeWidth="2"
              />
            ) : (
              items.map((item, idx) => {
                const sliceDeg = (Number(item.value) / total) * 360;
                const path = describeArcSlice(90, 90, 76, currentAngle, currentAngle + sliceDeg);
                const midAngle = currentAngle + sliceDeg / 2;
                const labelPos = polarToCartesian(90, 90, 48, midAngle);
                const pct = Math.round((Number(item.value) / total) * 100);
                currentAngle += sliceDeg;
                return (
                  <g key={idx}>
                    <path
                      d={path}
                      fill={item.color || DEFAULT_CHART_COLORS[idx % DEFAULT_CHART_COLORS.length]}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    {pct >= 7 && (
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="#ffffff"
                        fontSize="10"
                        fontWeight="bold"
                      >
                        {pct}%
                      </text>
                    )}
                  </g>
                );
              })
            )}
          </svg>
          <div className="space-y-1.5 text-xs">
            {items.map((item, idx) => {
              const pct = ((Number(item.value) / total) * 100).toFixed(1).replace(/\.0$/, '');
              return (
                <div key={idx} className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-xs shrink-0 border border-slate-400"
                    style={{ backgroundColor: item.color || DEFAULT_CHART_COLORS[idx % DEFAULT_CHART_COLORS.length] }}
                  />
                  <span className="font-semibold text-slate-800">{item.label}:</span>
                  <span className="font-bold text-slate-900">
                    {item.value} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (chart.kind === 'BAR') {
    const items = chart.items || [];
    if (items.length === 0) return null;
    const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));
    const chartW = Math.max(320, items.length * 64 + 60);
    const barW = 32;

    return (
      <div className="my-2 flex flex-col items-center">
        {chart.title && <div className="text-xs font-bold text-slate-900 mb-1.5 text-center">{chart.title}</div>}
        <div className="bg-white border border-slate-300 rounded-lg p-3 overflow-x-auto max-w-full">
          <svg width={chartW} height="175" viewBox={`0 0 ${chartW} 175`}>
            <line x1="36" y1="15" x2="36" y2="135" stroke="#334155" strokeWidth="1.2" />
            <line x1="36" y1="135" x2={chartW - 12} y2="135" stroke="#334155" strokeWidth="1.2" />
            {items.map((item, idx) => {
              const val = Number(item.value) || 0;
              const h = Math.max(2, Math.round((val / maxVal) * 105));
              const x = 52 + idx * 62;
              const y = 135 - h;
              const color = item.color || DEFAULT_CHART_COLORS[idx % DEFAULT_CHART_COLORS.length];
              return (
                <g key={idx}>
                  <rect x={x} y={y} width={barW} height={h} fill={color} rx="2" />
                  <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0f172a">
                    {val}
                  </text>
                  <text x={x + barW / 2} y="152" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#334155">
                    {item.label.length > 10 ? `${item.label.slice(0, 9)}..` : item.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  }

  if (chart.kind === 'TREE') {
    const branches = chart.treeBranches || [];
    if (!chart.treeRoot && branches.length === 0) return null;

    return (
      <div className="my-2 flex flex-col items-center">
        {chart.title && <div className="text-xs font-bold text-slate-900 mb-2 text-center">{chart.title}</div>}
        <div className="bg-white border border-slate-300 rounded-lg px-4 py-3 flex flex-col items-center w-full max-w-xl">
          <div className="px-4 py-1.5 border-2 border-slate-800 rounded font-extrabold text-xs text-slate-900 bg-slate-50">
            {chart.treeRoot || 'Root Topic'}
          </div>
          {branches.length > 0 && (
            <>
              <div className="w-0.5 h-4 bg-slate-700" />
              <div className="w-full border-t-2 border-slate-700" />
              <div
                className="w-full grid gap-3"
                style={{ gridTemplateColumns: `repeat(${Math.min(4, Math.max(1, branches.length))}, minmax(0, 1fr))` }}
              >
                {branches.map((br, bi) => (
                  <div key={bi} className="flex flex-col items-center">
                    <div className="w-0.5 h-3 bg-slate-700" />
                    <div className="px-2.5 py-1 border border-slate-800 rounded text-[11px] font-bold text-slate-900 bg-slate-50 text-center w-full">
                      {br.label}
                    </div>
                    {(br.children || []).length > 0 && (
                      <div className="mt-1.5 space-y-1 w-full">
                        {br.children.map((ch, ci) => (
                          <div
                            key={ci}
                            className="px-2 py-0.5 border border-dashed border-slate-500 rounded text-[10.5px] text-slate-800 text-center bg-white"
                          >
                            {ch}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return null;
};
