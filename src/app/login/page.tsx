import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Brand } from "@/components/Brand";
import { LoginForm } from "@/components/LoginForm";
import { requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await requireSession()) redirect("/");
  return (
    <main className="login">
      <section className="login-story">
        <Brand />
        <div>
          <h1>When a route breaks, approve a recovery.</h1>
          <p className="lead">Resolve Ops Logistics finds your affected shipments, compares the routes that still work and drafts the messages. You decide what happens next.</p>
        </div>
        <p className="small">Create AI Agents Championship demonstration</p>
      </section>
      <section className="login-form">
        <h2>Sign in</h2>
        <p className="muted">All shipments, quotes and documents are simulated.</p>
        <LoginForm />
      </section>
    </main>
  );
}
