import { useEffect, useState } from 'react';
import {
  parseRuleBackup,
  prepareRulesForImport,
  serializeRuleBackup,
} from '../../lib/rule-backup';
import type { InterceptorRule } from '../../types/rules';
import { rulesStore } from './rules-store';

export const MAX_IMPORT_FILE_BYTES = 5_000_000;

/**
 * Export/import state for the rule backup buttons. Messages auto-clear
 * after two seconds, matching the toast behavior of the original popup.
 */
export function useRuleBackup(
  rules: InterceptorRule[],
  saveRule: (rule: InterceptorRule) => Promise<void>,
) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!message) {
      return;
    }

    const timeout = window.setTimeout(() => setMessage(null), 2_000);

    return () => window.clearTimeout(timeout);
  }, [message]);

  function exportRules() {
    setMessage(null);
    setError(null);

    const contents = serializeRuleBackup(rules);
    const blobUrl = URL.createObjectURL(
      new Blob([contents], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);

    link.href = blobUrl;
    link.download = `echo-rules-${date}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
  }

  async function importRules(file: File) {
    setMessage(null);
    setError(null);

    try {
      if (file.size > MAX_IMPORT_FILE_BYTES) {
        throw new Error(`Rule backup files are limited to ${MAX_IMPORT_FILE_BYTES / 1_000_000} MB.`);
      }

      const importedRules = prepareRulesForImport(
        parseRuleBackup(await file.text()),
      );

      for (const rule of importedRules) {
        await saveRule(rule);

        if (rulesStore.getState().status === 'error') {
          throw new Error(
            rulesStore.getState().errorMessage ??
              'Could not save imported rules.',
          );
        }
      }

      setMessage(
        `Imported ${importedRules.length} ${importedRules.length === 1 ? 'rule' : 'rules'} as disabled copies.`,
      );
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : 'Could not import this backup.',
      );
    }
  }

  return { message, error, exportRules, importRules };
}
