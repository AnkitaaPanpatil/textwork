import type { PipelinePreset } from './transforms';

export interface SampleText {
  id: string;
  label: string;
  content: string;
}

export const SAMPLES: SampleText[] = [
  {
    id: 'notes',
    label: 'Editorial draft',
    content: `  quarterly product roadmap   notes  
  quarterly product roadmap   notes  

launch checklist for web app v2
review onboarding copy and pricing page
  audit mobile navigation spacing  
fix duplicate email notifications
write release announcement blog post

Contacts:
  Priya Nair <priya.nair@northwind.example>
  Daniel Cho <d.cho@northwind.example>
  priya.nair@northwind.example
  Reference: https://northwind.example/releases/v2`,
  },
  {
    id: 'csv',
    label: 'Tabular data',
    content: `Name,Department,Location,Seats
Maya Lin,Product Design,Seattle,12
Jonas Berg,Platform Engineering,Stockholm,28
Elena Ruiz,Customer Operations,Madrid,19
Tariq Hassan,Data Analytics,Toronto,9`,
  },
  {
    id: 'logs',
    label: 'Server logs',
    content: `[INFO] 2026-08-14 09:12:04 Request GET /api/v1/projects 200 18ms
[WARN] 2026-08-14 09:12:08 Slow query detected on projects_index 412ms
[ERROR] 2026-08-14 09:12:15 Failed webhook delivery to https://hooks.example.org/orders
[INFO] 2026-08-14 09:12:22 Retrying job queue batch #402
[ERROR] 2026-08-14 09:12:29 Timeout waiting for payment gateway response
[INFO] 2026-08-14 09:12:41 Request POST /api/v1/exports 201 94ms`,
  },
  {
    id: 'json',
    label: 'JSON payload',
    content: `{"project":"Textwork","active":true,"categories":["case","lines","encode","extract"],"limits":{"maxBatch":500,"timeoutMs":3000},"owner":{"name":"Claire Bennett","email":"claire@example.com"}}`,
  },
];

export const BUILT_IN_PRESETS: PipelinePreset[] = [
  {
    id: 'preset-clean-list',
    name: 'Clean & deduplicate list',
    description: 'Trims whitespace, drops blank lines, removes duplicates, and sorts A–Z.',
    builtIn: true,
    steps: [
      { id: 's1', transformId: 'trim-lines', enabled: true, params: {} },
      { id: 's2', transformId: 'collapse-spaces', enabled: true, params: {} },
      { id: 's3', transformId: 'remove-empty-lines', enabled: true, params: {} },
      { id: 's4', transformId: 'dedupe-lines', enabled: true, params: { caseSensitive: false, trimFirst: true } },
      { id: 's5', transformId: 'sort-asc', enabled: true, params: {} },
    ],
  },
  {
    id: 'preset-slug-list',
    name: 'Convert headings to URL slugs',
    description: 'Removes empty lines, generates clean ASCII slugs, and removes duplicates.',
    builtIn: true,
    steps: [
      { id: 's1', transformId: 'trim-lines', enabled: true, params: {} },
      { id: 's2', transformId: 'remove-empty-lines', enabled: true, params: {} },
      { id: 's3', transformId: 'slugify', enabled: true, params: {} },
      { id: 's4', transformId: 'dedupe-lines', enabled: true, params: { caseSensitive: true, trimFirst: true } },
    ],
  },
  {
    id: 'preset-extract-emails',
    name: 'Extract & sort emails',
    description: 'Pulls all email addresses from prose and formats them alphabetically.',
    builtIn: true,
    steps: [
      { id: 's1', transformId: 'extract-emails', enabled: true, params: {} },
      { id: 's2', transformId: 'sort-asc', enabled: true, params: {} },
    ],
  },
  {
    id: 'preset-errors-only',
    name: 'Isolate error log lines',
    description: 'Keeps only lines matching ERROR and prefixes each line with a number.',
    builtIn: true,
    steps: [
      { id: 's1', transformId: 'keep-matching', enabled: true, params: { pattern: 'ERROR', useRegex: false, caseSensitive: true } },
      { id: 's2', transformId: 'number-lines', enabled: true, params: {} },
    ],
  },
];
