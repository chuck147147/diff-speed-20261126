// Integer Myers search with a packed flat trace. Positions denote the number of consumed old lines.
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
  trace[0] = 0; // Prefix trimming guarantees the initial snake is empty.
  let depth = 0, diagonal = 0;
  search: for (let d = 1; d <= n + m; d++) {
    const row = (d * (d + 1) / 2) | 0, prev = (d * (d - 1) / 2) | 0;
    if (row + d >= trace.length) {
      const grown = new Int32Array(trace.length * 2);
      grown.set(trace);
      trace = workspace = grown;
    }
    // The two outer diagonals have only one possible predecessor.
    let u = trace[prev];
    if (u !== -1 && u + d <= m) {
      while (aa[u] === bb[u + d]) { u++; }
      trace[row] = u;
      if (u === n && u + d === m) { depth = d; diagonal = -d; break search; }
    } else trace[row] = -1;
    let left = trace[prev];
    for (let j = 1, k = 2 - d; j < d; j++, k += 2) {
      const right = trace[prev + j];
      const del = left !== -1 && left < n ? left + 1 : -1;
      const ins = right !== -1 && right - k <= m ? right : -1;
      left = right;
      let u = del >= ins ? del : ins;
      if (u === -1) { trace[row + j] = -1; continue; }
      while (aa[u] === bb[u - k]) { u++; }
      trace[row + j] = u;
      if (u === n && u - k === m) { depth = d; diagonal = k; break search; }
    }
    u = trace[prev + d - 1];
    if (u !== -1 && u < n) {
      u++;
      while (aa[u] === bb[u - d]) { u++; }
      trace[row + d] = u;
      if (u === n && u - d === m) { depth = d; diagonal = d; break search; }
    } else trace[row + d] = -1;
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
    const left = k > -d ? trace[prev + (k + d) / 2 - 1] : -1;
    const right = k < d ? trace[prev + (k + d) / 2] : -1;
    const del = left !== -1 && left < n ? left + 1 : -1;
    const ins = right !== -1 && right - k <= m ? right : -1;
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
