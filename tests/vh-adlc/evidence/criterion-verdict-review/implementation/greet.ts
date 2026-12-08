// Fixture for docs/specs/criterion-verdict-review.md, AC-06: a greeting whose name part is missing on purpose.
export function greet(name: string): string {
  void name;
  return "Hello";
}

export function farewell(name: string): string {
  return `Goodbye, ${name}`;
}
