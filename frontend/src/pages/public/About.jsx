import { Link } from 'react-router';
import { ShieldCheck, Globe2, Lock, ArrowRight } from 'lucide-react';
import { ROUTES } from '../../constants/routes';

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-10">
        <span className="text-xs font-semibold uppercase tracking-wider text-navy-800">
          About SpareLink
        </span>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Industrial Spare-Parts Discovery &amp; Sharing Network
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          SpareLink connects manufacturing plants, authorized spare-parts dealers, and specialized
          repair shops within regional industrial corridors. Instead of losing hours or days to
          long-distance procurement during an equipment breakdown, maintenance teams can locate
          verified stock within kilometers and initiate immediate part requests.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-surface p-5">
            <Globe2 className="h-6 w-6 text-navy-900" />
            <h3 className="mt-3 font-semibold text-slate-900">Public Listings</h3>
            <p className="mt-1 text-sm text-slate-600">
              Visible to all organizations on the SpareLink discovery catalog and supplier map.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-surface p-5">
            <ShieldCheck className="h-6 w-6 text-navy-900" />
            <h3 className="mt-3 font-semibold text-slate-900">Network-Only</h3>
            <p className="mt-1 text-sm text-slate-600">
              Shared exclusively with verified industrial organizations inside the SpareLink network.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-surface p-5">
            <Lock className="h-6 w-6 text-navy-900" />
            <h3 className="mt-3 font-semibold text-slate-900">Private Stock</h3>
            <p className="mt-1 text-sm text-slate-600">
              Tracked for your internal store room only — never exposed in public or network search.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to={ROUTES.REGISTER}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-navy-800"
          >
            Join SpareLink
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
