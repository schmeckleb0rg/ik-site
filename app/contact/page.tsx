import Link from "next/link";

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <nav className="sticky top-0 z-40 bg-[#1a2035]/95 backdrop-blur-xl text-white shadow-lg border-b border-white/10">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="font-bold text-lg tracking-tight"
            style={{ fontFamily: "var(--font-cormorant), serif", fontStyle: "italic", color: "#c9933a" }}
          >
            Ian Korer
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/work" className="px-3 py-1.5 rounded-md text-sm font-medium text-white/60 hover:bg-white/10 hover:text-white transition-colors">
              Work
            </Link>
            <Link href="/contact" className="px-3 py-1.5 rounded-md text-sm font-medium bg-white/10 text-white transition-colors">
              Contact
            </Link>
            <Link href="/login" className="ml-2 px-4 py-1.5 rounded-md text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 transition-colors">
              Portal →
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto px-5 py-16">
        <div className="mb-12">
          <p className="text-sm font-medium text-[#c9933a] tracking-widest uppercase mb-3">Get in Touch</p>
          <h1
            className="text-5xl font-bold text-slate-800 mb-4"
            style={{ fontFamily: "var(--font-cormorant), serif" }}
          >
            Contact
          </h1>
          <p className="text-lg text-slate-500 max-w-md">
            Open to new opportunities, collaborations, and conversations.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 max-w-2xl">
          <a
            href="mailto:ian@iankorer.com"
            className="glass-card p-6 flex items-start gap-4 hover:scale-[1.02] transition-transform"
          >
            <div className="w-10 h-10 rounded-full bg-[#1a2035] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-[#c9933a]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Email</div>
              <div className="font-semibold text-[#1a2035] text-sm">ian@iankorer.com</div>
            </div>
          </a>

          <div className="glass-card p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-[#1a2035] flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-[#c9933a]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Location</div>
              <div className="font-semibold text-slate-800 text-sm">Chicago, IL</div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Ian Korer
      </footer>
    </div>
  );
}
