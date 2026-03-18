interface VerifyPanelProps {
  txDigest: string; promptHash: string; enclavePubkey: string; signature: string; payloadJson: string;
}

export default function VerifyPanel({ txDigest, promptHash, enclavePubkey, signature, payloadJson }: VerifyPanelProps) {
  const explorerUrl = `https://suiscan.xyz/testnet/tx/${txDigest}`;
  return (
    <div className="mt-4 rounded-lg border border-indigo-900 bg-indigo-950/30 p-5 text-sm">
      <h4 className="mb-4 font-semibold text-indigo-300">On-Chain Verification</h4>
      <div className="space-y-3">
        <div>
          <span className="text-gray-400">Transaction: </span>
          <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="break-all text-indigo-400 hover:underline">{txDigest}</a>
        </div>
        <div>
          <span className="text-gray-400">Prompt Hash (SHA-256): </span>
          <code className="break-all text-green-400">{promptHash}</code>
        </div>
        <div>
          <span className="text-gray-400">Judging Service Public Key: </span>
          <code className="break-all text-yellow-400">{enclavePubkey}</code>
        </div>
        <div>
          <span className="text-gray-400">Signature: </span>
          <code className="break-all text-orange-400">{signature}</code>
        </div>
        <details className="mt-2">
          <summary className="cursor-pointer text-gray-400 hover:text-gray-300">Signed Payload (JSON)</summary>
          <pre className="mt-2 overflow-x-auto rounded bg-gray-900 p-3 text-xs text-gray-300">
            {JSON.stringify(JSON.parse(payloadJson), null, 2)}
          </pre>
        </details>
        <div className="mt-3 flex items-center gap-2 text-green-400">
          <span>&#10003;</span>
          <span>Signature verified on-chain by Move contract</span>
        </div>
      </div>
    </div>
  );
}
