import { useRef } from 'react';

export function BackupActions({
  hasRules,
  onExport,
  onImport,
}: {
  hasRules: boolean;
  onExport: () => void;
  onImport: (file: File) => void;
}) {
  const importInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="backup-actions" aria-label="Rule backup actions">
      <button
        className="secondary-button backup-button"
        type="button"
        onClick={() => importInputRef.current?.click()}
      >
        Import rules
      </button>
      <button
        className="secondary-button backup-button"
        type="button"
        disabled={!hasRules}
        onClick={onExport}
      >
        Export rules
      </button>
      <input
        className="sr-only"
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';

          if (file) {
            onImport(file);
          }
        }}
      />
    </div>
  );
}
