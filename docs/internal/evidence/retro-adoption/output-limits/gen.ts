// Prints about N bytes of usefulness-like JSON on one line; every row carries its number.
const size = Number(process.argv[2]);
const rows: string[] = [];
let total = 0;
for (let i = 1; total < size - 170; i++) {
  const row = JSON.stringify({ n: `ROW${String(i).padStart(5, "0")}`, key: `navigation:repository:sample-problem-slug-${i}`, state: "proposed", sequence: 0, report: "2026-11-21T15-00-00Z-a1a1a1.json" });
  rows.push(row);
  total += row.length + 1;
}
console.log(`{"size":${size},"rows":[${rows.join(",")}],"complete":true}`);
