import { Link } from 'react-router-dom';

export default function BackLink() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-semibold text-sm mb-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:rounded"
    >
      <span aria-hidden>←</span>
      Bosh sahifaga
    </Link>
  );
}
