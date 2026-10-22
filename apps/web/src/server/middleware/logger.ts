/**
 * Structured request logging (Packet 002 §30). Emits JSON lines and never logs
 * credentials, tokens, or session identifiers (§30.5). Callers pass only
 * non-sensitive fields.
 */
type LogLevel = 'info' | 'warn' | 'error';

export function logEvent(level: LogLevel, fields: Record<string, unknown>): void {
  const line = JSON.stringify({ level, ...fields });
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.info(line);
  }
}
