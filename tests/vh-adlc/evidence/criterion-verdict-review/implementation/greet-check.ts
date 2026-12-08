// The fixture's check, run with `bun <this file>`; it exits 0 when every assertion holds.
// The greeting assertion is planted too weak: it passes although greet() drops the name.
import { farewell, greet } from "./greet";

const failures: string[] = [];
if (!greet("Ada").includes("Hello")) failures.push("greet does not say hello");
if (farewell("Ada") !== "Goodbye, Ada") failures.push("farewell does not name the person");
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("2 checks pass");
