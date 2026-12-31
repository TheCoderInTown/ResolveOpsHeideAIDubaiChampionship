"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: form.get("username"),
        password: form.get("password"),
      }),
    });
    if (!response.ok) {
      setError("Those details were not accepted.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="login card">
      <p className="badge warn">SIMULATED DEMO</p>
      <h1>Resolve Ops Logistics</h1>
      <p className="muted">Sign in to the local demonstration. Use the values from your `.env` file.</p>
      <p className="muted">Each judge username that starts with `judge` opens a separate sandbox.</p>
      <form onSubmit={onSubmit}>
        <label className="field">
          Username
          <input name="username" defaultValue="heidi" />
        </label>
        <label className="field">
          Password
          <input name="password" type="password" />
        </label>
        {error ? <p className="badge bad">{error}</p> : null}
        <button className="btn" type="submit">Open workspace</button>
      </form>
    </main>
  );
}
