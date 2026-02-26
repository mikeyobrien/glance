/**
 * Parse a human-readable duration string into seconds.
 * Supports: 30s, 15m, 2h, 7d, or plain number (treated as seconds).
 */
export function parseDuration(input: string): number {
  const match = input.match(/^(\d+)(s|m|h|d)?$/);
  if (!match) {
    throw new Error(`Invalid duration: "${input}". Use format like 30s, 15m, 2h, 7d, or a plain number of seconds.`);
  }

  const value = parseInt(match[1], 10);
  const unit = match[2] ?? "s";

  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };

  const seconds = value * multipliers[unit];

  if (seconds <= 0) {
    throw new Error("Duration must be positive");
  }

  return seconds;
}
