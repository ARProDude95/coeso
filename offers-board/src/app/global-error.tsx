"use client";

import { useEffect } from "react";

/**
 * The last line of defence: an error in the root layout itself still renders
 * something readable, and is logged rather than swallowed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[board] root error", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          background: "#25333a",
          color: "#ded7c6",
          fontFamily: "system-ui, sans-serif",
          padding: "6rem 1.5rem",
        }}
      >
        <main style={{ maxWidth: "40rem", margin: "0 auto" }}>
          <p style={{ letterSpacing: "0.3em", fontSize: "11px", textTransform: "uppercase", color: "#f2ecdd" }}>
            Coeso Offers Board
          </p>
          <h1 style={{ fontSize: "2rem", marginTop: "1rem" }}>
            The board could not start this page.
          </h1>
          <p style={{ opacity: 0.75, lineHeight: 1.6 }}>
            Try again. If it keeps happening, the deployment is unhealthy —
            check <code>/api/health</code>.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              padding: "0.6rem 1.2rem",
              borderRadius: "999px",
              border: "1px solid #56656d",
              background: "transparent",
              color: "#f2ecdd",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
