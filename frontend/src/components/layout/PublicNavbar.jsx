import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { Menu, X, Cog } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { USER_ROLES } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  const dashboardPath =
    user?.role === USER_ROLES.ADMIN ? ROUTES.ADMIN_DASHBOARD : ROUTES.DASHBOARD;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.HOME} className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-sky-400">
            <Cog className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-navy-900">SpareLink</span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500">
              Industrial Spare-Parts Network
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          <NavLink
            to={ROUTES.HOME}
            className={({ isActive }) =>
              `text-sm font-medium ${isActive ? 'text-navy-900' : 'text-slate-600 hover:text-navy-900'}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to={ROUTES.ABOUT}
            className={({ isActive }) =>
              `text-sm font-medium ${isActive ? 'text-navy-900' : 'text-slate-600 hover:text-navy-900'}`
            }
          >
            About
          </NavLink>
          {isAuthenticated ? (
            <Link
              to={dashboardPath}
              className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
            >
              Go to Dashboard
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to={ROUTES.LOGIN}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Login
              </Link>
              <Link
                to={ROUTES.REGISTER}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden cursor-pointer"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to={ROUTES.HOME}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Home
            </Link>
            <Link
              to={ROUTES.ABOUT}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              About
            </Link>
            {isAuthenticated ? (
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-navy-900 px-4 py-2.5 text-center text-sm font-medium text-white"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to={ROUTES.LOGIN}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-center text-sm font-medium text-slate-700"
                >
                  Login
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-navy-900 px-4 py-2.5 text-center text-sm font-medium text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
