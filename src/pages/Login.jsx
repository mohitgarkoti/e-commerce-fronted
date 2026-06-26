import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { LogIn, Key, Mail, Lock } from 'lucide-react';
import api from '../services/api';
import { authStart, authSuccess, authFailure } from '../redux/authSlice';

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user, loading, error } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ email: '', password: '' });

  useEffect(() => {
    if (isAuthenticated) {
      if (user?.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    }
  }, [isAuthenticated, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(authStart());
    try {
      const res = await api.post('/auth/login', form);
      dispatch(authSuccess(res.data));
    } catch (err) {
      dispatch(authFailure(err.response?.data?.message || 'Login failed'));
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    dispatch(authStart());
    try {
      const res = await api.post('/auth/google', {
        idToken: credentialResponse.credential,
      });
      dispatch(authSuccess(res.data));
    } catch (err) {
      dispatch(authFailure(err.response?.data?.message || 'Google Auth failed'));
    }
  };

  const handleGoogleFailure = () => {
    dispatch(authFailure('Google OAuth authentication failed. Please try again.'));
  };

  // Default mock client ID for offline testing out-of-the-box
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'mock-google-client-id-12345.apps.googleusercontent.com';

  return (
    <div className="mx-auto max-w-sm flex flex-col gap-6 py-10 items-center justify-center">
      <div className="w-full rounded-lg border border-cream-dark bg-white p-6 shadow-sm flex flex-col gap-4">
        
        <div className="text-center">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">Login to Garkoti</h2>
          <p className="text-xs text-charcoal-light mt-1">Unlock premium shopping discounts and deals</p>
        </div>

        {error && <p className="text-xs text-red-600 font-bold text-center">{error}</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
              <Mail size={12} />
              <span>Email</span>
            </label>
            <input
              type="email"
              required
              placeholder="customer@garkoti.com or admin@garkoti.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
              <Lock size={12} />
              <span>Password</span>
            </label>
            <input
              type="password"
              required
              placeholder="customer123 or admin123"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>

          <div className="text-right">
            <Link to="/forgot-password" className="text-[10px] text-primary hover:text-accent font-semibold underline">
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-primary hover:bg-primary-dark text-cream-light py-2 px-4 text-xs font-bold transition-all shadow flex items-center justify-center gap-1.5"
          >
            {loading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-cream-light border-t-transparent" />
            ) : (
              <>
                <LogIn size={14} />
                <span>Log In</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-cream-dark" />
          <span className="flex-shrink mx-4 text-[10px] font-bold uppercase text-charcoal-light">Or</span>
          <div className="flex-grow border-t border-cream-dark" />
        </div>

        {/* Google OAuth Login Wrapper Button */}
        <div className="flex justify-center">
          <GoogleOAuthProvider clientId={googleClientId}>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleFailure}
              useOneTap
              shape="pill"
              size="medium"
              text="signin_with"
            />
          </GoogleOAuthProvider>
        </div>

        <p className="text-xs text-center text-charcoal-light mt-2">
          New to Garkoti?{' '}
          <Link to="/register" className="text-primary hover:text-accent font-semibold underline">
            Register Account
          </Link>
        </p>
      </div>
    </div>
  );
}
