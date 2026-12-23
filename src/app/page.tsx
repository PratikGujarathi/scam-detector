import { ShieldCheckIcon } from "@/components/Icons";
import { ScamChecker } from "@/components/ScamChecker";

export default function Home() {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-600/25">
              <ShieldCheckIcon className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-slate-900">
                ScamCheck
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Message safety check
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Gemini API
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 text-center sm:mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Is that message a scam?
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base">
            Paste a suspicious text, email, or DM to inspect red flags, a risk
            score, and recommended next steps.
          </p>
        </div>

        <ScamChecker />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 bg-white/60">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-between gap-1 px-4 py-4 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
          <p>ScamCheck — Server-side analysis powered by Gemini.</p>
          <p>Results are guidance only, not a guarantee of safety or fraud.</p>
        </div>
      </footer>
    </div>
  );
}
