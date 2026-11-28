// Integer Myers search with a packed flat trace. Positions denote the last consumed line.
// Reuse capacity across cases; every reachable cell is overwritten before use.
let workspace = new Int32Array(4096);
function middle(a, b, start, n, m) {
  if (!n) return m ? [[2, m]] : [];
  if (!m) return [[1, n]];
  // Distinct end guards make a failed integer comparison stop every snake.
  const aa = new Int32Array(n + 1), bb = new Int32Array(m + 1);
  aa.set(a.subarray(start, start + n));
  bb.set(b.subarray(start, start + m));
  bb[m] = -2147483648;
  let trace = workspace;
  trace[0] = -1; // Prefix trimming guarantees the initial snake is empty.
  let depth = 0, diagonal = 0;
  search: for (let d = 1; d <= n + m; d++) {
    const row = (d * (d + 1) / 2) | 0, prev = (d * (d - 1) / 2) | 0;
    if (row + d >= trace.length) {
      const grown = new Int32Array(trace.length * 2);
      grown.set(trace);
      trace = workspace = grown;
    }
    // The two outer diagonals have only one possible predecessor.
    let x = trace[prev];
    if (x !== -2 && x + d < m) {
      let y = x + d;
      while (aa[x + 1] === bb[y + 1]) { x++; y++; }
      trace[row] = x;
      if (x === n - 1 && y === m - 1) { depth = d; diagonal = -d; break search; }
    } else trace[row] = -2;
    let left = trace[prev];
    for (let j = 1, k = 2 - d; j < d; j++, k += 2) {
      const right = trace[prev + j];
      const del = left !== -2 && left + 1 < n ? left + 1 : -2;
      const ins = right !== -2 && right - k < m ? right : -2;
      left = right;
      let x = del >= ins ? del : ins;
      if (x === -2) { trace[row + j] = -2; continue; }
      let y = x - k;
      while (aa[x + 1] === bb[y + 1]) { x++; y++; }
      trace[row + j] = x;
      if (x === n - 1 && y === m - 1) { depth = d; diagonal = k; break search; }
    }
    x = trace[prev + d - 1];
    if (x !== -2 && x + 1 < n) {
      x++;
      let y = x - d;
      while (aa[x + 1] === bb[y + 1]) { x++; y++; }
      trace[row + d] = x;
      if (x === n - 1 && y === m - 1) { depth = d; diagonal = d; break search; }
    } else trace[row + d] = -2;
  }
  const backwards = [];
  const append = (kind, count) => {
    if (!count) return;
    const last = backwards[backwards.length - 1];
    if (last && last[0] === kind) last[1] += count;
    else backwards.push([kind, count]);
  };
  for (let d = depth, k = diagonal; d > 0; d--) {
    const prev = d * (d - 1) / 2;
    const left = k > -d ? trace[prev + (k + d) / 2 - 1] : -2;
    const right = k < d ? trace[prev + (k + d) / 2] : -2;
    const del = left !== -2 && left + 1 < n ? left + 1 : -2;
    const ins = right !== -2 && right - k < m ? right : -2;
    const removing = del >= ins;
    append(0, trace[d * (d + 1) / 2 + (k + d) / 2] - (removing ? del : ins));
    append(removing ? 1 : 2, 1);
    k += removing ? -1 : 1;
  }
  return backwards.reverse();
}

export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('Expected { old, new } with two string values');
  }
  const oldParts = input.old.split('\n'), newParts = input.new.split('\n');
  const oldBare = oldParts[oldParts.length - 1] !== '';
  const newBare = newParts[newParts.length - 1] !== '';
  const n = oldParts.length - (oldBare ? 0 : 1), m = newParts.length - (newBare ? 0 : 1);
  const header = (h, d, i) => `makefun-diff/1 old=${n} new=${m} hunks=${h} deleted=${d} inserted=${i}\n`;
  if (input.old === input.new) return header(0, 0, 0);
  const dictionary = new Map();
  let next = 1;
  function encode(parts, count, bare) {
    const ids = new Int32Array(count);
    for (let i = 0; i < count; i++) {
      let id = dictionary.get(parts[i]);
      if (id === undefined) { id = next++; dictionary.set(parts[i], id); }
      // Negative ids distinguish unterminated lines without sentinel collisions.
      ids[i] = bare && i === count - 1 ? -id : id;
    }
    return ids;
  }
  const a = encode(oldParts, n, oldBare), b = encode(newParts, m, newBare);
  let lead = 0, tail = 0;
  while (lead < n && lead < m && a[lead] === b[lead]) lead++;
  while (tail < n - lead && tail < m - lead && a[n - tail - 1] === b[m - tail - 1]) tail++;
  const runs = middle(a, b, lead, n - lead - tail, m - lead - tail);
  // Each change is [old start, new start, delete count, insert count].
  const changes = [];
  let o = lead, p = lead, deleted = 0, inserted = 0, active;
  for (const [kind, count] of runs) {
    if (kind === 0) { o += count; p += count; active = undefined; }
    else {
      if (!active) { active = [o, p, 0, 0]; changes.push(active); }
      if (kind === 1) { active[2] += count; o += count; deleted += count; }
      else { active[3] += count; p += count; inserted += count; }
    }
  }
  const output = [''];
  let h = 0;
  function lines(mark, parts, from, to, count, bare) {
    for (let i = from; i < to; i++) output.push(mark, parts[i], bare && i === count - 1 ? '\n%\n' : '\n');
  }
  for (let first = 0; first < changes.length;) {
    let end = first + 1;
    while (end < changes.length && changes[end][0] - changes[end - 1][0] - changes[end - 1][2] <= 6) end++;
    const f = changes[first], l = changes[end - 1];
    const before = Math.min(3, f[0]), after = Math.min(3, n - l[0] - l[2]);
    const os = f[0] - before, ns = f[1] - before;
    const oe = l[0] + l[2] + after, ne = l[1] + l[3] + after;
    output.push(`@ ${os + 1} ${oe - os} ${ns + 1} ${ne - ns}\n`);
    let cursor = os;
    for (let j = first; j < end; j++) {
      const [x, y, d, i] = changes[j];
      lines('=', oldParts, cursor, x, n, oldBare);
      lines('-', oldParts, x, x + d, n, oldBare);
      lines('+', newParts, y, y + i, m, newBare);
      cursor = x + d;
    }
    lines('=', oldParts, cursor, oe, n, oldBare);
    h++; first = end;
  }
  output[0] = header(h, deleted, inserted);
  return output.join('');
}
