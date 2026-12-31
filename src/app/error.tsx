"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="shell message-page">
      <h1>This page did not load</h1>
      <p>Nothing was sent or changed. Try again, or sign in again if the problem continues.</p>
      <button className="btn primary" onClick={reset}>Try again</button>
    </main>
  );
}
