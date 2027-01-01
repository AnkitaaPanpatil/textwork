export type TransformCategory =
  | 'Case & Naming'
  | 'Whitespace & Lines'
  | 'Find & Filter'
  | 'Wrap & Format'
  | 'Encode & Escape'
  | 'Extract & Clean';

export interface ParamField {
  key: string;
  label: string;
  type: 'text' | 'boolean' | 'select';
  placeholder?: string;
  defaultValue: string | boolean;
  options?: { value: string; label: string }[];
}

export type TransformParams = Record<string, string | boolean>;

export interface TransformDefinition {
  id: string;
  name: string;
  category: TransformCategory;
  description: string;
  keywords: string[];
  params?: ParamField[];
  apply: (text: string, params?: TransformParams) => string;
}

export interface TextStats {
  chars: number;
  charsNoSpaces: number;
  words: number;
  lines: number;
  nonEmptyLines: number;
  bytes: number;
  readTimeMinutes: number;
}

export interface PipelineStep {
  id: string;
  transformId: string;
  enabled: boolean;
  params: TransformParams;
}

export interface PipelinePreset {
  id: string;
  name: string;
  description: string;
  steps: PipelineStep[];
  builtIn?: boolean;
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  input: string;
  output: string;
}

const SMALL_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 'in',
  'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet', 'via',
]);

function splitIntoWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function mapLines(text: string, fn: (line: string, index: number) => string): string {
  return text.split('\n').map(fn).join('\n');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64Utf8(str: string): string {
  const cleaned = str.trim();
  if (!cleaned) return '';
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function encodeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeHtmlEntities(str: string): string {
  const map: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
  };
  return str
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => map[m] ?? m)
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function getDefaultParams(def: TransformDefinition): TransformParams {
  const result: TransformParams = {};
  if (!def.params) return result;
  for (const field of def.params) {
    result[field.key] = field.defaultValue;
  }
  return result;
}

export const TRANSFORM_CATEGORIES: TransformCategory[] = [
  'Case & Naming',
  'Whitespace & Lines',
  'Find & Filter',
  'Wrap & Format',
  'Encode & Escape',
  'Extract & Clean',
];

export const TRANSFORMS: TransformDefinition[] = [
  // Case & Naming
  {
    id: 'uppercase',
    name: 'UPPERCASE',
    category: 'Case & Naming',
    description: 'Convert all characters to capital letters.',
    keywords: ['caps', 'upper', 'capital'],
    apply: (text) => text.toUpperCase(),
  },
  {
    id: 'lowercase',
    name: 'lowercase',
    category: 'Case & Naming',
    description: 'Convert all characters to lowercase letters.',
    keywords: ['lower', 'small'],
    apply: (text) => text.toLowerCase(),
  },
  {
    id: 'titlecase',
    name: 'Title Case',
    category: 'Case & Naming',
    description: 'Capitalize major words while keeping minor words lowercase.',
    keywords: ['headline', 'capitalize', 'title'],
    apply: (text) =>
      mapLines(text, (line) => {
        const tokens = line.split(/(\s+)/);
        let wordIndex = 0;
        const wordTotal = tokens.filter((t) => t.trim().length > 0).length;
        return tokens
          .map((token) => {
            if (!token.trim()) return token;
            const lower = token.toLowerCase();
            const isEdge = wordIndex === 0 || wordIndex === wordTotal - 1;
            wordIndex += 1;
            if (!isEdge && SMALL_WORDS.has(lower)) return lower;
            return lower.replace(/^([^a-zA-Z0-9]*)([a-zA-Z])/, (_, lead, ch) => lead + ch.toUpperCase());
          })
          .join('');
      }),
  },
  {
    id: 'sentencecase',
    name: 'Sentence case',
    category: 'Case & Naming',
    description: 'Capitalize the first letter of each sentence.',
    keywords: ['sentence', 'paragraph'],
    apply: (text) =>
      text
        .toLowerCase()
        .replace(/(^\s*|[.!?]\s+|\n\s*)([a-z])/g, (_, prefix, ch) => prefix + ch.toUpperCase()),
  },
  {
    id: 'camelcase',
    name: 'camelCase',
    category: 'Case & Naming',
    description: 'Convert each line into a camelCase identifier.',
    keywords: ['camel', 'variable', 'js', 'code'],
    apply: (text) =>
      mapLines(text, (line) => {
        if (!line.trim()) return '';
        const words = splitIntoWords(line);
        return words
          .map((w, i) => {
            const lower = w.toLowerCase();
            return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
          })
          .join('');
      }),
  },
  {
    id: 'pascalcase',
    name: 'PascalCase',
    category: 'Case & Naming',
    description: 'Convert each line into a PascalCase identifier.',
    keywords: ['pascal', 'class', 'component', 'code'],
    apply: (text) =>
      mapLines(text, (line) => {
        if (!line.trim()) return '';
        return splitIntoWords(line)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join('');
      }),
  },
  {
    id: 'snakecase',
    name: 'snake_case',
    category: 'Case & Naming',
    description: 'Convert each line into lowercase words joined by underscores.',
    keywords: ['snake', 'underscore', 'python', 'sql'],
    apply: (text) =>
      mapLines(text, (line) => {
        if (!line.trim()) return '';
        return splitIntoWords(line)
          .map((w) => w.toLowerCase().replace(/[^a-z0-9]+/g, ''))
          .filter(Boolean)
          .join('_');
      }),
  },
  {
    id: 'kebabcase',
    name: 'kebab-case',
    category: 'Case & Naming',
    description: 'Convert each line into lowercase words joined by hyphens.',
    keywords: ['kebab', 'dash', 'hyphen', 'css'],
    apply: (text) =>
      mapLines(text, (line) => {
        if (!line.trim()) return '';
        return splitIntoWords(line)
          .map((w) => w.toLowerCase().replace(/[^a-z0-9]+/g, ''))
          .filter(Boolean)
          .join('-');
      }),
  },
  {
    id: 'constantcase',
    name: 'CONSTANT_CASE',
    category: 'Case & Naming',
    description: 'Convert each line into uppercase words joined by underscores.',
    keywords: ['env', 'constant', 'macro', 'screaming'],
    apply: (text) =>
      mapLines(text, (line) => {
        if (!line.trim()) return '';
        return splitIntoWords(line)
          .map((w) => w.toUpperCase().replace(/[^A-Z0-9]+/g, ''))
          .filter(Boolean)
          .join('_');
      }),
  },
  {
    id: 'invertcase',
    name: 'Invert case',
    category: 'Case & Naming',
    description: 'Swap uppercase letters to lowercase and vice versa.',
    keywords: ['swap', 'toggle', 'invert'],
    apply: (text) =>
      Array.from(text)
        .map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
        .join(''),
  },

  // Whitespace & Lines
  {
    id: 'trim-lines',
    name: 'Trim line whitespace',
    category: 'Whitespace & Lines',
    description: 'Remove leading and trailing spaces from every line.',
    keywords: ['trim', 'strip', 'indent', 'spaces'],
    apply: (text) => mapLines(text, (line) => line.trim()),
  },
  {
    id: 'collapse-spaces',
    name: 'Collapse extra spaces',
    category: 'Whitespace & Lines',
    description: 'Replace repeated spaces or tabs inside lines with a single space.',
    keywords: ['whitespace', 'double', 'spaces', 'normalize'],
    apply: (text) => mapLines(text, (line) => line.replace(/[ \t]+/g, ' ').trim()),
  },
  {
    id: 'remove-empty-lines',
    name: 'Remove blank lines',
    category: 'Whitespace & Lines',
    description: 'Delete lines that are empty or contain only whitespace.',
    keywords: ['empty', 'blank', 'delete', 'compact'],
    apply: (text) =>
      text
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .join('\n'),
  },
  {
    id: 'collapse-blank-lines',
    name: 'Collapse blank lines',
    category: 'Whitespace & Lines',
    description: 'Reduce consecutive blank lines down to a single blank line.',
    keywords: ['paragraph', 'gap', 'spacing'],
    apply: (text) => text.replace(/(\r?\n[ \t]*){3,}/g, '\n\n'),
  },
  {
    id: 'join-lines',
    name: 'Join lines',
    category: 'Whitespace & Lines',
    description: 'Combine all non-empty lines using a custom delimiter.',
    keywords: ['merge', 'combine', 'comma', 'csv', 'single'],
    params: [
      {
        key: 'delimiter',
        label: 'Delimiter',
        type: 'text',
        placeholder: ', ',
        defaultValue: ', ',
      },
      {
        key: 'skipEmpty',
        label: 'Skip blank lines',
        type: 'boolean',
        defaultValue: true,
      },
    ],
    apply: (text, params) => {
      const delimiter = String(params?.delimiter ?? ', ');
      const skipEmpty = params?.skipEmpty !== false;
      const lines = text.split('\n').map((l) => l.trim());
      return (skipEmpty ? lines.filter(Boolean) : lines).join(delimiter);
    },
  },
  {
    id: 'split-lines',
    name: 'Split into lines',
    category: 'Whitespace & Lines',
    description: 'Break text into separate lines at each delimiter.',
    keywords: ['break', 'newline', 'explode', 'delimiter'],
    params: [
      {
        key: 'delimiter',
        label: 'Split on',
        type: 'text',
        placeholder: ',',
        defaultValue: ',',
      },
      {
        key: 'trim',
        label: 'Trim results',
        type: 'boolean',
        defaultValue: true,
      },
    ],
    apply: (text, params) => {
      const delimiter = String(params?.delimiter ?? ',');
      if (!delimiter) return text;
      const shouldTrim = params?.trim !== false;
      return text
        .split(delimiter)
        .map((part) => (shouldTrim ? part.trim() : part))
        .join('\n');
    },
  },
  {
    id: 'sort-asc',
    name: 'Sort lines A–Z',
    category: 'Whitespace & Lines',
    description: 'Sort all lines alphabetically in ascending natural order.',
    keywords: ['alphabetical', 'order', 'sort', 'ascending'],
    apply: (text) =>
      text
        .split('\n')
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
        .join('\n'),
  },
  {
    id: 'sort-desc',
    name: 'Sort lines Z–A',
    category: 'Whitespace & Lines',
    description: 'Sort all lines alphabetically in descending natural order.',
    keywords: ['reverse', 'order', 'sort', 'descending'],
    apply: (text) =>
      text
        .split('\n')
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }))
        .join('\n'),
  },
  {
    id: 'sort-length',
    name: 'Sort by line length',
    category: 'Whitespace & Lines',
    description: 'Order lines from shortest to longest.',
    keywords: ['length', 'short', 'long', 'size'],
    apply: (text) =>
      text
        .split('\n')
        .sort((a, b) => a.length - b.length || a.localeCompare(b))
        .join('\n'),
  },
  {
    id: 'reverse-lines',
    name: 'Reverse line order',
    category: 'Whitespace & Lines',
    description: 'Flip the sequence of lines from bottom to top.',
    keywords: ['flip', 'invert', 'order'],
    apply: (text) => text.split('\n').reverse().join('\n'),
  },
  {
    id: 'dedupe-lines',
    name: 'Deduplicate lines',
    category: 'Whitespace & Lines',
    description: 'Keep only the first occurrence of each line.',
    keywords: ['unique', 'duplicate', 'distinct', 'remove'],
    params: [
      {
        key: 'caseSensitive',
        label: 'Case sensitive',
        type: 'boolean',
        defaultValue: false,
      },
      {
        key: 'trimFirst',
        label: 'Ignore outer spaces',
        type: 'boolean',
        defaultValue: true,
      },
    ],
    apply: (text, params) => {
      const caseSensitive = Boolean(params?.caseSensitive);
      const trimFirst = params?.trimFirst !== false;
      const seen = new Set<string>();
      return text
        .split('\n')
        .filter((line) => {
          const normalized = trimFirst ? line.trim() : line;
          const key = caseSensitive ? normalized : normalized.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .join('\n');
    },
  },
  {
    id: 'number-lines',
    name: 'Number lines',
    category: 'Whitespace & Lines',
    description: 'Prefix each line with a sequential line number.',
    keywords: ['prefix', 'index', 'list', 'ordered'],
    apply: (text) => {
      const lines = text.split('\n');
      const width = String(lines.length).length;
      return lines
        .map((line, i) => `${String(i + 1).padStart(width, ' ')}. ${line}`)
        .join('\n');
    },
  },
  {
    id: 'remove-line-numbers',
    name: 'Remove line numbers',
    category: 'Whitespace & Lines',
    description: 'Strip leading numbering like "1. " or "02) " from each line.',
    keywords: ['strip', 'unnumber', 'prefix'],
    apply: (text) =>
      mapLines(text, (line) => line.replace(/^\s*\d+[.):\-\]]\s+/, '')),
  },

  // Find & Filter
  {
    id: 'find-replace',
    name: 'Find & replace',
    category: 'Find & Filter',
    description: 'Replace matching text or regular expressions across the input.',
    keywords: ['regex', 'substitute', 'search', 'swap'],
    params: [
      { key: 'find', label: 'Find', type: 'text', placeholder: 'Pattern or text', defaultValue: '' },
      { key: 'replace', label: 'Replace with', type: 'text', placeholder: 'Replacement text', defaultValue: '' },
      { key: 'useRegex', label: 'Regular expression', type: 'boolean', defaultValue: false },
      { key: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: false },
    ],
    apply: (text, params) => {
      const find = String(params?.find ?? '');
      const replace = String(params?.replace ?? '');
      const useRegex = Boolean(params?.useRegex);
      const caseSensitive = Boolean(params?.caseSensitive);
      if (!find) return text;
      const flags = caseSensitive ? 'gm' : 'gim';
      try {
        const pattern = useRegex ? new RegExp(find, flags) : new RegExp(escapeRegExp(find), flags);
        return text.replace(pattern, replace);
      } catch {
        return text;
      }
    },
  },
  {
    id: 'keep-matching',
    name: 'Keep matching lines',
    category: 'Find & Filter',
    description: 'Filter down to only lines containing a pattern.',
    keywords: ['grep', 'filter', 'include', 'search'],
    params: [
      { key: 'pattern', label: 'Match pattern', type: 'text', placeholder: 'Text or regex', defaultValue: '' },
      { key: 'useRegex', label: 'Regular expression', type: 'boolean', defaultValue: false },
      { key: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: false },
    ],
    apply: (text, params) => {
      const pattern = String(params?.pattern ?? '');
      if (!pattern) return text;
      const useRegex = Boolean(params?.useRegex);
      const caseSensitive = Boolean(params?.caseSensitive);
      try {
        const re = useRegex
          ? new RegExp(pattern, caseSensitive ? '' : 'i')
          : new RegExp(escapeRegExp(pattern), caseSensitive ? '' : 'i');
        return text
          .split('\n')
          .filter((line) => re.test(line))
          .join('\n');
      } catch {
        return text;
      }
    },
  },
  {
    id: 'remove-matching',
    name: 'Remove matching lines',
    category: 'Find & Filter',
    description: 'Delete every line matching a text string or regex.',
    keywords: ['exclude', 'filter', 'drop', 'delete'],
    params: [
      { key: 'pattern', label: 'Match pattern', type: 'text', placeholder: 'Text or regex', defaultValue: '' },
      { key: 'useRegex', label: 'Regular expression', type: 'boolean', defaultValue: false },
      { key: 'caseSensitive', label: 'Case sensitive', type: 'boolean', defaultValue: false },
    ],
    apply: (text, params) => {
      const pattern = String(params?.pattern ?? '');
      if (!pattern) return text;
      const useRegex = Boolean(params?.useRegex);
      const caseSensitive = Boolean(params?.caseSensitive);
      try {
        const re = useRegex
          ? new RegExp(pattern, caseSensitive ? '' : 'i')
          : new RegExp(escapeRegExp(pattern), caseSensitive ? '' : 'i');
        return text
          .split('\n')
          .filter((line) => !re.test(line))
          .join('\n');
      } catch {
        return text;
      }
    },
  },

  // Wrap & Format
  {
    id: 'wrap-lines',
    name: 'Wrap lines',
    category: 'Wrap & Format',
    description: 'Add a prefix and suffix around each non-empty line.',
    keywords: ['prefix', 'suffix', 'surround', 'quote', 'bullet'],
    params: [
      { key: 'prefix', label: 'Prefix', type: 'text', placeholder: '- ', defaultValue: '- ' },
      { key: 'suffix', label: 'Suffix', type: 'text', placeholder: '', defaultValue: '' },
      { key: 'skipEmpty', label: 'Skip blank lines', type: 'boolean', defaultValue: true },
    ],
    apply: (text, params) => {
      const prefix = String(params?.prefix ?? '');
      const suffix = String(params?.suffix ?? '');
      const skipEmpty = params?.skipEmpty !== false;
      return mapLines(text, (line) => {
        if (skipEmpty && !line.trim()) return line;
        return `${prefix}${line}${suffix}`;
      });
    },
  },
  {
    id: 'quote-double',
    name: 'Double-quote lines',
    category: 'Wrap & Format',
    description: 'Wrap every non-empty line in double quotes.',
    keywords: ['quotes', 'string', 'csv', 'wrap'],
    apply: (text) =>
      mapLines(text, (line) => {
        const trimmed = line.trim();
        return trimmed ? `"${trimmed.replace(/"/g, '\\"')}"` : '';
      }),
  },
  {
    id: 'quote-single',
    name: 'Single-quote lines',
    category: 'Wrap & Format',
    description: 'Wrap every non-empty line in single quotes.',
    keywords: ['quotes', 'sql', 'apostrophe', 'wrap'],
    apply: (text) =>
      mapLines(text, (line) => {
        const trimmed = line.trim();
        return trimmed ? `'${trimmed.replace(/'/g, "\\'")}'` : '';
      }),
  },
  {
    id: 'json-pretty',
    name: 'Pretty-print JSON',
    category: 'Wrap & Format',
    description: 'Format valid JSON with clean 2-space indentation.',
    keywords: ['format', 'beautify', 'indent', 'json'],
    apply: (text) => {
      try {
        return JSON.stringify(JSON.parse(text), null, 2);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid JSON input';
        return `JSON format error: ${message}\n\n${text}`;
      }
    },
  },
  {
    id: 'json-minify',
    name: 'Minify JSON',
    category: 'Wrap & Format',
    description: 'Compact valid JSON onto a single line.',
    keywords: ['compact', 'compress', 'json'],
    apply: (text) => {
      try {
        return JSON.stringify(JSON.parse(text));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid JSON input';
        return `JSON format error: ${message}\n\n${text}`;
      }
    },
  },
  {
    id: 'strip-html',
    name: 'Strip HTML tags',
    category: 'Wrap & Format',
    description: 'Remove HTML markup and decode basic entities.',
    keywords: ['html', 'xml', 'plain', 'tags'],
    apply: (text) => decodeHtmlEntities(text.replace(/<[^>]+>/g, '')),
  },
  {
    id: 'strip-markdown',
    name: 'Strip Markdown',
    category: 'Wrap & Format',
    description: 'Convert Markdown formatting to clean plain text.',
    keywords: ['md', 'plain', 'clean', 'formatting'],
    apply: (text) =>
      text
        .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[a-z]*\n?/gi, '').replace(/```/g, ''))
        .replace(/`([^`]+)`/g, '$1')
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^\s*>\s?/gm, '')
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')
        .replace(/~~(.*?)~~/g, '$1')
        .replace(/^\s*[-*+]\s+/gm, ''),
  },
  {
    id: 'align-columns',
    name: 'Align delimited columns',
    category: 'Wrap & Format',
    description: 'Pad CSV, TSV, or pipe-separated rows into neat aligned columns.',
    keywords: ['table', 'columns', 'pad', 'csv', 'tsv'],
    params: [
      {
        key: 'delimiter',
        label: 'Delimiter',
        type: 'select',
        defaultValue: ',',
        options: [
          { value: ',', label: 'Comma (,)' },
          { value: '\t', label: 'Tab' },
          { value: '|', label: 'Pipe (|)' },
          { value: ';', label: 'Semicolon (;)' },
        ],
      },
    ],
    apply: (text, params) => {
      const delimiter = String(params?.delimiter ?? ',');
      const rows = text
        .split('\n')
        .filter((r) => r.trim().length > 0)
        .map((row) => row.split(delimiter).map((cell) => cell.trim()));
      if (rows.length === 0) return '';
      const colCount = Math.max(...rows.map((r) => r.length));
      const widths = Array.from({ length: colCount }, (_, col) =>
        Math.max(...rows.map((r) => (r[col] ?? '').length)),
      );
      return rows
        .map((row) =>
          widths
            .map((w, col) => (row[col] ?? '').padEnd(w, ' '))
            .join('  |  '),
        )
        .join('\n');
    },
  },

  // Encode & Escape
  {
    id: 'slugify',
    name: 'URL slugify',
    category: 'Encode & Escape',
    description: 'Create clean, lowercase, hyphen-separated URL slugs.',
    keywords: ['url', 'slug', 'seo', 'path'],
    apply: (text) =>
      mapLines(text, (line) =>
        line
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/[\s_-]+/g, '-')
          .replace(/^-+|-+$/g, ''),
      ),
  },
  {
    id: 'url-encode',
    name: 'URL encode',
    category: 'Encode & Escape',
    description: 'Percent-encode text for safe use in URLs.',
    keywords: ['uri', 'percent', 'escape'],
    apply: (text) => encodeURIComponent(text),
  },
  {
    id: 'url-decode',
    name: 'URL decode',
    category: 'Encode & Escape',
    description: 'Decode percent-encoded URL characters.',
    keywords: ['uri', 'percent', 'unescape'],
    apply: (text) => {
      try {
        return decodeURIComponent(text);
      } catch {
        return text;
      }
    },
  },
  {
    id: 'base64-encode',
    name: 'Base64 encode',
    category: 'Encode & Escape',
    description: 'Encode UTF-8 text into a Base64 string.',
    keywords: ['b64', 'encode'],
    apply: (text) => {
      try {
        return toBase64Utf8(text);
      } catch {
        return text;
      }
    },
  },
  {
    id: 'base64-decode',
    name: 'Base64 decode',
    category: 'Encode & Escape',
    description: 'Decode a Base64 string back into UTF-8 text.',
    keywords: ['b64', 'decode'],
    apply: (text) => {
      try {
        return fromBase64Utf8(text);
      } catch {
        return 'Base64 decode error: Input is not valid Base64.';
      }
    },
  },
  {
    id: 'html-encode',
    name: 'Escape HTML entities',
    category: 'Encode & Escape',
    description: 'Convert <, >, &, quotes into HTML entities.',
    keywords: ['escape', 'html', 'entity'],
    apply: (text) => encodeHtmlEntities(text),
  },
  {
    id: 'html-decode',
    name: 'Unescape HTML entities',
    category: 'Encode & Escape',
    description: 'Decode HTML entities back to literal characters.',
    keywords: ['unescape', 'html', 'entity'],
    apply: (text) => decodeHtmlEntities(text),
  },
  {
    id: 'json-escape',
    name: 'Escape as JSON string',
    category: 'Encode & Escape',
    description: 'Escape newlines, quotes, and backslashes for JSON strings.',
    keywords: ['string', 'escape', 'serialize'],
    apply: (text) => JSON.stringify(text),
  },
  {
    id: 'json-unescape',
    name: 'Unescape JSON string',
    category: 'Encode & Escape',
    description: 'Parse a quoted JSON string back into raw text.',
    keywords: ['string', 'unescape', 'deserialize'],
    apply: (text) => {
      try {
        const trimmed = text.trim();
        const parsed = JSON.parse(trimmed.startsWith('"') ? trimmed : `"${trimmed}"`);
        return typeof parsed === 'string' ? parsed : text;
      } catch {
        return text;
      }
    },
  },
  {
    id: 'reverse-text',
    name: 'Reverse characters',
    category: 'Encode & Escape',
    description: 'Reverse the entire character sequence.',
    keywords: ['mirror', 'backward', 'flip'],
    apply: (text) => Array.from(text).reverse().join(''),
  },

  // Extract & Clean
  {
    id: 'extract-emails',
    name: 'Extract emails',
    category: 'Extract & Clean',
    description: 'Pull all unique email addresses, one per line.',
    keywords: ['email', 'address', 'contacts', 'parse'],
    apply: (text) => {
      const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
      return Array.from(new Set(matches.map((m) => m.toLowerCase()))).join('\n');
    },
  },
  {
    id: 'extract-urls',
    name: 'Extract URLs',
    category: 'Extract & Clean',
    description: 'Pull all unique HTTP and HTTPS links, one per line.',
    keywords: ['link', 'http', 'website', 'parse'],
    apply: (text) => {
      const matches = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]),;]+/g) ?? [];
      return Array.from(new Set(matches)).join('\n');
    },
  },
  {
    id: 'extract-numbers',
    name: 'Extract numbers',
    category: 'Extract & Clean',
    description: 'Pull all integers and decimal values, one per line.',
    keywords: ['digits', 'numeric', 'parse', 'values'],
    apply: (text) => {
      const matches = text.match(/-?\d+(?:\.\d+)?/g) ?? [];
      return matches.join('\n');
    },
  },
  {
    id: 'remove-punctuation',
    name: 'Remove punctuation',
    category: 'Extract & Clean',
    description: 'Strip punctuation symbols while keeping words and spaces.',
    keywords: ['symbols', 'clean', 'sanitize'],
    apply: (text) => text.replace(/[^\p{L}\p{N}\s]/gu, ''),
  },
  {
    id: 'remove-non-ascii',
    name: 'Remove non-ASCII',
    category: 'Extract & Clean',
    description: 'Keep only standard printable ASCII characters and newlines.',
    keywords: ['ascii', 'emoji', 'unicode', 'sanitize'],
    apply: (text) => text.replace(/[^\x09\x0A\x0D\x20-\x7E]/g, ''),
  },
  {
    id: 'normalize-diacritics',
    name: 'Strip accent marks',
    category: 'Extract & Clean',
    description: 'Convert accented characters like é, ñ, ü into plain ASCII.',
    keywords: ['diacritics', 'latin', 'accents', 'normalize'],
    apply: (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
  },
];

export const TRANSFORM_MAP = new Map<string, TransformDefinition>(
  TRANSFORMS.map((t) => [t.id, t]),
);

export function runPipeline(text: string, steps: PipelineStep[]): {
  finalText: string;
  stepResults: { stepId: string; chars: number; lines: number; deltaChars: number }[];
} {
  let current = text;
  const stepResults: { stepId: string; chars: number; lines: number; deltaChars: number }[] = [];

  for (const step of steps) {
    if (!step.enabled) continue;
    const def = TRANSFORM_MAP.get(step.transformId);
    if (!def) continue;
    const prevLen = current.length;
    current = def.apply(current, step.params);
    stepResults.push({
      stepId: step.id,
      chars: current.length,
      lines: current.length === 0 ? 0 : current.split('\n').length,
      deltaChars: current.length - prevLen,
    });
  }

  return { finalText: current, stepResults };
}

export function countRegexMatches(
  text: string,
  find: string,
  useRegex: boolean,
  caseSensitive: boolean,
): { count: number; error: string | null } {
  if (!find) return { count: 0, error: null };
  try {
    const flags = caseSensitive ? 'gm' : 'gim';
    const re = useRegex ? new RegExp(find, flags) : new RegExp(escapeRegExp(find), flags);
    const matches = text.match(re);
    return { count: matches ? matches.length : 0, error: null };
  } catch (err) {
    return {
      count: 0,
      error: err instanceof Error ? err.message : 'Invalid regular expression',
    };
  }
}

export function computeStats(text: string): TextStats {
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const linesArr = chars === 0 ? [] : text.split('\n');
  const lines = linesArr.length;
  const nonEmptyLines = linesArr.filter((l) => l.trim().length > 0).length;
  const bytes = new TextEncoder().encode(text).length;
  const readTimeMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 225));
  return {
    chars,
    charsNoSpaces,
    words,
    lines,
    nonEmptyLines,
    bytes,
    readTimeMinutes,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
