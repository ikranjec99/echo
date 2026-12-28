import type { HeaderOperation } from '../types/rules';

/**
 * Parses a `name: value` textarea into set operations. Header names are
 * lowercased so rule storage and display are consistent.
 */
export function parseSetHeaderOperations(value: string): HeaderOperation[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separatorIndex = line.indexOf(':');

      return {
        operation: 'set' as const,
        header: (separatorIndex === -1
          ? line
          : line.slice(0, separatorIndex)
        ).trim().toLowerCase(),
        value: separatorIndex === -1 ? '' : line.slice(separatorIndex + 1).trim(),
      };
    });
}

/**
 * Parses a newline or comma separated list of header names into remove
 * operations. Header names are lowercased.
 */
export function parseRemoveHeaderOperations(value: string): HeaderOperation[] {
  return value
    .split(/[\n,]/u)
    .map((header) => header.trim().toLowerCase())
    .filter(Boolean)
    .map((header) => ({ operation: 'remove' as const, header }));
}

export function formatSetHeaderOperations(
  operations: HeaderOperation[],
): string {
  return operations
    .filter(
      (operation): operation is Extract<HeaderOperation, { operation: 'set' }> =>
        operation.operation === 'set',
    )
    .map(({ header, value }) => `${header}: ${value}`)
    .join('\n');
}

export function formatRemoveHeaderOperations(
  operations: HeaderOperation[],
): string {
  return operations
    .filter(({ operation }) => operation === 'remove')
    .map(({ header }) => header)
    .join('\n');
}

/** Counts the set operations in a header operation list. */
export function countSetOperations(operations: HeaderOperation[]): number {
  return operations.filter(({ operation }) => operation === 'set').length;
}
