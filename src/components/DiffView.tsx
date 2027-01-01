import React, { useMemo } from 'react';
import { computeLineDiff, computeWordDiff, toSideBySideRows, type DiffOptions } from '../lib/diff';

interface DiffViewProps {
  original: string;
  modified: string;
  layout?: 'unified' | 'split';
  options?: DiffOptions;
}

export const DiffView: React.FC<DiffViewProps> = ({
  original,
  modified,
  layout = 'unified',
  options,
}) => {
  const diff = useMemo(
    () => computeLineDiff(original, modified, options),
    [original, modified, options],
  );
  const sideRows = useMemo(
    () => (layout === 'split' ? toSideBySideRows(diff.lines) : []),
    [diff.lines, layout],
  );

  if (original === '' && modified === '') {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-[13px] text-[#5B6472] dark:text-[#8D98A8]">
        Enter text in both panes to inspect line-by-line differences.
      </div>
    );
  }

  if (diff.added === 0 && diff.removed === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-1 p-8 text-center">
        <p className="text-[13.5px] font-medium text-[#111827] dark:text-[#F1F5F9]">
          No differences found
        </p>
        <p className="text-[12.5px] text-[#5B6472] dark:text-[#8D98A8]">
          Both versions match under the current comparison rules.
        </p>
      </div>
    );
  }

  if (layout === 'split') {
    return (
      <div className="flex-1 overflow-auto font-mono text-[13px] leading-[1.6] tabular-nums">
        <div className="min-w-[680px]">
          {sideRows.map((row, idx) => {
            const hasInlinePair = row.left && row.right && row.left.kind === 'remove' && row.right.kind === 'add';
            const inline = hasInlinePair ? computeWordDiff(row.left!.text, row.right!.text) : null;

            return (
              <div
                key={idx}
                className="grid grid-cols-2 border-b border-[#F1F3F6] dark:border-[#1B2330]"
              >
                {/* Left cell */}
                <div
                  className={`flex min-w-0 border-r border-[#E2E6EC] dark:border-[#263040] ${
                    row.left?.kind === 'remove'
                      ? 'bg-rose-50/80 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100'
                      : row.left
                        ? 'text-[#334155] dark:text-[#CBD5E1]'
                        : 'bg-[#FAFBFD] dark:bg-[#11161D]'
                  }`}
                >
                  <span className="select-none w-10 shrink-0 py-0.5 pr-2 text-right text-[11.5px] text-[#94A3B8] dark:text-[#5C6B7F]">
                    {row.left?.oldNumber ?? ''}
                  </span>
                  <span className="select-none w-5 shrink-0 py-0.5 text-center text-[12px] font-medium text-rose-700 dark:text-rose-400">
                    {row.left?.kind === 'remove' ? '−' : ''}
                  </span>
                  <pre className="py-0.5 pr-3 whitespace-pre-wrap break-words flex-1 min-w-0 font-mono">
                    {inline
                      ? inline.left.map((tok, ti) => (
                          <span
                            key={ti}
                            className={
                              tok.kind === 'remove'
                                ? 'bg-rose-200/80 dark:bg-rose-800/60 rounded-[2px]'
                                : ''
                            }
                          >
                            {tok.value}
                          </span>
                        ))
                      : row.left?.text ?? ''}
                  </pre>
                </div>

                {/* Right cell */}
                <div
                  className={`flex min-w-0 ${
                    row.right?.kind === 'add'
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
                      : row.right
                        ? 'text-[#334155] dark:text-[#CBD5E1]'
                        : 'bg-[#FAFBFD] dark:bg-[#11161D]'
                  }`}
                >
                  <span className="select-none w-10 shrink-0 py-0.5 pr-2 text-right text-[11.5px] text-[#94A3B8] dark:text-[#5C6B7F]">
                    {row.right?.newNumber ?? ''}
                  </span>
                  <span className="select-none w-5 shrink-0 py-0.5 text-center text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                    {row.right?.kind === 'add' ? '+' : ''}
                  </span>
                  <pre className="py-0.5 pr-3 whitespace-pre-wrap break-words flex-1 min-w-0 font-mono">
                    {inline
                      ? inline.right.map((tok, ti) => (
                          <span
                            key={ti}
                            className={
                              tok.kind === 'add'
                                ? 'bg-emerald-200/80 dark:bg-emerald-800/60 rounded-[2px]'
                                : ''
                            }
                          >
                            {tok.value}
                          </span>
                        ))
                      : row.right?.text ?? ''}
                  </pre>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto font-mono text-[13px] leading-[1.6] tabular-nums">
      {diff.lines.map((line, idx) => (
        <div
          key={idx}
          className={`flex items-start px-2 border-b border-[#F5F7FA] dark:border-[#19212D] ${
            line.kind === 'add'
              ? 'bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100'
              : line.kind === 'remove'
                ? 'bg-rose-50/80 dark:bg-rose-950/35 text-rose-950 dark:text-rose-100'
                : 'text-[#334155] dark:text-[#CBD5E1]'
          }`}
        >
          <span className="select-none w-9 shrink-0 py-0.5 pr-2 text-right text-[11.5px] text-[#94A3B8] dark:text-[#5C6B7F]">
            {line.oldNumber ?? ''}
          </span>
          <span className="select-none w-9 shrink-0 py-0.5 pr-2 text-right text-[11.5px] text-[#94A3B8] dark:text-[#5C6B7F]">
            {line.newNumber ?? ''}
          </span>
          <span
            aria-label={line.kind === 'add' ? 'Added line' : line.kind === 'remove' ? 'Removed line' : undefined}
            className={`select-none w-5 shrink-0 py-0.5 text-center text-[12px] font-medium ${
              line.kind === 'add'
                ? 'text-emerald-700 dark:text-emerald-400'
                : line.kind === 'remove'
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-transparent'
            }`}
          >
            {line.kind === 'add' ? '+' : line.kind === 'remove' ? '−' : ' '}
          </span>
          <pre className="py-0.5 pr-3 whitespace-pre-wrap break-words flex-1 min-w-0 font-mono">
            {line.text || ' '}
          </pre>
        </div>
      ))}
    </div>
  );
};
