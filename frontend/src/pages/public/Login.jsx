import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../hooks/useAuth';
import { USE_MOCK } from '../../services/apiClient';
import { USER_ROLES } from '../../constants/roles';
import { ROUTES } from '../../constants/routes';
import { isValidEmail } from '../../utils/validators';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const DEMO_ACCOUNTS = [
  { label: 'Factory', email: 'factory@demo.com' },
  { label: 'Dealer', email: 'dealer@demo.com' },
  { label: 'Repair Shop', email: 'repair@demo.com' },
  { label: 'Admin', email: 'admin@demo.com' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address';
    if (!password) nextErrors.password = 'Password is required';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email, password, rememberMe });
      toast.success(`Welcome back, ${user.name}`);
      const from = location.state?.from?.pathname;
      if (user.role === USER_ROLES.ADMIN) {
        navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
      } else {
        navigate(from && !from.startsWith('/admin') ? from : ROUTES.DASHBOARD, { replace: true });
      }
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Demo@123');
    setErrors({});
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Sign in to SpareLink</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your organization inventory, discovery &amp; requests
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Email Address"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            error={errors.email}
            required
          />

          <Input
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            error={errors.password}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-navy-900"
              />
              Remember me
            </label>
            <Link to={ROUTES.FORGOT_PASSWORD} className="font-medium text-navy-800 hover:underline">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" loading={submitting} className="w-full">
            <LogIn className="h-4 w-4" />
            Sign In
          </Button>
        </form>

        {USE_MOCK && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Demo Logins (Password: <code className="font-mono text-navy-900">Demo@123</code>)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemo(acc.email)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-left text-xs hover:border-navy-800 hover:bg-navy-50 cursor-pointer"
                >
                  <div className="font-semibold text-navy-900">{acc.label}</div>
                  <div className="truncate text-slate-500">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          New to SpareLink?{' '}
          <Link to={ROUTES.REGISTER} className="font-semibold text-navy-900 hover:underline">
            Register your organization
          </Link>
        </p>
      </div>
    </div>
  );
}
