import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import api from '../services/api';

export default function ResetPassword() {
  const { token } = useParams();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.put(`/auth/reset-password/${token}`, { password });
      setSuccessMsg(res.data.message || 'Password updated successfully! Redirecting to login...');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-sm flex flex-col gap-6 py-10 items-center justify-center">
      <div className="w-full rounded-lg border border-cream-dark bg-white p-6 shadow-sm flex flex-col gap-4">
        
        <div className="text-center">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">Reset Password</h2>
          <p className="text-xs text-charcoal-light mt-1">Set a secure new password for your account</p>
        </div>

        {successMsg && (
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-emerald-600 font-bold text-center">{successMsg}</p>
            <Link to="/login" className="rounded bg-primary text-cream-light py-2 px-4 text-xs font-bold mt-2">
              Log In
            </Link>
          </div>
        )}

        {!successMsg && (
          <>
            {errorMsg && <p className="text-xs text-red-600 font-bold text-center">{errorMsg}</p>}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
                  <Lock size={12} />
                  <span>New Password</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter new password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1 text-xs">
                <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
                  <Lock size={12} />
                  <span>Confirm Password</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
                  <span>Update Password</span>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
