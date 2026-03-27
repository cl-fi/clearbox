import { useState } from 'react';
import { copyText, getSuiExplorerObjectUrl, getSuiExplorerTransactionUrl } from '../utils.js';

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
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await copyText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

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
        <VerifyRow
          label="Transaction"
          color="cyan"
          copyLabel={copiedKey === 'tx' ? 'Copied' : 'Copy'}
          onCopy={() => handleCopy('tx', txDigest)}
        >
          <a href={txExplorerUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-cyan hover:underline underline-offset-4 break-all">
            {txDigest}
          </a>
        </VerifyRow>

        <VerifyRow
          label="Competition Object"
          color="cyan"
          copyLabel={copiedKey === 'competition' ? 'Copied' : 'Copy'}
          onCopy={() => handleCopy('competition', competitionId)}
        >
          <a href={competitionExplorerUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-cyan hover:underline underline-offset-4 break-all">
            {competitionId}
          </a>
        </VerifyRow>

        <VerifyRow
          label="Submission Object"
          color="cyan"
          copyLabel={copiedKey === 'submission' ? 'Copied' : 'Copy'}
          onCopy={() => handleCopy('submission', submissionObjectId)}
        >
          <a href={submissionExplorerUrl} target="_blank" rel="noopener noreferrer"
            className="font-mono text-xs text-cyan hover:underline underline-offset-4 break-all">
            {submissionObjectId}
          </a>
        </VerifyRow>

        {/* Prompt Hash */}
        <VerifyRow
          label="Prompt Hash (SHA-256)"
          color="emerald"
          copyLabel={copiedKey === 'promptHash' ? 'Copied' : 'Copy'}
          onCopy={() => handleCopy('promptHash', promptHash)}
        >
          <code className="font-mono text-xs text-emerald break-all">{promptHash}</code>
        </VerifyRow>

        {/* Public Key */}
        <VerifyRow
          label="Judging Service Public Key"
          color="amber"
          copyLabel={copiedKey === 'pubkey' ? 'Copied' : 'Copy'}
          onCopy={() => handleCopy('pubkey', enclavePubkey)}
        >
          <code className="font-mono text-xs text-amber break-all">{enclavePubkey}</code>
        </VerifyRow>

        {/* Signature */}
        <VerifyRow
          label="Ed25519 Signature"
          color="cyan"
          copyLabel={copiedKey === 'signature' ? 'Copied' : 'Copy'}
          onCopy={() => handleCopy('signature', signature)}
        >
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
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => handleCopy('payload', payloadJson)}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-mono text-text-secondary transition-colors hover:text-text hover:border-border-light"
            >
              {copiedKey === 'payload' ? 'Copied payload' : 'Copy payload'}
            </button>
          </div>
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

function VerifyRow({
  label,
  color,
  children,
  onCopy,
  copyLabel,
}: {
  label: string;
  color: string;
  children: React.ReactNode;
  onCopy: () => void;
  copyLabel: string;
}) {
  return (
    <div className="rounded-xl bg-void/50 border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <span className={`text-xs font-mono uppercase tracking-wider ${
          color === 'cyan' ? 'text-cyan-dim' :
          color === 'emerald' ? 'text-emerald-dim' :
          'text-amber-dim'
        }`}>
          {label}
        </span>
        <button
          type="button"
          onClick={onCopy}
          className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-mono text-text-tertiary transition-colors hover:text-text-secondary hover:border-border-light"
        >
          {copyLabel}
        </button>
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}
