import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="noise-overlay min-h-screen bg-void text-text">
      {/* ═══════ HERO ═══════ */}
      <section className="grid-bg relative flex min-h-screen flex-col items-center justify-center px-6">
        {/* Radial glow behind title */}
        <div className="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cyan/5 blur-[120px]" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          {/* Logo mark */}
          <div className="animate-fade-in mb-8 inline-flex items-center gap-3 rounded-full border border-border px-5 py-2 text-sm text-text-secondary font-mono">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald animate-pulse" />
            Built on Sui Testnet
          </div>

          {/* Main headline */}
          <h1 className="animate-fade-in-up font-display text-5xl font-800 leading-[1.1] tracking-tight sm:text-6xl md:text-7xl">
            The AI gave your project a{' '}
            <span className="text-gradient-cyan">72</span>.
            <br />
            <span className="text-text-secondary">But who scored the AI?</span>
          </h1>

          <p className="animate-fade-in-up delay-200 mx-auto mt-8 max-w-2xl text-lg text-text-secondary leading-relaxed font-body">
            More competitions use AI to judge submissions. But participants are left wondering:
            were the criteria really what they claimed? Could the organizer have tweaked the prompt after seeing results?
          </p>

          <p className="animate-fade-in-up delay-300 mx-auto mt-4 max-w-xl text-xl font-display font-600 text-text">
            ClearBox makes AI judging <span className="text-gradient-cyan">verifiable</span>.
          </p>

          {/* Scroll indicator */}
          <div className="animate-fade-in delay-700 mt-16">
            <div className="mx-auto flex flex-col items-center gap-2 text-text-tertiary">
              <span className="text-xs tracking-widest uppercase font-body">Scroll to explore</span>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="animate-bounce">
                <path d="M10 4v12m0 0l-4-4m4 4l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ THE PROBLEM ═══════ */}
      <section className="relative px-6 py-32">
        <div className="mx-auto max-w-5xl">
          <div className="animate-fade-in-up grid gap-16 md:grid-cols-2 md:items-center">
            {/* Left — the black box */}
            <div>
              <p className="text-xs font-mono tracking-widest uppercase text-amber mb-4">The Problem</p>
              <h2 className="font-display text-3xl font-700 leading-tight sm:text-4xl">
                AI judging is a
                <br />
                <span className="text-gradient-amber">black box</span>.
              </h2>
              <p className="mt-6 text-text-secondary leading-relaxed">
                Organizers define criteria behind closed doors. Models score in silence.
                Results appear with no audit trail. Participants must simply <em>trust</em> that the process was fair.
              </p>
              <p className="mt-4 text-text-secondary leading-relaxed">
                What if the prompt was changed after submissions closed? What if scores were edited before publishing? There is no way to know.
              </p>
            </div>

            {/* Right — visual metaphor */}
            <div className="relative">
              <div className="glass-card p-8">
                <div className="space-y-4">
                  {/* Redacted lines — the "black box" */}
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-text-tertiary">criteria:</span>
                    <div className="h-3 flex-1 rounded bg-text-tertiary/20" />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-text-tertiary">prompt:</span>
                    <div className="h-3 w-4/5 rounded bg-text-tertiary/20" />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-text-tertiary">model:</span>
                    <div className="h-3 w-1/2 rounded bg-text-tertiary/20" />
                  </div>
                  <div className="my-6 border-t border-border" />
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-text-tertiary">your_project.score</span>
                    <span className="font-display text-2xl font-700 text-amber">72</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-text-tertiary">verification</span>
                    <span className="font-mono text-xs text-rose">NONE</span>
                  </div>
                </div>
              </div>
              {/* Question marks floating around */}
              <div className="absolute -right-4 -top-4 font-display text-4xl font-800 text-amber/20 animate-float">?</div>
              <div className="absolute -bottom-2 -left-4 font-display text-3xl font-800 text-amber/15" style={{ animation: 'float 4s ease-in-out 1s infinite' }}>?</div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ THE SOLUTION ═══════ */}
      <section className="relative px-6 py-32">
        {/* Subtle glow */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-cyan/3 blur-[100px]" />

        <div className="relative mx-auto max-w-5xl">
          <div className="grid gap-16 md:grid-cols-2 md:items-center">
            {/* Left — the clear box */}
            <div className="order-2 md:order-1 relative">
              <div className="verify-glow glass-card p-8" style={{ borderColor: 'rgba(0, 229, 255, 0.15)' }}>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-cyan-dim">criteria:</span>
                    <span className="font-mono text-xs text-text">Innovation, Complexity, Design</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-cyan-dim">prompt_hash:</span>
                    <span className="font-mono text-xs text-emerald">a3f8c2...e91d</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-cyan-dim">model:</span>
                    <span className="font-mono text-xs text-text">gemini-3-flash</span>
                  </div>
                  <div className="my-6 border-t border-cyan/10" />
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-text">your_project.score</span>
                    <span className="font-display text-2xl font-700 text-gradient-cyan">72</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-text">signature</span>
                    <span className="font-mono text-xs text-emerald">Ed25519 VERIFIED</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-text">on_chain</span>
                    <span className="font-mono text-xs text-emerald">Sui Testnet TX</span>
                  </div>
                </div>
              </div>
              <div className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-emerald text-void text-sm font-bold font-mono shadow-lg shadow-emerald/20">
                &#10003;
              </div>
            </div>

            {/* Right — description */}
            <div className="order-1 md:order-2">
              <p className="text-xs font-mono tracking-widest uppercase text-cyan mb-4">The Solution</p>
              <h2 className="font-display text-3xl font-700 leading-tight sm:text-4xl">
                Every score is
                <br />
                <span className="text-gradient-cyan">cryptographically signed</span>
                <br />
                and on-chain.
              </h2>
              <p className="mt-6 text-text-secondary leading-relaxed">
                ClearBox records every judging result on the Sui blockchain.
                The prompt is hashed, scores are signed with Ed25519, and the Move smart contract
                <strong className="text-text"> rejects any result with an invalid signature</strong>.
              </p>
              <p className="mt-4 text-text-secondary leading-relaxed">
                Anyone can independently verify that the criteria weren't changed and the scores weren't tampered with. Zero trust required.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════ HOW IT WORKS ═══════ */}
      <section className="relative px-6 py-32">
        <div className="mx-auto max-w-4xl text-center">
          <p className="text-xs font-mono tracking-widest uppercase text-text-tertiary mb-4">How It Works</p>
          <h2 className="font-display text-3xl font-700 sm:text-4xl">
            Three layers of <span className="text-gradient-emerald">verification</span>
          </h2>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 md:grid-cols-3">
          {/* Step 1 */}
          <div className="glass-card p-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-glow border border-cyan/20">
              <span className="font-display text-xl font-700 text-cyan">#</span>
            </div>
            <h3 className="font-display text-lg font-600 mb-3">Prompt Integrity</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              SHA-256 hash of the judging prompt stored on-chain at creation time. Hash the published prompt yourself — it must match.
            </p>
          </div>

          {/* Step 2 */}
          <div className="glass-card p-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-glow border border-emerald/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <h3 className="font-display text-lg font-600 mb-3">Score Authenticity</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              Every score is Ed25519 signed by the judging service's ephemeral keypair — generated in a simulated TEE.
            </p>
          </div>

          {/* Step 3 */}
          <div className="glass-card p-8 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-glow border border-amber/20">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
            </div>
            <h3 className="font-display text-lg font-600 mb-3">Tamper-Proof</h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              The Move contract verifies the signature before accepting any result. Invalid signatures are rejected on-chain.
            </p>
          </div>
        </div>
      </section>

      {/* ═══════ FLOW DIAGRAM ═══════ */}
      <section className="relative px-6 py-24">
        <div className="mx-auto max-w-4xl">
          <div className="glass-card p-10">
            <p className="text-xs font-mono tracking-widest uppercase text-text-tertiary mb-8 text-center">The Judging Pipeline</p>
            <div className="flex flex-col gap-0">
              {/* Flow steps */}
              {[
                { step: '01', label: 'Organizer creates competition', detail: 'Criteria + model committed on-chain via Sui wallet', color: 'cyan' },
                { step: '02', label: 'Repos submitted for judging', detail: 'GitHub repositories added to the competition', color: 'cyan' },
                { step: '03', label: 'AI scores in isolated TEE', detail: 'Gemini reads READMEs, scores each criterion, signs with Ed25519', color: 'amber' },
                { step: '04', label: 'Results verified on-chain', detail: 'Move contract checks signature before storing — invalid = rejected', color: 'emerald' },
                { step: '05', label: 'Anyone can verify', detail: 'Public attestation: prompt hash, signature, and payload are all on-chain', color: 'emerald' },
              ].map((item, i) => (
                <div key={item.step} className="flex gap-6 items-start">
                  {/* Timeline dot + line */}
                  <div className="flex flex-col items-center">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-mono font-600 ${
                      item.color === 'cyan' ? 'border-cyan/30 bg-cyan-glow text-cyan' :
                      item.color === 'amber' ? 'border-amber/30 bg-amber-glow text-amber' :
                      'border-emerald/30 bg-emerald-glow text-emerald'
                    }`}>
                      {item.step}
                    </div>
                    {i < 4 && <div className="w-px h-10 bg-border" />}
                  </div>
                  {/* Content */}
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

      {/* ═══════ CHOOSE YOUR ROLE ═══════ */}
      <section className="relative px-6 py-32">
        <div className="mx-auto max-w-4xl text-center mb-16">
          <p className="text-xs font-mono tracking-widest uppercase text-text-tertiary mb-4">Get Started</p>
          <h2 className="font-display text-3xl font-700 sm:text-4xl">
            Choose your role
          </h2>
        </div>

        <div className="mx-auto grid max-w-3xl gap-6 md:grid-cols-2">
          {/* Organizer Card */}
          <Link
            to="/organizer"
            className="group glass-card relative overflow-hidden p-10 text-left"
          >
            {/* Glow on hover */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

            <div className="relative z-10">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-glow border border-cyan/20">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-cyan">
                  <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h3 className="font-display text-2xl font-700 mb-3">Organizer</h3>
              <p className="text-text-secondary leading-relaxed mb-6">
                Create competitions on-chain, define judging criteria, add GitHub repos, and trigger AI-powered scoring — all signed with your Sui wallet.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-mono text-cyan transition-all group-hover:gap-3">
                Connect Wallet
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 8h10m0 0L9 4m4 4L9 12" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </div>
          </Link>

          {/* Participant Card */}
          <Link
            to="/participant"
            className="group glass-card relative overflow-hidden p-10 text-left"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald/5 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

            <div className="relative z-10">
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-glow border border-emerald/20">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald">
                  <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35" strokeLinecap="round"/>
                </svg>
              </div>
              <h3 className="font-display text-2xl font-700 mb-3">Participant</h3>
              <p className="text-text-secondary leading-relaxed mb-6">
                Browse all competitions, view AI-generated scores, and verify that every result is cryptographically authentic — no wallet needed.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-mono text-emerald transition-all group-hover:gap-3">
                Browse Competitions
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 8h10m0 0L9 4m4 4L9 12" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ═══════ FOOTER ═══════ */}
      <footer className="border-t border-border px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 text-center">
          <p className="font-display text-lg font-700">
            Clear<span className="text-gradient-cyan">Box</span>
          </p>
          <p className="text-xs text-text-tertiary max-w-md">
            Transparent AI judging with on-chain attestation.
            Built on Sui with Nautilus TEE architecture.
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
