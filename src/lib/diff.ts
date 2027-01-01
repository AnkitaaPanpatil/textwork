export type DiffKind = 'equal' | 'add' | 'remove';

export interface DiffLine {
  kind: DiffKind;
  text: string;
  oldNumber: number | null;
  newNumber: number | null;
}

export interface InlineToken {
  kind: DiffKind;
  value: string;
}

export interface SideBySideRow {
  left: DiffLine | null;
  right: DiffLine | null;
}

export interface DiffOptions {
  ignoreCase?: boolean;
  ignoreWhitespace?: boolean;
}

function normalizeForCompare(line: string, options?: DiffOptions): string {
  let result = line;
  if (options?.ignoreWhitespace) {
    result = result.replace(/\s+/g, ' ').trim();
  }
  if (options?.ignoreCase) {
    result = result.toLowerCase();
  }
  return result;
}

export function computeLineDiff(
  original: string,
  modified: string,
  options?: DiffOptions,
): { lines: DiffLine[]; added: number; removed: number; unchanged: number } {
  const a = original === '' ? [] : original.split('\n');
  const b = modified === '' ? [] : modified.split('\n');

  const n = a.length;
  const m = b.length;

  // Guard against huge inputs with a fast prefix/suffix trim + line-hash fallback
  const normA = a.map((l) => normalizeForCompare(l, options));
  const normB = b.map((l) => normalizeForCompare(l, options));

  let start = 0;
  while (start < n && start < m && normA[start] === normB[start]) {
    start += 1;
  }

  let endA = n;
  let endB = m;
  while (endA > start && endB > start && normA[endA - 1] === normB[endB - 1]) {
    endA -= 1;
    endB -= 1;
  }

  const midA = normA.slice(start, endA);
  const midB = normB.slice(start, endB);

  const midLines: DiffLine[] = [];

  if (midA.length * midB.length <= 250000) {
    const dp: Int32Array[] = Array.from({ length: midA.length + 1 }, () =>
      new Int32Array(midB.length + 1),
    );
    for (let i = midA.length - 1; i >= 0; i -= 1) {
      for (let j = midB.length - 1; j >= 0; j -= 1) {
        if (midA[i] === midB[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < midA.length && j < midB.length) {
      if (midA[i] === midB[j]) {
        midLines.push({
          kind: 'equal',
          text: b[start + j],
          oldNumber: start + i + 1,
          newNumber: start + j + 1,
        });
        i += 1;
        j += 1;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        midLines.push({
          kind: 'remove',
          text: a[start + i],
          oldNumber: start + i + 1,
          newNumber: null,
        });
        i += 1;
      } else {
        midLines.push({
          kind: 'add',
          text: b[start + j],
          oldNumber: null,
          newNumber: start + j + 1,
        });
        j += 1;
      }
    }
    while (i < midA.length) {
      midLines.push({
        kind: 'remove',
        text: a[start + i],
        oldNumber: start + i + 1,
        newNumber: null,
      });
      i += 1;
    }
    while (j < midB.length) {
      midLines.push({
        kind: 'add',
        text: b[start + j],
        oldNumber: null,
        newNumber: start + j + 1,
      });
      j += 1;
    }
  } else {
    for (let i = 0; i < midA.length; i += 1) {
      midLines.push({
        kind: 'remove',
        text: a[start + i],
        oldNumber: start + i + 1,
        newNumber: null,
      });
    }
    for (let j = 0; j < midB.length; j += 1) {
      midLines.push({
        kind: 'add',
        text: b[start + j],
        oldNumber: null,
        newNumber: start + j + 1,
      });
    }
  }

  const lines: DiffLine[] = [];
  for (let i = 0; i < start; i += 1) {
    lines.push({
      kind: 'equal',
      text: b[i],
      oldNumber: i + 1,
      newNumber: i + 1,
    });
  }
  lines.push(...midLines);
  for (let i = endA, j = endB; i < n && j < m; i += 1, j += 1) {
    lines.push({
      kind: 'equal',
      text: b[j],
      oldNumber: i + 1,
      newNumber: j + 1,
    });
  }

  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const line of lines) {
    if (line.kind === 'add') added += 1;
    else if (line.kind === 'remove') removed += 1;
    else unchanged += 1;
  }

  return { lines, added, removed, unchanged };
}

export function toSideBySideRows(lines: DiffLine[]): SideBySideRow[] {
  const rows: SideBySideRow[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.kind === 'equal') {
      rows.push({ left: line, right: line });
      i += 1;
    } else {
      const removes: DiffLine[] = [];
      const adds: DiffLine[] = [];
      while (i < lines.length && lines[i].kind === 'remove') {
        removes.push(lines[i]);
        i += 1;
      }
      while (i < lines.length && lines[i].kind === 'add') {
        adds.push(lines[i]);
        i += 1;
      }
      const maxLen = Math.max(removes.length, adds.length);
      for (let k = 0; k < maxLen; k += 1) {
        rows.push({
          left: removes[k] ?? null,
          right: adds[k] ?? null,
        });
      }
    }
  }
  return rows;
}

export function computeWordDiff(oldText: string, newText: string): {
  left: InlineToken[];
  right: InlineToken[];
} {
  const tokA = oldText.split(/(\s+)/);
  const tokB = newText.split(/(\s+)/);
  if (tokA.length * tokB.length > 25000) {
    return {
      left: [{ kind: 'remove', value: oldText }],
      right: [{ kind: 'add', value: newText }],
    };
  }

  const dp: Int32Array[] = Array.from({ length: tokA.length + 1 }, () =>
    new Int32Array(tokB.length + 1),
  );
  for (let i = tokA.length - 1; i >= 0; i -= 1) {
    for (let j = tokB.length - 1; j >= 0; j -= 1) {
      if (tokA[i] === tokB[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const left: InlineToken[] = [];
  const right: InlineToken[] = [];
  let i = 0;
  let j = 0;
  while (i < tokA.length && j < tokB.length) {
    if (tokA[i] === tokB[j]) {
      left.push({ kind: 'equal', value: tokA[i] });
      right.push({ kind: 'equal', value: tokB[j] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      left.push({ kind: 'remove', value: tokA[i] });
      i += 1;
    } else {
      right.push({ kind: 'add', value: tokB[j] });
      j += 1;
    }
  }
  while (i < tokA.length) {
    left.push({ kind: 'remove', value: tokA[i] });
    i += 1;
  }
  while (j < tokB.length) {
    right.push({ kind: 'add', value: tokB[j] });
    j += 1;
  }

  return { left, right };
}
