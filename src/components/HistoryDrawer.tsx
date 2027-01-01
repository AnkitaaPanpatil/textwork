import React from 'react';
import { Clock, RotateCcw, Trash2, X } from 'lucide-react';
import type { HistoryEntry } from '../lib/transforms';

interface HistoryDrawerProps {
  open: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onRestore: (entry: HistoryEntry) => void;
  onClear: () => void;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  open,
  entries,
  onClose,
  onRestore,
  onClear,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Transformation history"
        className="relative z-10 w-full max-w-[360px] h-full flex flex-col bg-white dark:bg-[#151B23] border-l border-[#E2E6EC] dark:border-[#263040]"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#E2E6EC] dark:border-[#263040] shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#5B6472] dark:text-[#8D98A8]" />
            <h2 className="text-[14px] font-semibold text-[#111827] dark:text-[#F1F5F9]">
              History
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 px-2 py-1 text-[12px] font-medium text-[#5B6472] hover:text-rose-600 dark:text-[#8D98A8] dark:hover:text-rose-400 rounded-md hover:bg-[#F3F5F8] dark:hover:bg-[#1C2430]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="p-1.5 rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F3F5F8] dark:hover:bg-[#1C2430]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#EEF1F5] dark:divide-[#1E2736]">
          {entries.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[13.5px] font-medium text-[#111827] dark:text-[#F1F5F9]">
                No history yet
              </p>
              <p className="mt-1 text-[12.5px] text-[#5B6472] dark:text-[#8D98A8]">
                Applied transformations will appear here so you can restore any earlier output.
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="px-4 py-3 hover:bg-[#FAFBFD] dark:hover:bg-[#1A222D] transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                      {entry.label}
                    </div>
                    <div className="text-[11.5px] font-mono tabular-nums text-[#5B6472] dark:text-[#8D98A8]">
                      {formatTime(entry.timestamp)} · {entry.output.length} chars
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestore(entry)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Restore
                  </button>
                </div>
                <pre className="mt-2 text-[11.5px] font-mono text-[#5B6472] dark:text-[#8D98A8] line-clamp-2 whitespace-pre-wrap break-words">
                  {entry.output || '(empty output)'}
                </pre>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
