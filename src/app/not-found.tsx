import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell message-page">
      <h1>Page not found</h1>
      <p>The address may be wrong, or the shipment may belong to an earlier demo session.</p>
      <Link className="btn primary" href="/">Back to dashboard</Link>
    </main>
  );
}
