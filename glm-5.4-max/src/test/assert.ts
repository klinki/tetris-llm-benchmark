/**
 * Minimal assertions for the headless smoke tests: the first failed check
 * throws, which makes the test process exit with a non-zero status.
 */

let checks = 0;

function show(value: unknown): string {
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}

/** Fails unless the condition holds. */
export function check(condition: boolean, message: string): void {
  checks++;
  if (!condition) throw new Error(`${message} (check ${checks})`);
}

/** Fails unless actual and expected are the same value. */
export function equal<T>(actual: T, expected: T, message: string): void {
  check(Object.is(actual, expected), `${message}: expected ${show(expected)}, got ${show(actual)}`);
}

/** How many checks have passed so far. */
export function passedChecks(): number {
  return checks;
}
