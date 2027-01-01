import type { Step, Variable } from '../../api/attempts';

/** Looks in the running function first, then in the ones that called it. */
export function findVariable(step: Step, name: string): Variable | undefined {
  return step.stack.findLast((call) => name in call.variables)?.variables[name];
}

/** Writes a recorded value the way Python prints it. Sets, dicts and long values arrive as objects. */
export function formatValue(value: unknown): string {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'string') return `'${value}'`;
  if (Array.isArray(value)) return `[${value.map(formatValue).join(', ')}]`;
  if (typeof value === 'object') {
    if ('node' in value) return String(value.node);
    if ('text' in value) return String(value.text);
    if ('entries' in value && Array.isArray(value.entries)) {
      return `{${value.entries.map(([key, item]) => `${formatValue(key)}: ${formatValue(item)}`).join(', ')}}`;
    }
  }
  return String(value);
}
