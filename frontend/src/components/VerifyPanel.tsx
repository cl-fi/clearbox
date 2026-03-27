import { getSuiExplorerObjectUrl, getSuiExplorerTransactionUrl } from '../utils.js';

interface VerifyPanelProps {
  competitionId: string;
  submissionObjectId: string;
  txDigest: string;
  promptHash: string;
  enclavePubkey: string;
  signature: string;
  payloadJson: string;
}

export default function VerifyPanel({
  competitionId,
  submissionObjectId,
  txDigest,
  promptHash,
  enclavePubkey,
  signature,
  payloadJson,
}: VerifyPanelProps) {
  const txExplorerUrl = getSuiExplorerTransactionUrl(txDigest);
  const competitionExplorerUrl = getSuiExplorerObjectUrl(competitionId);
  const submissionExplorerUrl = getSuiExplorerObjectUrl(submissionObjectId);

  return (
    <div className="verify-glow mt-3 rounded-2xl border border-emerald/10 bg-surface/80 backdrop-blur-sm p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-glow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </div>
        <h4 className="font-display text-base font-600 text-emerald">On-Chain Verification</h4>
      </div>

      <div className="space-y-5">
        {/* Transaction */}
        <VerifyRow label="Transaction" color="cyan">
          <a href={txExplorerUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-cyan hover:underline underline-offset-4 break-all">
            {txDigest}
          </a>
        </VerifyRow>

        <VerifyRow label="Competition Object" color="cyan">
          <a href={competitionExplorerUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-cyan hover:underline underline-offset-4 break-all">
            {competitionId}
          </a>
        </VerifyRow>

        <VerifyRow label="Submission Object" color="cyan">
          <a href={submissionExplorerUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-cyan hover:underline underline-offset-4 break-all">
            {submissionObjectId}
          </a>
        </VerifyRow>

        {/* Prompt Hash */}
        <VerifyRow label="Prompt Hash (SHA-256)" color="emerald">
          <code className="font-mono text-xs text-emerald break-all">{promptHash}</code>
        </VerifyRow>

        {/* Public Key */}
        <VerifyRow label="Judging Service Public Key" color="amber">
          <code className="font-mono text-xs text-amber break-all">{enclavePubkey}</code>
        </VerifyRow>

        {/* Signature */}
        <VerifyRow label="Ed25519 Signature" color="cyan">
          <code className="font-mono text-xs text-cyan-dim break-all">{signature}</code>
        </VerifyRow>

        {/* Payload */}
        <details className="group">
          <summary className="cursor-pointer flex items-center gap-2 text-xs font-mono text-text-tertiary hover:text-text-secondary transition-colors">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"
              className="transition-transform group-open:rotate-90">
              <path d="M4 2l4 4-4 4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Signed Payload (JSON)
          </summary>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-void p-4 text-xs font-mono text-text-secondary leading-relaxed border border-border">
            {JSON.stringify(JSON.parse(payloadJson), null, 2)}
          </pre>
        </details>

        {/* Verification badge */}
        <div className="flex items-center gap-3 rounded-xl bg-emerald-glow/50 border border-emerald/15 px-4 py-3">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald text-void text-xs font-bold">
            &#10003;
          </div>
          <span className="text-sm font-body font-500 text-emerald">
            Signature verified on-chain by Move contract
          </span>
        </div>
      </div>
    </div>
  );
}

function VerifyRow({ label, color, children }: { label: string; color: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-void/50 border border-border p-4">
      <span className={`text-xs font-mono uppercase tracking-wider ${
        color === 'cyan' ? 'text-cyan-dim' :
        color === 'emerald' ? 'text-emerald-dim' :
        'text-amber-dim'
      }`}>
        {label}
      </span>
      <div className="mt-2">{children}</div>
    </div>
  );
}
