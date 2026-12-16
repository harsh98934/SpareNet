import { Link } from 'react-router';
import { Cog } from 'lucide-react';
import { ROUTES } from '../../constants/routes';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-sky-400">
                <Cog className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-white">SpareLink</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">
              Find Nearby. Connect Instantly. Reduce Downtime.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              B2B industrial spare-parts discovery and sharing network for factories, dealers, and repair shops.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to={ROUTES.HOME} className="hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to={ROUTES.ABOUT} className="hover:text-white">
                  About SpareLink
                </Link>
              </li>
              <li>
                <Link to={ROUTES.REGISTER} className="hover:text-white">
                  Register Organization
                </Link>
              </li>
              <li>
                <Link to={ROUTES.LOGIN} className="hover:text-white">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white">Industrial Coverage</h4>
            <p className="mt-3 text-sm text-slate-400">
              Supporting manufacturing clusters across Bhosari, Chakan, Pimpri, Talegaon, Hadapsar, Ranjangaon, and Pirangut.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-6 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} SpareLink Network. All rights reserved.</span>
          <span>Industrial B2B Spare-Parts Discovery</span>
        </div>
      </div>
    </footer>
  );
}
