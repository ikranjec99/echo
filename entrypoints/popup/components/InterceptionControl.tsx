export function InterceptionControl({
  enabled,
  isLoading,
  onToggle,
}: {
  enabled: boolean;
  isLoading: boolean;
  onToggle: (enabled: boolean) => void;
}) {
  return (
    <section
      className={`interception-control ${enabled ? 'is-active' : 'is-paused'}`}
      aria-labelledby="interception-status"
    >
      <div>
        <p className="interception-label" id="interception-status">
          Echo is {enabled ? 'active' : 'paused'}
        </p>
        <p className="interception-description">
          {enabled
            ? 'Enabled rules are applied to browser requests.'
            : 'All rules are temporarily inactive.'}
        </p>
      </div>

      <label className="switch master-switch">
        <span className="sr-only">{enabled ? 'Pause' : 'Resume'} Echo</span>
        <input
          type="checkbox"
          checked={enabled}
          disabled={isLoading}
          onChange={(event) => onToggle(event.currentTarget.checked)}
        />
        <span className="switch-track" aria-hidden="true" />
      </label>
    </section>
  );
}
