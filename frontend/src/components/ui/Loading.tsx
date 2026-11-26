export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <p role="status" style={{ color: "var(--ink-muted)", padding: "48px 0", textAlign: "center" }}>
      {label}
    </p>
  );
}

export function LoadFailed({ onRetry }: { onRetry?: () => void }) {
  return (
    <p role="alert" style={{ color: "var(--alert-text)", padding: "48px 0", textAlign: "center" }}>
      Couldn't load this. Check that Accountable is running, then{" "}
      <button
        onClick={onRetry ?? (() => location.reload())}
        style={{ all: "unset", color: "var(--info-text)", cursor: "pointer", fontWeight: 600 }}
      >
        try again
      </button>
      .
    </p>
  );
}
