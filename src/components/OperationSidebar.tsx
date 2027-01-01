import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  TRANSFORMS,
  TRANSFORM_CATEGORIES,
  type TransformCategory,
  type TransformDefinition,
} from '../lib/transforms';

interface OperationSidebarProps {
  activeTransformId: string | null;
  onSelectTransform: (def: TransformDefinition) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const OperationSidebar: React.FC<OperationSidebarProps> = ({
  activeTransformId,
  onSelectTransform,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Partial<Record<TransformCategory, boolean>>>({});

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase();
    const groups = new Map<TransformCategory, TransformDefinition[]>();
    for (const cat of TRANSFORM_CATEGORIES) {
      groups.set(cat, []);
    }
    for (const item of TRANSFORMS) {
      if (q) {
        const hay = `${item.name} ${item.category} ${item.description} ${item.keywords.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      groups.get(item.category)?.push(item);
    }
    return groups;
  }, [query]);

  const totalMatches = useMemo(() => {
    let sum = 0;
    filteredByCategory.forEach((arr) => {
      sum += arr.length;
    });
    return sum;
  }, [filteredByCategory]);

  const toggleCategory = (cat: TransformCategory) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const sidebarContent = (
    <aside
      aria-label="Text operations"
      className="flex flex-col h-full w-[264px] bg-white dark:bg-[#151B23] border-r border-[#E2E6EC] dark:border-[#263040] shrink-0"
    >
      {/* Search box */}
      <div className="p-3 border-b border-[#EEF1F5] dark:border-[#1E2736] shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5 lg:hidden">
          <span className="text-[13px] font-semibold text-[#111827] dark:text-[#F1F5F9]">
            Operations
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close operations menu"
            className="p-1.5 rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#8D98A8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter operations…"
            aria-label="Filter text operations"
            className="w-full h-9 pl-8 pr-7 text-[13px] rounded-md bg-[#F5F7FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] placeholder:text-[#8D98A8] focus:outline-none focus:border-blue-600 dark:focus:border-blue-500 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Operation list */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3">
        {totalMatches === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-[13px] text-[#5B6472] dark:text-[#8D98A8]">
              No operations match “{query}”.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-2 text-[12.5px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
            >
              Reset filter
            </button>
          </div>
        ) : (
          TRANSFORM_CATEGORIES.map((category) => {
            const items = filteredByCategory.get(category) ?? [];
            if (items.length === 0) return null;
            const isCollapsed = !query && Boolean(collapsed[category]);

            return (
              <div key={category}>
                <button
                  type="button"
                  onClick={() => toggleCategory(category)}
                  className="w-full flex items-center justify-between px-2 py-1 text-[12px] font-semibold text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9] transition-colors rounded"
                >
                  <span className="truncate">{category}</span>
                  <span className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px] font-normal">
                    <span>{items.length}</span>
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
                {!isCollapsed && (
                  <div className="mt-0.5 space-y-0.5">
                    {items.map((def) => {
                      const isActive = activeTransformId === def.id;
                      const hasParams = Boolean(def.params?.length);
                      return (
                        <button
                          key={def.id}
                          type="button"
                          onClick={() => {
                            onSelectTransform(def);
                            onCloseMobile?.();
                          }}
                          title={def.description}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-left text-[13px] rounded-md transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
                            isActive
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200 font-medium'
                              : 'text-[#1F2937] dark:text-[#CBD5E1] hover:bg-[#F3F5F8] dark:hover:bg-[#1C2430]'
                          }`}
                        >
                          <span className="truncate">{def.name}</span>
                          {hasParams && (
                            <SlidersHorizontal
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-[#94A3B8] dark:text-[#64748B]'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Quiet count footer */}
      <div className="px-4 py-2 border-t border-[#EEF1F5] dark:border-[#1E2736] text-[12px] text-[#5B6472] dark:text-[#8D98A8] font-mono tabular-nums shrink-0">
        {TRANSFORMS.length} operations available
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
