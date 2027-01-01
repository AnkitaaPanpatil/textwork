import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import {
  countRegexMatches,
  type TransformDefinition,
  type TransformParams,
} from '../lib/transforms';

interface ParameterBarProps {
  transform: TransformDefinition;
  params: TransformParams;
  sourceText: string;
  onChange: (next: TransformParams) => void;
  onApply: () => void;
  onClose: () => void;
}

export const ParameterBar: React.FC<ParameterBarProps> = ({
  transform,
  params,
  sourceText,
  onChange,
  onApply,
  onClose,
}) => {
  const fields = transform.params ?? [];

  const matchInfo = useMemo(() => {
    const queryKey = transform.id === 'find-replace' ? 'find' : transform.id.includes('matching') ? 'pattern' : null;
    if (!queryKey) return null;
    return countRegexMatches(
      sourceText,
      String(params[queryKey] ?? ''),
      Boolean(params.useRegex),
      Boolean(params.caseSensitive),
    );
  }, [transform.id, params, sourceText]);

  return (
    <div className="px-4 py-3 bg-white dark:bg-[#151B23] border-b border-[#E2E6EC] dark:border-[#263040] shrink-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3 flex-1 min-w-0">
          <div className="min-w-[140px]">
            <div className="text-[13px] font-semibold text-[#111827] dark:text-[#F1F5F9]">
              {transform.name}
            </div>
            <div className="text-[12px] text-[#5B6472] dark:text-[#8D98A8]">
              {matchInfo?.error
                ? matchInfo.error
                : matchInfo !== null && String(params.find ?? params.pattern ?? '')
                  ? `${matchInfo.count} match${matchInfo.count === 1 ? '' : 'es'} in input`
                  : transform.description}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {fields.map((field) => {
              if (field.type === 'text') {
                return (
                  <label key={field.key} className="flex flex-col gap-1">
                    <span className="text-[11.5px] font-medium text-[#5B6472] dark:text-[#8D98A8]">
                      {field.label}
                    </span>
                    <input
                      type="text"
                      value={String(params[field.key] ?? '')}
                      placeholder={field.placeholder}
                      onChange={(e) => onChange({ ...params, [field.key]: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onApply();
                      }}
                      className="h-9 w-44 px-2.5 text-[13px] font-mono rounded-md bg-[#F7F8FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:outline-none focus:border-blue-600 dark:focus:border-blue-500"
                    />
                  </label>
                );
              }
              if (field.type === 'select') {
                return (
                  <label key={field.key} className="flex flex-col gap-1">
                    <span className="text-[11.5px] font-medium text-[#5B6472] dark:text-[#8D98A8]">
                      {field.label}
                    </span>
                    <select
                      value={String(params[field.key] ?? field.defaultValue)}
                      onChange={(e) => onChange({ ...params, [field.key]: e.target.value })}
                      className="h-9 px-2.5 text-[13px] rounded-md bg-[#F7F8FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-600 dark:focus:border-blue-500"
                    >
                      {field.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }
              return (
                <label
                  key={field.key}
                  className="flex items-center gap-2 h-9 pt-3.5 text-[12.5px] text-[#334155] dark:text-[#CBD5E1] cursor-pointer select-none whitespace-nowrap"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(params[field.key])}
                    onChange={(e) => onChange({ ...params, [field.key]: e.target.checked })}
                    className="w-4 h-4 rounded border-[#CBD5E1] text-blue-600 focus:ring-blue-600/30"
                  />
                  <span>{field.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onApply}
            className="h-9 px-4 text-[13px] font-medium rounded-md bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            Run operation
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss options"
            className="h-9 w-9 flex items-center justify-center rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
