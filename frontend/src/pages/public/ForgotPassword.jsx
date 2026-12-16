import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, MailCheck, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import { forgotPassword } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';
import { ROUTES } from '../../constants/routes';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Enter a valid email address');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await forgotPassword(email);
      setSentMessage(res.message);
      toast.success('Reset instructions sent');
    } catch (err) {
      toast.error(err.message || 'Unable to process request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Reset Password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your registered organization email to receive reset instructions.
        </p>

        {sentMessage ? (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <div className="flex items-center gap-2 font-semibold">
              <MailCheck className="h-5 w-5 text-green-600" />
              Check your inbox
            </div>
            <p className="mt-1">{sentMessage}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label="Organization Email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ops@company.com"
              error={error}
              required
            />
            <Button type="submit" loading={loading} className="w-full">
              <Send className="h-4 w-4" />
              Send Reset Link
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            to={ROUTES.LOGIN}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-900 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
