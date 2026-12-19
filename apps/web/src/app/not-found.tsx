import Link from 'next/link';

/** Catches paths outside the locale tree (unknown locale, stray files). */
export default function RootNotFound() {
  return (
    <html lang="fa" dir="rtl">
      <body
        style={{
          fontFamily: 'system-ui, sans-serif',
          background: '#00171f',
          color: '#e6edf3',
          display: 'grid',
          placeItems: 'center',
          minHeight: '100vh',
          margin: 0,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: '3rem', fontWeight: 800, margin: 0 }}>
            JOB<span style={{ color: '#89e14d' }}>1838</span>®
          </p>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>۴۰۴ — صفحه یافت نشد</h1>
          <Link href="/fa" style={{ color: '#89e14d' }}>
            بازگشت به خانه
          </Link>
        </div>
      </body>
    </html>
  );
}