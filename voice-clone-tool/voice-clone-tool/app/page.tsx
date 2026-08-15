"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (mode === "signup") {
      setError("সাইনআপ সফল — এখন লগইন করুন।");
      setMode("login");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="container" style={{ maxWidth: 420 }}>
      <h1 className="display" style={{ fontSize: "1.8rem", marginBottom: 4 }}>
        Voice Clone <span className="accent">Studio</span>
      </h1>
      <p className="mono" style={{ marginBottom: 32 }}>
        instant voice cloning · text to speech
      </p>

      <div className="card">
        <div className="tabs">
          <button
            className={`tab ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
            type="button"
          >
            লগইন
          </button>
          <button
            className={`tab ${mode === "signup" ? "active" : ""}`}
            onClick={() => setMode("signup")}
            type="button"
          >
            সাইনআপ
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label>ইমেইল</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label>পাসওয়ার্ড</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
          {error && <div className="error">{error}</div>}
          <button className="btn" type="submit" disabled={loading}>
            {loading ? "অপেক্ষা করুন..." : mode === "login" ? "লগইন" : "সাইনআপ"}
          </button>
        </form>
      </div>
    </div>
  );
}
