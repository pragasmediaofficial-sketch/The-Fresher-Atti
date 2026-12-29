import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { siteContentQuery } from "@/lib/site-content";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "The Fresher Atti" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminPage,
});

type Access = "loading" | "signed-out" | "denied" | "admin";

function AdminPage() {
  const [access, setAccess] = useState<Access>("loading");
  const [deniedReason, setDeniedReason] = useState("");

  useEffect(() => {
    let alive = true;
    const check = async (signedIn: boolean, email?: string) => {
      if (!signedIn) return alive && setAccess("signed-out");
      // The database decides who may edit; this only chooses which screen to show.
      const { data, error } = await supabase.rpc("claim_admin_role");
      if (!alive) return;
      if (data === true) {
        setDeniedReason("");
        setAccess("admin");
        return;
      }
      if (error) {
        console.error("claim_admin_role failed:", error);
        setDeniedReason(
          "Database tables/functions aren't set up yet. Run supabase/setup.sql in your Supabase SQL Editor, then refresh.",
        );
      } else {
        setDeniedReason(
          email
            ? `This account (${email}) isn't in public.admin_emails or its email isn't confirmed yet.`
            : "This account isn't in public.admin_emails or its email isn't confirmed yet.",
        );
      }
      setAccess("denied");
    };
    void supabase.auth
      .getSession()
      .then(({ data }) => check(data.session !== null, data.session?.user.email));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      // Defer: calling the backend inside this callback can deadlock the auth client.
      setTimeout(() => void check(session !== null, session?.user.email), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (access === "loading")
    return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  if (access === "admin") return <Editor />;
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6">
        {access === "denied" ? (
          <div className="grid gap-4 text-center">
            <p className="font-medium">This account can't make changes here.</p>
            {deniedReason && <p className="text-sm text-muted-foreground">{deniedReason}</p>}
            <Button variant="outline" onClick={() => void supabase.auth.signOut()}>
              Log Out
            </Button>
          </div>
        ) : (
          <LoginForm />
        )}
        <Link
          to="/"
          className="mt-4 block text-center text-sm text-muted-foreground hover:text-primary"
        >
          Back to site
        </Link>
      </div>
    </div>
  );
}

function Editor() {
  const { data } = useQuery({ ...siteContentQuery, staleTime: 0 });
  if (!data) return <p className="p-10 text-center text-muted-foreground">Loading…</p>;
  return (
    <div>
      <div className="border-b border-border px-4 py-3 text-sm">
        <Link to="/" className="text-primary">
          ← View site
        </Link>
      </div>
      <AdminDashboard initial={data} />
    </div>
  );
}

function LoginForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setNote("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setNote("Those details didn't work. Please try again.");
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      setNote(
        error
          ? "Couldn't set that up. Use at least 6 characters and try again."
          : "Check your inbox and confirm your email, then sign in here.",
      );
      if (!error) setMode("in");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <h1 className="font-display text-3xl">{mode === "in" ? "Sign In" : "Set Up Access"}</h1>
      <label className="grid gap-1.5 text-sm font-medium">
        Email
        <Input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Password
        <Input
          name="password"
          type="password"
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          minLength={6}
          required
        />
      </label>
      {note && (
        <p role="status" className="text-sm text-muted-foreground">
          {note}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? "Please wait…" : mode === "in" ? "Sign In" : "Create Password"}
      </Button>
      <button
        type="button"
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        onClick={() => {
          setMode(mode === "in" ? "up" : "in");
          setNote("");
        }}
      >
        {mode === "in" ? "First time here? Create your password" : "Already set up? Sign in"}
      </button>
    </form>
  );
}
