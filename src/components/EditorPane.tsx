import React, { useMemo, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { computeStats, formatBytes } from '../lib/transforms';

interface EditorPaneProps {
  label: string;
  value: string;
  onChange?: (next: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  showLineNumbers?: boolean;
  wrapLines?: boolean;
  useMono?: boolean;
  headerActions?: React.ReactNode;
  deltaFrom?: string;
  allowDrop?: boolean;
  onFileLoaded?: (fileName: string, content: string) => void;
  customBody?: React.ReactNode;
}

export const EditorPane: React.FC<EditorPaneProps> = ({
  label,
  value,
  onChange,
  readOnly = false,
  placeholder = 'Paste or type text here…',
  showLineNumbers = true,
  wrapLines = true,
  useMono = true,
  headerActions,
  deltaFrom,
  allowDrop = false,
  onFileLoaded,
  customBody,
}) => {
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const stats = useMemo(() => computeStats(value), [value]);
  const delta = useMemo(() => {
    if (deltaFrom === undefined || deltaFrom === value) return null;
    const base = computeStats(deltaFrom);
    return {
      chars: stats.chars - base.chars,
      words: stats.words - base.words,
      lines: stats.lines - base.lines,
    };
  }, [deltaFrom, value, stats]);

  const lineCount = Math.max(1, value.split('\n').length);
  const lineNumbers = useMemo(() => {
    const arr: number[] = [];
    for (let i = 1; i <= lineCount; i += 1) arr.push(i);
    return arr;
  }, [lineCount]);

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!allowDrop || readOnly) return;
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!allowDrop || readOnly) return;
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onChange?.(content);
      onFileLoaded?.(file.name, content);
    };
    reader.readAsText(file);
  };

  const fmtDelta = (n: number, unit: string) => {
    if (n === 0) return null;
    const sign = n > 0 ? '+' : '';
    return `${sign}${n} ${unit}`;
  };

  const deltaParts = delta
    ? [fmtDelta(delta.chars, 'chars'), fmtDelta(delta.words, 'words'), fmtDelta(delta.lines, 'lines')].filter(Boolean)
    : [];

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex flex-col min-h-0 flex-1 bg-white dark:bg-[#151B23] border rounded-lg transition-colors ${
        isDragging
          ? 'border-blue-600 dark:border-blue-400'
          : 'border-[#E2E6EC] dark:border-[#263040]'
      }`}
    >
      {/* Pane header */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#E2E6EC] dark:border-[#263040] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[13px] font-semibold tracking-tight text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0">
            {label}
          </h2>
          {deltaParts.length > 0 && (
            <span className="text-[12px] font-mono tabular-nums text-blue-700 dark:text-blue-400 truncate">
              {deltaParts.join(' · ')}
            </span>
          )}
        </div>
        {headerActions && (
          <div className="flex items-center gap-1 shrink-0">{headerActions}</div>
        )}
      </div>

      {/* Editor body */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {customBody ? (
          customBody
        ) : (
          <>
            {showLineNumbers && (
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="select-none overflow-hidden py-3.5 pl-3 pr-2.5 text-right font-mono text-[12px] leading-[1.65] tabular-nums text-[#94A3B8] dark:text-[#5C6B7F] border-r border-[#EEF1F5] dark:border-[#1E2736] bg-[#FAFBFD] dark:bg-[#12171E] shrink-0 min-w-[44px]"
              >
                {lineNumbers.map((num) => (
                  <div key={num}>{num}</div>
                ))}
              </div>
            )}
            <textarea
              ref={textareaRef}
              value={value}
              readOnly={readOnly}
              onChange={(e) => onChange?.(e.target.value)}
              onScroll={handleScroll}
              placeholder={placeholder}
              spellCheck={false}
              aria-label={label}
              className={`flex-1 w-full h-full resize-none bg-transparent py-3.5 px-4 text-[13.5px] leading-[1.65] text-[#111827] dark:text-[#E6EDF3] placeholder:text-[#94A3B8] dark:placeholder:text-[#5C6B7F] focus:outline-none ${
                useMono ? 'font-mono' : 'font-sans'
              } ${wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre overflow-x-auto'}`}
            />
          </>
        )}

        {isDragging && (
          <div className="absolute inset-0 bg-blue-50/90 dark:bg-blue-950/85 flex flex-col items-center justify-center gap-2 pointer-events-none">
            <Upload className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <span className="text-[13px] font-medium text-blue-900 dark:text-blue-100">
              Drop file to load text
            </span>
          </div>
        )}
      </div>

      {/* Unboxed metadata footer */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 border-t border-[#EEF1F5] dark:border-[#1E2736] bg-[#FAFBFD] dark:bg-[#12171E] rounded-b-lg text-[12px] text-[#5B6472] dark:text-[#8D98A8] font-mono tabular-nums shrink-0">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span>{stats.words.toLocaleString()} words</span>
          <span aria-hidden="true">·</span>
          <span>{stats.chars.toLocaleString()} chars</span>
          <span aria-hidden="true">·</span>
          <span>{stats.lines.toLocaleString()} lines</span>
        </div>
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span>{stats.charsNoSpaces.toLocaleString()} no spaces</span>
          <span aria-hidden="true">·</span>
          <span>{formatBytes(stats.bytes)}</span>
          {stats.readTimeMinutes > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{stats.readTimeMinutes} min read</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
