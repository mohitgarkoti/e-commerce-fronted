import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import api from '../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSuccessMsg(res.data.message || 'Recovery email link sent successfully.');
      setEmail('');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to send recovery email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm flex flex-col gap-6 py-10 items-center justify-center">
      <div className="w-full rounded-lg border border-cream-dark bg-white p-6 shadow-sm flex flex-col gap-4">
        
        <div className="text-center">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">Recover Password</h2>
          <p className="text-xs text-charcoal-light mt-1">We will send you a password reset URL</p>
        </div>

        {successMsg && <p className="text-xs text-emerald-600 font-bold text-center">{successMsg}</p>}
        {errorMsg && <p className="text-xs text-red-600 font-bold text-center">{errorMsg}</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
              <Mail size={12} />
              <span>Email Address</span>
            </label>
            <input
              type="email"
              required
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-primary hover:bg-primary-dark text-cream-light py-2 px-4 text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-cream-light border-t-transparent" />
            ) : (
              <span>Send Recovery Link</span>
            )}
          </button>
        </form>

        <Link
          to="/login"
          className="flex items-center justify-center gap-1.5 text-xs text-primary hover:text-accent font-semibold underline mt-2"
        >
          <ArrowLeft size={13} />
          <span>Back to Login</span>
        </Link>
      </div>
    </div>
  );
}
