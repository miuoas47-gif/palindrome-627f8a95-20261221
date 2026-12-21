// Longest palindromic substring length, one answer per input line.
//
// The grader places a single case file in the input directory and reads
// the answers from the output directory under the matching name. Every
// character counts exactly as written: letter case, spaces and
// punctuation are all ordinary characters, and an empty line answers 0.
//
// Algorithm: Manacher's algorithm over the raw file bytes, in the
// two-radii form. odd[i] is the radius count of the longest odd-length
// palindrome centred at i (its length is 2*odd[i]-1); even[i] is the
// radius of the longest even-length palindrome centred in the gap
// before i (its length is 2*even[i]). Keeping the two parities apart
// needs no sentinel or separator characters, which matters here: the
// input may itself contain characters like ^, # and $ that textbook
// marker-based versions reserve. Each line is scanned in linear time,
// so a 5,000-character line of one repeated character — the worst case
// for expanding around every centre — costs the same as any other.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 10;

// Radius buffers, grown once to the longest line seen and then reused
// for every line of the case instead of allocating per line.
let odd = new Int32Array(0);
let even = new Int32Array(0);

function longestInLine(bytes: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n <= 1) return n;
  if (odd.length < n) {
    odd = new Int32Array(n);
    even = new Int32Array(n);
  }

  let best = 1;

  // Odd lengths. [left, right] is the palindrome reaching furthest
  // right so far; a centre inside it starts from its mirror's radius,
  // clipped at the boundary, instead of from scratch.
  let left = 0;
  let right = -1;
  for (let i = 0; i < n; i++) {
    let radius = i > right ? 1 : Math.min(odd[left + right - i], right - i + 1);
    while (
      i - radius >= 0 &&
      i + radius < n &&
      bytes[start + i - radius] === bytes[start + i + radius]
    ) {
      radius++;
    }
    odd[i] = radius;
    if (2 * radius - 1 > best) best = 2 * radius - 1;
    if (i + radius - 1 > right) {
      left = i - radius + 1;
      right = i + radius - 1;
    }
  }
  if (best === n) return best;

  // Even lengths, same idea with the centre in the gap before i, so
  // the mirror of i across the furthest-reaching palindrome is
  // left + right - i + 1.
  left = 0;
  right = -1;
  for (let i = 0; i < n; i++) {
    let radius = i > right ? 0 : Math.min(even[left + right - i + 1], right - i + 1);
    while (
      i - radius - 1 >= 0 &&
      i + radius < n &&
      bytes[start + i - radius - 1] === bytes[start + i + radius]
    ) {
      radius++;
    }
    even[i] = radius;
    if (2 * radius > best) best = 2 * radius;
    if (i + radius - 1 > right) {
      left = i - radius;
      right = i + radius - 1;
    }
  }
  return best;
}

function solve(data: Buffer): string {
  const answers: number[] = [];
  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === LF) {
      answers.push(longestInLine(data, lineStart, i));
      lineStart = i + 1;
    }
  }
  // A trailing piece with no LF is still a line; the empty piece after
  // a final LF is not, and empty lines inside the file keep their 0.
  if (lineStart < data.length) {
    answers.push(longestInLine(data, lineStart, data.length));
  }
  return answers.length === 0 ? "" : answers.join("\n") + "\n";
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outputDir, { recursive: true });
  for (const name of readdirSync(inputDir).sort()) {
    if (!name.endsWith(".in")) continue;
    const answers = solve(readFileSync(join(inputDir, name)));
    writeFileSync(join(outputDir, name.slice(0, -3) + ".out"), answers);
  }
}

main();
