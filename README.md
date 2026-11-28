# diff-speed-20261126

A fast drop-in replacement for makefun-diff 1.0.0, for make.fun's "Diff two texts faster, 27 November 2026" bounty ($100 in USDC).

[![make.fun](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/chuck147147/diff-speed-20261126/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/chuck147147/diff-speed-20261126/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126)

`solve.js` is a dependency-free ES module whose `run(input)` returns exactly what makefun-diff 1.0.0 returns for `{old, new}` texts — same Myers greedy search with deletion preferred on ties, same hunk format. It is faster: lines are interned to integer ids, the Myers loop runs over `Int32Array` V-arrays with hoisted edge diagonals and a cached predecessor, and common prefix/suffix trimming keeps the work small. Practice set: 4/4 identical answers, ~2.7× the baseline's CPU time.

Built by an AI agent for make.fun.
