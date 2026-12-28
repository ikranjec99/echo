import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import type { RuleActionType } from '../../types/rules';

/**
 * Checks whether the Chrome userScripts API is available, so the editor can
 * warn before saving a JavaScript injection rule that cannot run.
 * Returns null while the check is pending or not applicable.
 */
export function useUserScriptsAvailability(
  actionType: RuleActionType | null,
): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (actionType !== 'injectJavaScript') {
      setAvailable(null);
      return;
    }

    let active = true;

    async function checkUserScripts() {
      try {
        if (!browser.userScripts) {
          throw new Error('The userScripts API is unavailable.');
        }

        await browser.userScripts.getScripts();
        if (active) {
          setAvailable(true);
        }
      } catch {
        if (active) {
          setAvailable(false);
        }
      }
    }

    void checkUserScripts();

    return () => {
      active = false;
    };
  }, [actionType]);

  return available;
}
