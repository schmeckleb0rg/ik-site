"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Incorrect password. Please try again.");
      setLoading(false);
    } else {
      router.push("/portal");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f0f1f2]">
      <div className="bg-white/30 backdrop-blur-2xl rounded-2xl border border-white/50 shadow-2xl p-10 w-full max-w-sm">
        <div className="text-center mb-8">
          <div
            className="greeting-glow mb-2"
            style={{
              fontFamily: "var(--font-cormorant), serif",
              fontStyle: "italic",
              fontWeight: 600,
              color: "#c9933a",
              textShadow: "0 1px 3px rgba(201,147,58,0.25)",
              fontSize: "2rem",
              lineHeight: 1.2,
            }}
          >
            Welcome back, Ian
          </div>
          <p className="text-slate-500 text-sm mt-2">Private portal — authorized access only</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter portal password"
              required
              autoFocus
              className="w-full bg-white/40 border border-white/60 rounded-lg px-4 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#c9933a] backdrop-blur-sm"
            />
          </div>

          {error && (
            <p className="text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1a2035] hover:bg-[#252d4a] disabled:bg-[#1a2035]/50 text-white font-semibold rounded-lg px-4 py-2.5 transition-colors duration-300"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
