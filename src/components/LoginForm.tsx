"use client";

import { FormEvent, useState } from "react";
import { appUrl } from "@/lib/paths";
import { post } from "./api";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    const result = await post("api/login", { username: form.get("username"), password: form.get("password") });
    if (result.ok) {
      window.location.assign(appUrl("/"));
      return;
    }
    setError(result.error);
    setBusy(false);
  }

  // method="post" keeps the password out of the address bar if the page is used before scripts load.
  return (
    <form method="post" onSubmit={onSubmit}>
      <label className="field">
        Username
        <input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={40} required />
      </label>
      <label className="field">
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error ? <p className="notice bad" role="alert" style={{ marginTop: 0 }}>{error}</p> : null}
      <button className="btn primary large" type="submit" disabled={busy}>
        {busy ? <span className="spinner" aria-hidden="true" /> : null}
        Open workspace
      </button>
    </form>
  );
}
