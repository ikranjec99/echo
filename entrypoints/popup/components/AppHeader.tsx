export function AppHeader({
  hasRules,
  onAddRule,
}: {
  hasRules: boolean;
  onAddRule: () => void;
}) {
  return (
    <header className="app-header">
      <div>
        <p className="eyebrow">HTTP request interceptor</p>
        <h1>Echo</h1>
      </div>

      {hasRules && (
        <button className="primary-button compact-button" onClick={onAddRule}>
          Add rule
        </button>
      )}
    </header>
  );
}
