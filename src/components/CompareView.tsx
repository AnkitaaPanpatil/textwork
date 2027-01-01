import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Eraser } from 'lucide-react';
import { computeLineDiff } from '../lib/diff';
import { DiffView } from './DiffView';
import { EditorPane } from './EditorPane';

interface CompareViewProps {
  original: string;
  modified: string;
  onOriginalChange: (next: string) => void;
  onModifiedChange: (next: string) => void;
  onPullFromWorkbench: () => void;
  showLineNumbers: boolean;
  wrapLines: boolean;
  useMono: boolean;
}

export const CompareView: React.FC<CompareViewProps> = ({
  original,
  modified,
  onOriginalChange,
  onModifiedChange,
  onPullFromWorkbench,
  showLineNumbers,
  wrapLines,
  useMono,
}) => {
  const [layout, setLayout] = useState<'split' | 'unified'>('split');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [editInputs, setEditInputs] = useState(false);

  const summary = useMemo(
    () => computeLineDiff(original, modified, { ignoreCase, ignoreWhitespace }),
    [original, modified, ignoreCase, ignoreWhitespace],
  );

  const handleSwap = () => {
    const a = original;
    const b = modified;
    onOriginalChange(b);
    onModifiedChange(a);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Compare toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#151B23] border-b border-[#E2E6EC] dark:border-[#263040] shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented view switch */}
          <div className="inline-flex items-center p-0.5 rounded-md bg-[#F0F2F5] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040]">
            <button
              type="button"
              onClick={() => {
                setEditInputs(false);
                setLayout('split');
              }}
              className={`px-3 py-1 text-[12px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                !editInputs && layout === 'split'
                  ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              Side by side
            </button>
            <button
              type="button"
              onClick={() => {
                setEditInputs(false);
                setLayout('unified');
              }}
              className={`px-3 py-1 text-[12px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                !editInputs && layout === 'unified'
                  ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              Unified
            </button>
            <button
              type="button"
              onClick={() => setEditInputs(true)}
              className={`px-3 py-1 text-[12px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                editInputs
                  ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                  : 'text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
              }`}
            >
              Edit texts
            </button>
          </div>

          <div className="h-4 w-px bg-[#E2E6EC] dark:bg-[#263040] hidden sm:block" aria-hidden="true" />

          <label className="inline-flex items-center gap-1.5 text-[12.5px] text-[#334155] dark:text-[#CBD5E1] cursor-pointer whitespace-nowrap select-none">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e) => setIgnoreCase(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-[#CBD5E1] text-blue-600"
            />
            Ignore case
          </label>
          <label className="inline-flex items-center gap-1.5 text-[12.5px] text-[#334155] dark:text-[#CBD5E1] cursor-pointer whitespace-nowrap select-none">
            <input
              type="checkbox"
              checked={ignoreWhitespace}
              onChange={(e) => setIgnoreWhitespace(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-[#CBD5E1] text-blue-600"
            />
            Ignore whitespace
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Unboxed diff summary */}
          <div className="text-[12px] font-mono tabular-nums text-[#5B6472] dark:text-[#8D98A8] whitespace-nowrap">
            <span className="text-emerald-700 dark:text-emerald-400">+{summary.added} added</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="text-rose-700 dark:text-rose-400">−{summary.removed} removed</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{summary.unchanged} unchanged</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPullFromWorkbench}
              className="h-8 px-2.5 text-[12px] font-medium rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
            >
              Load current transform
            </button>
            <button
              type="button"
              onClick={handleSwap}
              className="h-8 px-2.5 inline-flex items-center gap-1 text-[12px] font-medium rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Swap
            </button>
            <button
              type="button"
              onClick={() => {
                onOriginalChange('');
                onModifiedChange('');
              }}
              aria-label="Clear both texts"
              className="h-8 w-8 flex items-center justify-center rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors shrink-0"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main comparison canvas */}
      <div className="flex-1 min-h-0 p-4 flex flex-col overflow-hidden">
        {editInputs ? (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 overflow-hidden">
            <EditorPane
              label="Original text"
              value={original}
              onChange={onOriginalChange}
              showLineNumbers={showLineNumbers}
              wrapLines={wrapLines}
              useMono={useMono}
              allowDrop
            />
            <EditorPane
              label="Modified text"
              value={modified}
              onChange={onModifiedChange}
              showLineNumbers={showLineNumbers}
              wrapLines={wrapLines}
              useMono={useMono}
              deltaFrom={original}
              allowDrop
            />
          </div>
        ) : (
          <section className="flex-1 min-h-0 flex flex-col bg-white dark:bg-[#151B23] border border-[#E2E6EC] dark:border-[#263040] rounded-lg overflow-hidden">
            <div className="grid grid-cols-2 border-b border-[#E2E6EC] dark:border-[#263040] bg-[#FAFBFD] dark:bg-[#12171E] text-[12px] font-semibold text-[#5B6472] dark:text-[#8D98A8] shrink-0">
              {layout === 'split' ? (
                <>
                  <div className="px-4 py-2 border-r border-[#E2E6EC] dark:border-[#263040]">
                    Original
                  </div>
                  <div className="px-4 py-2">Modified</div>
                </>
              ) : (
                <div className="col-span-2 px-4 py-2">Unified comparison</div>
              )}
            </div>
            <DiffView
              original={original}
              modified={modified}
              layout={layout}
              options={{ ignoreCase, ignoreWhitespace }}
            />
          </section>
        )}
      </div>
    </div>
  );
};
