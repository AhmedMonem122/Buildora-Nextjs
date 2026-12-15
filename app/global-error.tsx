"use client";
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", margin: 0, padding: "2rem", textAlign: "center" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Something went wrong · حدث خطأ</h1>
          <p style={{ color: "#666", marginTop: "0.5rem" }}>Please try again. / حاول مجددًا.</p>
          <button type="button" onClick={reset} style={{ marginTop: "1.25rem", padding: "0.6rem 1.4rem", borderRadius: "0.5rem", border: 0, background: "#8a5a12", color: "#fff", cursor: "pointer" }}>
            Retry · إعادة المحاولة
          </button>
        </div>
      </body>
    </html>
  );
}
