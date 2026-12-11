"use client";

import { useEffect } from "react";

/**
 * The route-level error boundary. It shows the owner something honest instead
 * of a blank page, logs the error where the platform's logs collect it, and
 * offers a retry that does not need a manual reload.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[board] route error", error);
  }, [error]);

  return (
    <main className="mx-auto max-w-2xl px-5 py-24">
      <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-ember">
        Something broke
      </p>
      <h1 className="mt-4 font-display text-4xl">That page did not load.</h1>
      <p className="mt-3 text-sm leading-relaxed text-mute">
        The board hit an error while building this page. Nothing you submitted
        is lost — try again, and if it keeps happening check the deployment
        health endpoint at <code className="font-mono text-paper">/api/health</code>.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mute">
          Reference {error.digest}
        </p>
      ) : null}
      <button type="button" onClick={reset} className="btn btn-primary mt-6">
        Try again
      </button>
    </main>
  );
}
