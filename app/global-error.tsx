"use client";
import Link from "next/link";

export default function GlobalError({
  reset,
  retry,
}: {
  error: unknown;
  reset?: () => void;
  retry?: () => void;
}) {
  const onRetry = retry ?? reset;
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif" }}>
        <style>{`
          .ge-shell { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 2rem; text-align: center; background: #faf8f5; color: #211a13; }
          .ge-title { font-size: 1.75rem; font-weight: 700; margin: 0; }
          .ge-sub { color: #6b6259; margin-top: 0.75rem; line-height: 1.6; }
          .ge-actions { margin-top: 1.75rem; display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
          .ge-btn { padding: 0.65rem 1.4rem; border-radius: 0.5rem; border: 0; background: #b97a1e; color: #fff; font-weight: 600; cursor: pointer; font-size: 1rem; }
          .ge-link { padding: 0.65rem 1.4rem; border-radius: 0.5rem; border: 1px solid #d8d0c6; color: inherit; text-decoration: none; font-weight: 600; display: inline-block; }
          @media (prefers-color-scheme: dark) {
            .ge-shell { background: #171410; color: #f3ede6; }
            .ge-sub { color: #a89d90; }
            .ge-link { border-color: #3d362e; }
          }
        `}</style>
        <main className="ge-shell">
          <div>
            <p style={{ fontSize: "2.5rem", fontWeight: 800, margin: "0 0 0.75rem", color: "#b97a1e", lineHeight: 1 }} aria-hidden>
              !
            </p>
            <h1 className="ge-title">Something went wrong · حدث خطأ</h1>
            <p className="ge-sub">
              Please try again. If the problem persists, return to the home page.
              <br />
              حاول مجددًا. إن استمرت المشكلة، عودة إلى الصفحة الرئيسية.
            </p>
            <div className="ge-actions">
              {onRetry ? (
                <button type="button" className="ge-btn" onClick={onRetry}>
                  Retry · إعادة المحاولة
                </button>
              ) : null}
              <Link className="ge-link" href="/en">
                Home · الرئيسية
              </Link>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
