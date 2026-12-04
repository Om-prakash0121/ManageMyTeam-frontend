import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center bg-[#0e1628] text-white">
      <h2 className="text-2xl font-bold mb-2">404 - Page Not Found</h2>
      <p className="text-slate-400 mb-4 text-sm">Could not find requested resource</p>
      <Link
        href="/dashboard"
        className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
      >
        Return to Dashboard
      </Link>
    </div>
  );
}
