import { Link } from 'react-router';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Factory,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Store,
  Wrench,
  Zap,
} from 'lucide-react';
import { ROUTES } from '../../constants/routes';

export default function Landing() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-navy-900 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-300">
              <Zap className="h-3.5 w-3.5" />
              Find Nearby. Connect Instantly. Reduce Downtime.
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Find the Spare Part You Need. Before Downtime Costs More.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              Connect with nearby factories, spare-parts dealers and repair shops to discover
              locally available industrial components and reduce production downtime.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={ROUTES.REGISTER}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-500"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={ROUTES.LOGIN}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-500 bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Login
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium text-sky-300 hover:text-white"
              >
                Explore Features
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Introduction */}
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                Built for Industrial Maintenance &amp; Supply Teams
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                When a critical bearing, motor, sensor, or solenoid valve fails on the shop floor,
                waiting days for out-of-state shipping halts production. SpareLink gives verified
                industrial organizations real-time visibility into spare parts already sitting in
                nearby warehouses and maintenance stores.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-surface p-4">
                <p className="text-2xl font-bold text-navy-900">60+</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Industrial component categories &amp; SKUs tracked
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface p-4">
                <p className="text-2xl font-bold text-green-600">3 Tiers</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Public, Network-only &amp; Private stock visibility
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface p-4">
                <p className="text-2xl font-bold text-orange-600">Critical</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Urgency-prioritized emergency part requests
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface p-4">
                <p className="text-2xl font-bold text-navy-900">Geo-Mapped</p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Haversine distance &amp; interactive supplier map
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">How SpareLink Works</h2>
            <p className="mt-2 text-sm text-slate-600">
              From line stoppage to local part pickup in three streamlined steps.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Register & List Inventory',
                desc: 'Onboard your facility with exact map coordinates. Upload parts individually or via CSV/Excel with granular visibility controls.',
              },
              {
                step: '02',
                title: 'Search & Locate Nearby',
                desc: 'Filter across nearby factories, dealers, and repair shops by part number, brand, distance radius, and live stock availability.',
              },
              {
                step: '03',
                title: 'Request & Track Fulfillment',
                desc: 'Send urgent requests directly to a supplier or broadcast to the network, then track acceptance, reservation, and dispatch.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <span className="inline-block rounded-lg bg-navy-100 px-2.5 py-1 text-xs font-bold text-navy-900">
                  STEP {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section id="features" className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Key Platform Features</h2>
            <p className="mt-2 text-sm text-slate-600">
              Purpose-built B2B tooling for fast, reliable industrial part sourcing.
            </p>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: PackageSearch,
                title: 'Precision Part Discovery',
                desc: 'Debounced search by part name, part number, model, or brand with URL-synced filters.',
              },
              {
                icon: MapPin,
                title: 'Interactive Supplier Map',
                desc: 'Visualize factories, dealers, and repair shops by industrial area with synchronized list & distance.',
              },
              {
                icon: Clock,
                title: 'Urgency-Driven Requests',
                desc: 'Flag line-stoppage emergencies as Critical, High, or Normal with full status timelines.',
              },
              {
                icon: ShieldCheck,
                title: 'Visibility & Access Control',
                desc: 'Keep internal spares Private, share with Network-only partners, or list Publicly.',
              },
              {
                icon: Compass,
                title: 'Bulk CSV & Excel Import',
                desc: 'Validate and preview hundreds of SKUs in-browser before importing into your catalog.',
              },
              {
                icon: Building2,
                title: 'Verified B2B Network',
                desc: 'Admin verification workflow ensures every participating organization is legitimate.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-200 bg-surface p-5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900 text-sky-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{feat.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Organization Types */}
      <section className="border-t border-slate-200 bg-surface py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl text-center">
            Who Uses SpareLink
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Factory,
                title: 'Factories & Plants',
                desc: 'Unlock emergency spares from neighboring plants and share slow-moving or surplus maintenance stock.',
              },
              {
                icon: Store,
                title: 'Spare-Parts Dealers & Suppliers',
                desc: 'Showcase live local inventory to industrial buyers with immediate pickup or same-day dispatch.',
              },
              {
                icon: Wrench,
                title: 'Industrial Repair Shops',
                desc: 'Source hard-to-find bearings, seals, motors, and drives fast to turn around equipment repairs.',
              },
            ].map((org) => {
              const Icon = org.icon;
              return (
                <div key={org.title} className="rounded-xl border border-slate-200 bg-white p-6">
                  <Icon className="h-7 w-7 text-navy-900" />
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{org.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{org.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits & CTA */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-navy-900 p-8 text-white sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold sm:text-3xl">
                Ready to Cut Unplanned Production Downtime?
              </h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2 text-sm text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                  Free organization onboarding
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                  Instant CSV/Excel inventory upload
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                  Real-time request status tracking
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                  Verified industrial network
                </li>
              </ul>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to={ROUTES.REGISTER}
                className="rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white hover:bg-orange-500"
              >
                Register Your Organization
              </Link>
              <Link
                to={ROUTES.LOGIN}
                className="rounded-lg border border-slate-400 px-6 py-3 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
