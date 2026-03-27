import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="noise-overlay min-h-screen bg-void text-text">
      <header className="sticky top-0 z-50 border-b border-border bg-void/80 px-6 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6">
          <Link to="/" className="font-display text-xl font-700">
            Clear<span className="text-gradient-cyan">Box</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-text-secondary md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-text">How it works</a>
            <a href="#why-it-matters" className="transition-colors hover:text-text">Why it matters</a>
            <a href="#pipeline" className="transition-colors hover:text-text">Pipeline</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/participant"
              className="rounded-xl border border-border px-4 py-2 text-sm font-mono text-text-secondary transition-colors hover:border-border-light hover:text-text"
            >
              Browse
            </Link>
            <Link to="/organizer" className="btn-glow px-5 py-2.5 text-sm">
              Launch
            </Link>
          </div>
        </div>
      </header>

      <section className="grid-bg relative overflow-hidden px-6 pb-20 pt-16 sm:pt-20">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-cyan/6 blur-[120px]" />
        <div className="pointer-events-none absolute right-[12%] top-[22%] h-[260px] w-[260px] rounded-full bg-emerald/6 blur-[100px]" />

        <div className="relative mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1.05fr),minmax(0,0.95fr)] lg:items-center">
          <div className="animate-fade-in-up">
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-border px-5 py-2 text-sm font-mono text-text-secondary">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald animate-pulse" />
              Live on Sui Testnet
            </div>

            <h1 className="font-display text-5xl font-800 leading-[1.04] tracking-tight sm:text-6xl md:text-7xl">
              Use the product
              <br />
              <span className="text-gradient-cyan">before</span> you scroll.
            </h1>

            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-text-secondary">
              ClearBox turns AI judging into something participants can inspect instead of trust.
              Prompts are hashed, scores are signed, and every result is anchored on-chain.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link to="/organizer" className="btn-glow text-center text-sm">
                Start as Organizer
              </Link>
              <Link
                to="/participant"
                className="rounded-2xl border border-border bg-surface/70 px-6 py-3.5 text-center text-sm font-mono text-text-secondary transition-all hover:border-border-light hover:text-text"
              >
                Enter Participant View
              </Link>
              <a
                href="#how-it-works"
                className="rounded-2xl px-2 py-3.5 text-sm font-mono text-text-tertiary transition-colors hover:text-text"
              >
                Learn the verification model
              </a>
            </div>

            <div className="mt-10 grid gap-3 sm:grid-cols-3">
              <HeroSignal
                eyebrow="Prompt"
                title="SHA-256 committed"
                body="Criteria are hashed before judging begins."
              />
              <HeroSignal
                eyebrow="Scores"
                title="Ed25519 signed"
                body="Each repo result is signed before submission."
              />
              <HeroSignal
                eyebrow="Viewers"
                title="No wallet required"
                body="Participants can inspect results without signing in."
              />
            </div>
          </div>

          <div className="animate-fade-in-up delay-200 space-y-4">
            <div className="glass-card p-5">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.24em] text-text-tertiary">
                    Get Started
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-700">
                    Choose a role now
                  </h2>
                </div>
                <div className="rounded-2xl border border-cyan/20 bg-cyan-glow px-3 py-2 text-xs font-mono text-cyan">
                  Above the fold
                </div>
              </div>

              <div className="grid gap-4">
                <RoleCard
                  to="/organizer"
                  accent="cyan"
                  title="Organizer"
                  description="Create competitions, commit judging criteria on-chain, add repos, and trigger scoring."
                  action="Connect wallet"
                  icon={(
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                />
                <RoleCard
                  to="/participant"
                  accent="emerald"
                  title="Participant"
                  description="Browse competitions, inspect leaderboards, and verify that each score is authentic."
                  action="Browse competitions"
                  icon={(
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35" strokeLinecap="round"/>
                    </svg>
                  )}
                />
              </div>
            </div>

            <div className="verify-glow glass-card p-6" style={{ borderColor: 'rgba(0, 229, 255, 0.14)' }}>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-mono uppercase tracking-[0.24em] text-cyan-dim">
                  Verification Preview
                </p>
                <span className="rounded-full bg-emerald-glow px-3 py-1 text-[11px] font-mono text-emerald">
                  Signed + on-chain
                </span>
              </div>

              <div className="space-y-4">
                <PreviewRow label="prompt_hash" value="a3f8c2...e91d" tone="emerald" />
                <PreviewRow label="model" value="gemini-3-flash" tone="text" />
                <PreviewRow label="signature" value="ed25519: verified" tone="cyan" />
                <PreviewRow label="result" value="72 / 100" tone="text" />
              </div>

              <div className="mt-6 rounded-2xl border border-border bg-void/70 p-4">
                <p className="text-xs font-mono text-text-tertiary">
                  You do not need to read the whole page to start. The story continues below; the product starts here.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="relative px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="mb-4 text-xs font-mono uppercase tracking-[0.28em] text-text-tertiary">
            How It Works
          </p>
          <h2 className="font-display text-3xl font-700 sm:text-4xl">
            Three layers of <span className="text-gradient-emerald">verification</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-text-secondary">
            ClearBox is designed so organizers can move fast without asking participants to blindly trust the output.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl gap-6 md:grid-cols-3">
          <InfoCard
            accent="cyan"
            title="Prompt integrity"
            body="The exact judging criteria are hashed before judging starts. If someone changes the prompt later, the hash will no longer match."
            icon={(
              <span className="font-display text-xl font-700 text-cyan">#</span>
            )}
          />
          <InfoCard
            accent="emerald"
            title="Score authenticity"
            body="Each repo result is signed by the isolated judging service, so the score payload can be checked independently."
            icon={(
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            )}
          />
          <InfoCard
            accent="amber"
            title="Tamper resistance"
            body="The Move contract verifies the signature before accepting any result. Invalid submissions are rejected on-chain."
            icon={(
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
            )}
          />
        </div>
      </section>

      <section id="why-it-matters" className="relative px-6 py-24">
        <div className="mx-auto grid max-w-5xl gap-16 md:grid-cols-2 md:items-center">
          <div className="animate-fade-in-up">
            <p className="mb-4 text-xs font-mono uppercase tracking-[0.24em] text-amber">
              The Problem
            </p>
            <h2 className="font-display text-3xl font-700 leading-tight sm:text-4xl">
              Most AI judging still feels like
              <br />
              <span className="text-gradient-amber">a black box</span>.
            </h2>
            <p className="mt-6 leading-relaxed text-text-secondary">
              Organizers can publish a leaderboard, but participants still have no way to know whether the rubric changed, the model was swapped, or the results were edited before release.
            </p>
            <p className="mt-4 leading-relaxed text-text-secondary">
              That makes the system fast, but not accountable.
            </p>
          </div>

          <div className="relative animate-fade-in-up delay-200">
            <div className="glass-card p-8">
              <div className="space-y-4">
                <PreviewRow label="criteria" value="hidden" tone="text-secondary" />
                <PreviewRow label="prompt" value="changed after deadline?" tone="amber" />
                <PreviewRow label="score" value="72 / 100" tone="text" />
                <PreviewRow label="proof" value="none" tone="rose" />
              </div>
            </div>
            <div className="absolute -right-4 -top-4 font-display text-4xl font-800 text-amber/20 animate-float">?</div>
            <div className="absolute -bottom-2 -left-4 font-display text-3xl font-800 text-amber/15" style={{ animation: 'float 4s ease-in-out 1s infinite' }}>?</div>
          </div>
        </div>
      </section>

      <section className="relative px-6 py-24">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan/3 blur-[100px]" />

        <div className="relative mx-auto grid max-w-5xl gap-16 md:grid-cols-2 md:items-center">
          <div className="order-2 md:order-1 animate-fade-in-up delay-100">
            <div className="verify-glow glass-card p-8" style={{ borderColor: 'rgba(0, 229, 255, 0.15)' }}>
              <div className="space-y-4">
                <PreviewRow label="criteria" value="Innovation, Complexity, Documentation" tone="text" />
                <PreviewRow label="prompt_hash" value="a3f8c2...e91d" tone="emerald" />
                <PreviewRow label="model" value="gemini-3-flash" tone="text" />
                <PreviewRow label="signature" value="ed25519 verified" tone="emerald" />
                <PreviewRow label="on_chain" value="Sui Testnet object + tx" tone="cyan" />
              </div>
            </div>
          </div>

          <div className="order-1 md:order-2 animate-fade-in-up">
            <p className="mb-4 text-xs font-mono uppercase tracking-[0.24em] text-cyan">
              The Solution
            </p>
            <h2 className="font-display text-3xl font-700 leading-tight sm:text-4xl">
              ClearBox makes the judging trail
              <br />
              <span className="text-gradient-cyan">inspectable by default</span>.
            </h2>
            <p className="mt-6 leading-relaxed text-text-secondary">
              The prompt hash, public key, signed payload, and transaction metadata all line up around the same result. The point is not just to score projects, but to make the scoring path observable.
            </p>
            <p className="mt-4 leading-relaxed text-text-secondary">
              Organizers keep a fast workflow. Participants get something much closer to evidence.
            </p>
          </div>
        </div>
      </section>

      <section id="pipeline" className="relative px-6 py-24">
        <div className="mx-auto max-w-4xl">
          <div className="glass-card p-10">
            <p className="mb-8 text-center text-xs font-mono uppercase tracking-[0.24em] text-text-tertiary">
              The Judging Pipeline
            </p>
            <div className="flex flex-col gap-0">
              {[
                { step: '01', label: 'Organizer commits criteria', detail: 'Prompt hash and judging model are created on-chain through the wallet flow.', color: 'cyan' },
                { step: '02', label: 'Repos are added', detail: 'GitHub repository URLs are attached to the competition before judging starts.', color: 'cyan' },
                { step: '03', label: 'README is fetched and scored', detail: 'The isolated service reads project docs, asks Gemini for structured scoring, and signs the result.', color: 'amber' },
                { step: '04', label: 'Result is verified on-chain', detail: 'The Move contract checks the signature before accepting any submission object.', color: 'emerald' },
                { step: '05', label: 'Anyone can inspect the outcome', detail: 'Participants can open the leaderboard, view verification data, and follow the chain links.', color: 'emerald' },
              ].map((item, i) => (
                <div key={item.step} className="flex items-start gap-6">
                  <div className="flex flex-col items-center">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-mono font-600 ${
                      item.color === 'cyan' ? 'border-cyan/30 bg-cyan-glow text-cyan' :
                      item.color === 'amber' ? 'border-amber/30 bg-amber-glow text-amber' :
                      'border-emerald/30 bg-emerald-glow text-emerald'
                    }`}>
                      {item.step}
                    </div>
                    {i < 4 && <div className="h-10 w-px bg-border" />}
                  </div>

                  <div className="pb-6">
                    <p className="font-display font-600 text-text">{item.label}</p>
                    <p className="mt-1 text-sm text-text-secondary">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 pb-24 pt-6">
        <div className="mx-auto max-w-5xl">
          <div className="glass-card flex flex-col gap-6 p-8 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.24em] text-text-tertiary">
                Ready to try it
              </p>
              <h2 className="mt-3 font-display text-3xl font-700">
                Start from the role that matches you.
              </h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to="/organizer" className="btn-glow text-center text-sm">
                Organizer
              </Link>
              <Link
                to="/participant"
                className="rounded-2xl border border-border bg-surface/70 px-6 py-3.5 text-center text-sm font-mono text-text-secondary transition-all hover:border-border-light hover:text-text"
              >
                Participant
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 text-center">
          <p className="font-display text-lg font-700">
            Clear<span className="text-gradient-cyan">Box</span>
          </p>
          <p className="max-w-md text-xs text-text-tertiary">
            Transparent AI judging with on-chain attestation. Built on Sui with a Nautilus-style TEE architecture.
          </p>
          <div className="flex items-center gap-6 text-xs text-text-tertiary">
            <span>Sui Move</span>
            <span className="text-border">|</span>
            <span>Ed25519</span>
            <span className="text-border">|</span>
            <span>Gemini AI</span>
            <span className="text-border">|</span>
            <span>Nautilus TEE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function RoleCard({
  to,
  accent,
  title,
  description,
  action,
  icon,
}: {
  to: string;
  accent: 'cyan' | 'emerald';
  title: string;
  description: string;
  action: string;
  icon: React.ReactNode;
}) {
  const accentClasses = accent === 'cyan'
    ? 'border-cyan/20 bg-cyan-glow text-cyan'
    : 'border-emerald/20 bg-emerald-glow text-emerald';

  const actionClasses = accent === 'cyan' ? 'text-cyan' : 'text-emerald';

  return (
    <Link to={to} className="group rounded-[20px] border border-border bg-void/70 p-5 transition-all hover:border-border-light hover:-translate-y-0.5">
      <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border ${accentClasses}`}>
        {icon}
      </div>
      <h3 className="font-display text-2xl font-700">{title}</h3>
      <p className="mt-3 leading-relaxed text-text-secondary">{description}</p>
      <span className={`mt-6 inline-flex items-center gap-2 text-sm font-mono transition-all group-hover:gap-3 ${actionClasses}`}>
        {action}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 8h10m0 0L9 4m4 4L9 12" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
    </Link>
  );
}

function HeroSignal({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface/60 p-4 backdrop-blur-sm">
      <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-text-tertiary">
        {eyebrow}
      </p>
      <p className="mt-2 font-display text-lg font-600 text-text">
        {title}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">
        {body}
      </p>
    </div>
  );
}

function InfoCard({
  accent,
  title,
  body,
  icon,
}: {
  accent: 'cyan' | 'emerald' | 'amber';
  title: string;
  body: string;
  icon: React.ReactNode;
}) {
  const tone = accent === 'cyan'
    ? 'bg-cyan-glow border-cyan/20'
    : accent === 'emerald'
    ? 'bg-emerald-glow border-emerald/20'
    : 'bg-amber-glow border-amber/20';

  return (
    <div className="glass-card p-8 text-center">
      <div className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border ${tone}`}>
        {icon}
      </div>
      <h3 className="mb-3 font-display text-lg font-600">{title}</h3>
      <p className="text-sm leading-relaxed text-text-secondary">{body}</p>
    </div>
  );
}

function PreviewRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'cyan' | 'emerald' | 'amber' | 'rose' | 'text' | 'text-secondary';
}) {
  const valueClass = tone === 'cyan'
    ? 'text-cyan'
    : tone === 'emerald'
    ? 'text-emerald'
    : tone === 'amber'
    ? 'text-amber'
    : tone === 'rose'
    ? 'text-rose'
    : tone === 'text-secondary'
    ? 'text-text-secondary'
    : 'text-text';

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="font-mono text-xs text-text-tertiary">{label}</span>
      <span className={`text-right font-mono text-xs ${valueClass}`}>{value}</span>
    </div>
  );
}
