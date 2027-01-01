import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  TRANSFORMS,
  TRANSFORM_MAP,
  getDefaultParams,
  runPipeline,
  type PipelinePreset,
  type PipelineStep,
  type TransformParams,
} from '../lib/transforms';
import { EditorPane } from './EditorPane';

interface PipelineViewProps {
  input: string;
  onInputChange: (next: string) => void;
  steps: PipelineStep[];
  onStepsChange: (next: PipelineStep[]) => void;
  presets: PipelinePreset[];
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onApplyOutputToInput: (text: string) => void;
  showLineNumbers: boolean;
  wrapLines: boolean;
  useMono: boolean;
}

export const PipelineView: React.FC<PipelineViewProps> = ({
  input,
  onInputChange,
  steps,
  onStepsChange,
  presets,
  onSavePreset,
  onDeletePreset,
  onApplyOutputToInput,
  showLineNumbers,
  wrapLines,
  useMono,
}) => {
  const [selectedAddId, setSelectedAddId] = useState<string>(TRANSFORMS[0].id);
  const [presetName, setPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);

  const result = useMemo(() => runPipeline(input, steps), [input, steps]);

  const resultMap = useMemo(() => {
    const map = new Map<string, { chars: number; lines: number; deltaChars: number }>();
    for (const r of result.stepResults) map.set(r.stepId, r);
    return map;
  }, [result.stepResults]);

  const addStep = () => {
    const def = TRANSFORM_MAP.get(selectedAddId);
    if (!def) return;
    const newStep: PipelineStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      transformId: def.id,
      enabled: true,
      params: getDefaultParams(def),
    };
    onStepsChange([...steps, newStep]);
  };

  const toggleStep = (id: string) => {
    onStepsChange(
      steps.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  };

  const removeStep = (id: string) => {
    onStepsChange(steps.filter((s) => s.id !== id));
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onStepsChange(next);
  };

  const updateStepParam = (id: string, key: string, value: string | boolean) => {
    onStepsChange(
      steps.map((s) =>
        s.id === id
          ? { ...s, params: { ...s.params, [key]: value } as TransformParams }
          : s,
      ),
    );
  };

  const loadPreset = (preset: PipelinePreset) => {
    onStepsChange(
      preset.steps.map((s, idx) => ({
        ...s,
        id: `preset-${preset.id}-${idx}-${Date.now()}`,
        params: { ...s.params },
      })),
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed || steps.length === 0) return;
    onSavePreset(trimmed);
    setPresetName('');
    setSavingPreset(false);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
      {/* Left pipeline builder column */}
      <div className="w-full lg:w-[400px] xl:w-[430px] shrink-0 flex flex-col bg-white dark:bg-[#151B23] border-b lg:border-b-0 lg:border-r border-[#E2E6EC] dark:border-[#263040] overflow-hidden max-h-[48vh] lg:max-h-none">
        {/* Preset strip */}
        <div className="px-4 py-3 border-b border-[#EEF1F5] dark:border-[#1E2736] shrink-0">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-[13px] font-semibold text-[#111827] dark:text-[#F1F5F9]">
              Saved pipelines
            </h2>
            <button
              type="button"
              onClick={() => setSavingPreset((prev) => !prev)}
              disabled={steps.length === 0}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-700 dark:text-blue-400 hover:underline disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save current
            </button>
          </div>

          {savingPreset && (
            <form onSubmit={handleSave} className="flex items-center gap-2 mb-2.5">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Pipeline name…"
                className="flex-1 min-w-0 h-8 px-2.5 text-[12.5px] rounded-md bg-[#F7F8FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-600"
              />
              <button
                type="submit"
                className="h-8 px-3 text-[12px] font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap shrink-0"
              >
                Save
              </button>
            </form>
          )}

          <div className="space-y-1 max-h-32 overflow-y-auto">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md hover:bg-[#F3F5F8] dark:hover:bg-[#1C2430] transition-colors group"
              >
                <button
                  type="button"
                  onClick={() => loadPreset(preset)}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-[12.5px] font-medium text-[#111827] dark:text-[#E6EDF3] truncate">
                    {preset.name}
                  </div>
                  <div className="text-[11.5px] text-[#5B6472] dark:text-[#8D98A8] truncate">
                    {preset.steps.length} step{preset.steps.length === 1 ? '' : 's'} · {preset.description}
                  </div>
                </button>
                {!preset.builtIn && (
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    aria-label={`Delete ${preset.name}`}
                    className="p-1 text-[#94A3B8] hover:text-rose-600 dark:hover:text-rose-400 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add step bar */}
        <div className="px-4 py-3 border-b border-[#EEF1F5] dark:border-[#1E2736] shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12px] font-semibold text-[#5B6472] dark:text-[#8D98A8]">
              Add step
            </span>
            {steps.length > 0 && (
              <button
                type="button"
                onClick={() => onStepsChange([])}
                className="inline-flex items-center gap-1 text-[12px] text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Clear all
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedAddId}
              onChange={(e) => setSelectedAddId(e.target.value)}
              aria-label="Choose transformation step"
              className="flex-1 min-w-0 h-9 px-2.5 text-[13px] rounded-md bg-[#F7F8FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-600"
            >
              {TRANSFORMS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} — {t.category}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addStep}
              className="h-9 px-3 inline-flex items-center gap-1 text-[13px] font-medium rounded-md bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </div>

        {/* Ordered steps list */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#EEF1F5] dark:divide-[#1E2736]">
          {steps.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-[13.5px] font-medium text-[#111827] dark:text-[#F1F5F9]">
                No steps in pipeline
              </p>
              <p className="mt-1 text-[12.5px] text-[#5B6472] dark:text-[#8D98A8]">
                Add operations above or pick a saved pipeline to run multiple transforms in order.
              </p>
            </div>
          ) : (
            steps.map((step, index) => {
              const def = TRANSFORM_MAP.get(step.transformId);
              if (!def) return null;
              const stats = resultMap.get(step.id);

              return (
                <div
                  key={step.id}
                  className={`px-4 py-3 transition-colors ${
                    step.enabled
                      ? 'bg-transparent'
                      : 'bg-[#F8F9FB] dark:bg-[#11161D] opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2.5 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={step.enabled}
                        onChange={() => toggleStep(step.id)}
                        className="w-4 h-4 rounded border-[#CBD5E1] text-blue-600 focus:ring-blue-600/30 shrink-0"
                      />
                      <span className="font-mono text-[12px] tabular-nums text-[#8D98A8] shrink-0">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span className="text-[13px] font-medium text-[#111827] dark:text-[#F1F5F9] truncate">
                        {def.name}
                      </span>
                    </label>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveStep(index, -1)}
                        disabled={index === 0}
                        aria-label="Move step up"
                        className="p-1 rounded text-[#64748B] hover:text-[#111827] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(index, 1)}
                        disabled={index === steps.length - 1}
                        aria-label="Move step down"
                        className="p-1 rounded text-[#64748B] hover:text-[#111827] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStep(step.id)}
                        aria-label="Remove step"
                        className="p-1 rounded text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {def.params && def.params.length > 0 && (
                    <div className="mt-2.5 pl-6 space-y-2">
                      {def.params.map((field) => {
                        if (field.type === 'text') {
                          return (
                            <label key={field.key} className="flex items-center gap-2 text-[12px]">
                              <span className="w-20 shrink-0 text-[#5B6472] dark:text-[#8D98A8]">
                                {field.label}
                              </span>
                              <input
                                type="text"
                                value={String(step.params[field.key] ?? '')}
                                placeholder={field.placeholder}
                                onChange={(e) => updateStepParam(step.id, field.key, e.target.value)}
                                className="flex-1 min-w-0 h-8 px-2 font-mono text-[12px] rounded bg-[#F7F8FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-600"
                              />
                            </label>
                          );
                        }
                        if (field.type === 'select') {
                          return (
                            <label key={field.key} className="flex items-center gap-2 text-[12px]">
                              <span className="w-20 shrink-0 text-[#5B6472] dark:text-[#8D98A8]">
                                {field.label}
                              </span>
                              <select
                                value={String(step.params[field.key] ?? field.defaultValue)}
                                onChange={(e) => updateStepParam(step.id, field.key, e.target.value)}
                                className="flex-1 min-w-0 h-8 px-2 text-[12px] rounded bg-[#F7F8FA] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040] text-[#111827] dark:text-[#F1F5F9] focus:outline-none focus:border-blue-600"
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
                            className="inline-flex items-center gap-2 mr-4 text-[12px] text-[#334155] dark:text-[#CBD5E1] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(step.params[field.key])}
                              onChange={(e) => updateStepParam(step.id, field.key, e.target.checked)}
                              className="w-3.5 h-3.5 rounded border-[#CBD5E1] text-blue-600"
                            />
                            <span>{field.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {stats && step.enabled && (
                    <div className="mt-1.5 pl-6 text-[11.5px] font-mono tabular-nums text-[#5B6472] dark:text-[#8D98A8]">
                      {stats.lines} lines · {stats.chars} chars
                      {stats.deltaChars !== 0 && (
                        <span>
                          {' '}({stats.deltaChars > 0 ? '+' : ''}
                          {stats.deltaChars})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right split editors */}
      <div className="flex-1 min-h-0 flex flex-col xl:flex-row gap-4 p-4 overflow-hidden">
        <EditorPane
          label="Source text"
          value={input}
          onChange={onInputChange}
          showLineNumbers={showLineNumbers}
          wrapLines={wrapLines}
          useMono={useMono}
          allowDrop
        />
        <EditorPane
          label="Pipeline output"
          value={result.finalText}
          readOnly
          showLineNumbers={showLineNumbers}
          wrapLines={wrapLines}
          useMono={useMono}
          deltaFrom={input}
          headerActions={
            <button
              type="button"
              onClick={() => onApplyOutputToInput(result.finalText)}
              className="px-2.5 py-1 text-[12px] font-medium rounded text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
            >
              Use as input
            </button>
          }
        />
      </div>
    </div>
  );
};
