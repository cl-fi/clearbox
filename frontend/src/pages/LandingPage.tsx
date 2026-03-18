// frontend/src/pages/LandingPage.tsx
import { Link } from 'react-router-dom';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="mx-auto max-w-5xl px-6">
        <div className="py-12 text-center">
          <h1 className="text-3xl font-bold text-gray-100">Transparent AI Judging</h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-gray-400">
            On-chain attestation for hackathon competitions. Cryptographically verified, no trust required.
          </p>
        </div>
        <div className="mx-auto flex max-w-xl gap-6">
          <Link
            to="/organizer"
            className="flex-1 rounded-lg border border-gray-700 bg-gray-900 p-7 transition hover:border-indigo-500"
          >
            <div className="mb-3 text-2xl">&#x2B21;</div>
            <h2 className="text-lg font-semibold text-gray-100">I'm an Organizer</h2>
            <p className="mt-2 text-sm text-gray-400">
              Create competitions, set judging criteria, and submit repos for AI-powered scoring with on-chain verification.
            </p>
            <p className="mt-4 text-xs text-indigo-400">Requires wallet connection &rarr;</p>
          </Link>
          <Link
            to="/participant"
            className="flex-1 rounded-lg border border-gray-700 bg-gray-900 p-7 transition hover:border-green-500"
          >
            <div className="mb-3 text-2xl">&#x1F441;</div>
            <h2 className="text-lg font-semibold text-gray-100">I'm a Participant</h2>
            <p className="mt-2 text-sm text-gray-400">
              Browse competitions, view scores, and verify that judging was fair and transparent — all on-chain.
            </p>
            <p className="mt-4 text-xs text-green-400">No wallet needed &rarr;</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
