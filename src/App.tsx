import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Clock,
  Copy,
  Download,
  Eraser,
  Menu,
  Moon,
  Redo2,
  Sun,
  Undo2,
  Upload,
  WrapText,
} from 'lucide-react';
import {
  TRANSFORM_MAP,
  getDefaultParams,
  runPipeline,
  type HistoryEntry,
  type PipelinePreset,
  type PipelineStep,
  type TransformDefinition,
  type TransformParams,
} from './lib/transforms';
import { BUILT_IN_PRESETS, SAMPLES } from './lib/samples';
import { OperationSidebar } from './components/OperationSidebar';
import { EditorPane } from './components/EditorPane';
import { ParameterBar } from './components/ParameterBar';
import { DiffView } from './components/DiffView';
import { PipelineView } from './components/PipelineView';
import { CompareView } from './components/CompareView';
import { HistoryDrawer } from './components/HistoryDrawer';

type ViewMode = 'transform' | 'pipeline' | 'compare';

const STORAGE_KEYS = {
  theme: 'textwork.theme',
  history: 'textwork.history',
  presets: 'textwork.presets',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [view, setView] = useState<ViewMode>('transform');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  // Core text state
  const [input, setInput] = useState<string>(SAMPLES[0].content);
  const [output, setOutput] = useState<string>(() => {
    const trim = TRANSFORM_MAP.get('trim-lines');
    const dedupe = TRANSFORM_MAP.get('dedupe-lines');
    let text = SAMPLES[0].content;
    if (trim) text = trim.apply(text);
    if (dedupe) text = dedupe.apply(text, { caseSensitive: false, trimFirst: true });
    return text;
  });

  // Undo / redo stacks for output
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // Workbench options
  const [chainMode, setChainMode] = useState<boolean>(true);
  const [outputDiffMode, setOutputDiffMode] = useState<boolean>(false);
  const [showLineNumbers, setShowLineNumbers] = useState<boolean>(true);
  const [wrapLines, setWrapLines] = useState<boolean>(true);
  const [useMono, setUseMono] = useState<boolean>(true);

  // Active operation & params
  const [activeTransformId, setActiveTransformId] = useState<string | null>(null);
  const [activeParams, setActiveParams] = useState<TransformParams>({});

  // Pipeline & Compare state
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>(
    BUILT_IN_PRESETS[0].steps.map((s, i) => ({ ...s, id: `init-${i}` })),
  );
  const [customPresets, setCustomPresets] = useState<PipelinePreset[]>(() =>
    readStorage<PipelinePreset[]>(STORAGE_KEYS.presets, []),
  );
  const [compareOriginal, setCompareOriginal] = useState<string>(SAMPLES[0].content);
  const [compareModified, setCompareModified] = useState<string>(() => {
    const trim = TRANSFORM_MAP.get('trim-lines');
    const dedupe = TRANSFORM_MAP.get('dedupe-lines');
    let text = SAMPLES[0].content;
    if (trim) text = trim.apply(text);
    if (dedupe) text = dedupe.apply(text, { caseSensitive: false, trimFirst: true });
    return text;
  });

  // History & UI chrome
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStorage<HistoryEntry[]>(STORAGE_KEYS.history, []),
  );
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const activeTransform = useMemo(
    () => (activeTransformId ? TRANSFORM_MAP.get(activeTransformId) ?? null : null),
    [activeTransformId],
  );

  const allPresets = useMemo(
    () => [...BUILT_IN_PRESETS, ...customPresets],
    [customPresets],
  );

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2200);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 40)));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(customPresets));
    } catch {
      // ignore storage errors
    }
  }, [customPresets]);

  const commitOutput = useCallback(
    (next: string, label: string, sourceSnapshot: string) => {
      setUndoStack((prev) => [...prev.slice(-29), output]);
      setRedoStack([]);
      setOutput(next);
      setHistory((prev) => [
        {
          id: `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label,
          timestamp: Date.now(),
          input: sourceSnapshot,
          output: next,
        },
        ...prev.slice(0, 39),
      ]);
      showNotice(`Applied ${label}`);
    },
    [output, showNotice],
  );

  const runTransform = useCallback(
    (def: TransformDefinition, params?: TransformParams) => {
      const base = chainMode ? output : input;
      const next = def.apply(base, params);
      commitOutput(next, def.name, base);
    },
    [chainMode, output, input, commitOutput],
  );

  const handleSelectTransform = useCallback(
    (def: TransformDefinition) => {
      setActiveTransformId(def.id);
      if (def.params && def.params.length > 0) {
        setActiveParams(getDefaultParams(def));
        return;
      }
      runTransform(def);
    },
    [runTransform],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, output]);
    setOutput(previous);
    showNotice('Undid last change');
  }, [undoStack, output, showNotice]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, output]);
    setOutput(next);
    showNotice('Redid change');
  }, [redoStack, output, showNotice]);

  const pipelineOutput = useMemo(
    () => runPipeline(input, pipelineSteps).finalText,
    [input, pipelineSteps],
  );

  const handleCopyOutput = useCallback(async () => {
    const textToCopy =
      view === 'compare'
        ? compareModified
        : view === 'pipeline'
          ? pipelineOutput
          : output;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      showNotice('Copied output to clipboard');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showNotice('Copy failed — select text manually');
    }
  }, [view, compareModified, pipelineOutput, output, showNotice]);

  const handleDownloadOutput = useCallback(() => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'textwork-output.txt';
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Downloaded textwork-output.txt');
  }, [output, showNotice]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setInput(content);
      if (!chainMode) setOutput(content);
      showNotice(`Loaded ${file.name}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSwap = () => {
    setInput(output);
    setOutput(input);
    showNotice('Swapped input and output');
  };

  const handleUseOutputAsInput = (text: string) => {
    setInput(text);
    setOutput(text);
    setView('transform');
    showNotice('Moved output into input');
  };

  const handleLoadSample = (sampleId: string) => {
    const found = SAMPLES.find((s) => s.id === sampleId);
    if (!found) return;
    setInput(found.content);
    setOutput(found.content);
    setUndoStack([]);
    setRedoStack([]);
    setActiveTransformId(null);
    showNotice(`Loaded ${found.label}`);
  };

  const handleSavePreset = (name: string) => {
    const preset: PipelinePreset = {
      id: `custom-${Date.now()}`,
      name,
      description: 'Custom saved pipeline',
      steps: pipelineSteps.map((s) => ({ ...s, params: { ...s.params } })),
    };
    setCustomPresets((prev) => [preset, ...prev]);
    showNotice(`Saved pipeline “${name}”`);
  };

  const handleDeletePreset = (id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
    showNotice('Deleted saved pipeline');
  };

  const handleRestoreHistory = (entry: HistoryEntry) => {
    setInput(entry.input);
    setOutput(entry.output);
    setHistoryOpen(false);
    setView('transform');
    showNotice(`Restored “${entry.label}”`);
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      if (e.shiftKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopyOutput();
      } else if (e.key.toLowerCase() === 'z' && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopyOutput, handleUndo, handleRedo]);

  const navItems: { id: ViewMode; label: string }[] = [
    { id: 'transform', label: 'Transform' },
    { id: 'pipeline', label: 'Pipeline' },
    { id: 'compare', label: 'Compare' },
  ];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#F7F8FA] dark:bg-[#0D1117] text-[#111827] dark:text-[#F1F5F9]">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="h-14 px-5 flex items-center justify-between gap-8 bg-white dark:bg-[#151B23] border-b border-[#E2E6EC] dark:border-[#263040] shrink-0">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setView('transform');
          }}
          className="font-display text-[19px] font-bold tracking-tight text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          Textwork
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary workspace views" className="flex items-center gap-6">
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`relative py-1 text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#111827] dark:text-[#F1F5F9]'
                    : 'text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-blue-700 dark:bg-blue-500"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleCopyOutput}
            className="h-9 px-4 inline-flex items-center gap-1.5 text-[13px] font-medium rounded-md bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy output'}</span>
          </button>
        </div>
      </header>

      {/* Main workspace view */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {view === 'transform' && (
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <OperationSidebar
              activeTransformId={activeTransformId}
              onSelectTransform={handleSelectTransform}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />

            <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
              {/* Workspace toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-white dark:bg-[#151B23] border-b border-[#E2E6EC] dark:border-[#263040] shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    className="lg:hidden h-8 px-2.5 inline-flex items-center gap-1.5 text-[12.5px] font-medium rounded-md bg-[#F0F2F5] dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
                  >
                    <Menu className="w-3.5 h-3.5" />
                    Operations
                  </button>

                  {/* Chain vs Source segmented switch */}
                  <div
                    className="inline-flex items-center p-0.5 rounded-md bg-[#F0F2F5] dark:bg-[#0D1117] border border-[#E2E6EC] dark:border-[#263040]"
                    role="group"
                    aria-label="Transform source mode"
                  >
                    <button
                      type="button"
                      onClick={() => setChainMode(true)}
                      className={`px-2.5 py-1 text-[12px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        chainMode
                          ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                          : 'text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      Chain edits
                    </button>
                    <button
                      type="button"
                      onClick={() => setChainMode(false)}
                      className={`px-2.5 py-1 text-[12px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        !chainMode
                          ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                          : 'text-[#5B6472] dark:text-[#8D98A8] hover:text-[#111827] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      From input
                    </button>
                  </div>

                  {/* Sample loader */}
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleLoadSample(e.target.value);
                      e.target.value = '';
                    }}
                    aria-label="Load sample text"
                    className="h-8 px-2.5 text-[12px] font-medium rounded-md bg-transparent border border-[#E2E6EC] dark:border-[#263040] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F3F5F8] dark:hover:bg-[#1C2430] focus:outline-none focus:border-blue-600"
                  >
                    <option value="">Load sample…</option>
                    {SAMPLES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.csv,.tsv,.json,.log,.xml,.html"
                    onChange={handleFileInput}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 px-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import
                  </button>
                </div>

                {/* Right utility actions */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={undoStack.length === 0}
                    aria-label="Undo transformation"
                    title="Undo"
                    className="h-8 w-8 flex items-center justify-center rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] disabled:opacity-35 transition-colors"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={redoStack.length === 0}
                    aria-label="Redo transformation"
                    title="Redo"
                    className="h-8 w-8 flex items-center justify-center rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] disabled:opacity-35 transition-colors"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="h-4 w-px bg-[#E2E6EC] dark:bg-[#263040] mx-1" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={handleSwap}
                    title="Swap input and output"
                    className="h-8 px-2 inline-flex items-center gap-1 text-[12px] font-medium rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Swap</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWrapLines((v) => !v)}
                    title={wrapLines ? 'Disable line wrap' : 'Enable line wrap'}
                    aria-pressed={wrapLines}
                    className={`h-8 w-8 flex items-center justify-center rounded-md transition-colors ${
                      wrapLines
                        ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                        : 'text-[#5B6472] dark:text-[#8D98A8] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430]'
                    }`}
                  >
                    <WrapText className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setUseMono((v) => !v)}
                    title="Toggle monospace font"
                    className="h-8 px-2 text-[12px] font-medium rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                  >
                    {useMono ? 'Mono' : 'Sans'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLineNumbers((v) => !v)}
                    title="Toggle line numbers"
                    className="h-8 px-2 text-[12px] font-medium font-mono rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                  >
                    {showLineNumbers ? '123' : '—'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    title="Open history"
                    className="h-8 px-2 inline-flex items-center gap-1 text-[12px] font-medium rounded-md text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">History</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadOutput}
                    aria-label="Download output file"
                    title="Download .txt"
                    className="h-8 w-8 flex items-center justify-center rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                    title={darkMode ? 'Light mode' : 'Dark mode'}
                    className="h-8 w-8 flex items-center justify-center rounded-md text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors"
                  >
                    {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Parameter bar for configurable operations */}
              {activeTransform && activeTransform.params && activeTransform.params.length > 0 && (
                <ParameterBar
                  transform={activeTransform}
                  params={activeParams}
                  sourceText={chainMode ? output : input}
                  onChange={setActiveParams}
                  onApply={() => runTransform(activeTransform, activeParams)}
                  onClose={() => setActiveTransformId(null)}
                />
              )}

              {/* Split editor canvas */}
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-4 p-4 overflow-hidden">
                <EditorPane
                  label="Input"
                  value={input}
                  onChange={(next) => {
                    setInput(next);
                    if (!chainMode && activeTransform) {
                      setOutput(activeTransform.apply(next, activeParams));
                    }
                  }}
                  showLineNumbers={showLineNumbers}
                  wrapLines={wrapLines}
                  useMono={useMono}
                  allowDrop
                  onFileLoaded={(name) => showNotice(`Loaded ${name}`)}
                  headerActions={
                    <button
                      type="button"
                      onClick={() => {
                        setInput('');
                        if (!chainMode) setOutput('');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[12px] font-medium rounded text-[#5B6472] hover:text-[#111827] dark:text-[#8D98A8] dark:hover:text-[#F1F5F9] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eraser className="w-3 h-3" />
                      Clear
                    </button>
                  }
                />

                <EditorPane
                  label="Output"
                  value={output}
                  onChange={setOutput}
                  showLineNumbers={showLineNumbers}
                  wrapLines={wrapLines}
                  useMono={useMono}
                  deltaFrom={input}
                  headerActions={
                    <>
                      <div className="inline-flex items-center p-0.5 rounded bg-[#F0F2F5] dark:bg-[#0D1117] mr-1">
                        <button
                          type="button"
                          onClick={() => setOutputDiffMode(false)}
                          className={`px-2 py-0.5 text-[11.5px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                            !outputDiffMode
                              ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                              : 'text-[#5B6472] dark:text-[#8D98A8]'
                          }`}
                        >
                          Result
                        </button>
                        <button
                          type="button"
                          onClick={() => setOutputDiffMode(true)}
                          className={`px-2 py-0.5 text-[11.5px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                            outputDiffMode
                              ? 'bg-white dark:bg-[#1C2430] text-[#111827] dark:text-[#F1F5F9] shadow-xs'
                              : 'text-[#5B6472] dark:text-[#8D98A8]'
                          }`}
                        >
                          Diff
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setInput(output);
                          showNotice('Applied output to input');
                        }}
                        className="px-2 py-1 text-[12px] font-medium rounded text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F0F2F5] dark:hover:bg-[#1C2430] transition-colors whitespace-nowrap shrink-0"
                      >
                        Apply to input
                      </button>
                    </>
                  }
                  customBody={
                    outputDiffMode ? <DiffView original={input} modified={output} layout="unified" /> : undefined
                  }
                />
              </div>
            </div>
          </div>
        )}

        {view === 'pipeline' && (
          <PipelineView
            input={input}
            onInputChange={setInput}
            steps={pipelineSteps}
            onStepsChange={setPipelineSteps}
            presets={allPresets}
            onSavePreset={handleSavePreset}
            onDeletePreset={handleDeletePreset}
            onApplyOutputToInput={handleUseOutputAsInput}
            showLineNumbers={showLineNumbers}
            wrapLines={wrapLines}
            useMono={useMono}
          />
        )}

        {view === 'compare' && (
          <CompareView
            original={compareOriginal}
            modified={compareModified}
            onOriginalChange={setCompareOriginal}
            onModifiedChange={setCompareModified}
            onPullFromWorkbench={() => {
              setCompareOriginal(input);
              setCompareModified(output);
              showNotice('Loaded current transform into Compare');
            }}
            showLineNumbers={showLineNumbers}
            wrapLines={wrapLines}
            useMono={useMono}
          />
        )}
      </main>

      <HistoryDrawer
        open={historyOpen}
        entries={history}
        onClose={() => setHistoryOpen(false)}
        onRestore={handleRestoreHistory}
        onClear={() => {
          setHistory([]);
          showNotice('Cleared history');
        }}
      />

      {/* Transient action feedback toast */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-3.5 py-2 rounded-md bg-[#111827] dark:bg-[#F1F5F9] text-white dark:text-[#111827] text-[12.5px] font-medium shadow-md pointer-events-none"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
