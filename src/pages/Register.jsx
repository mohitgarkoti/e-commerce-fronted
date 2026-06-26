import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LogIn, Mail, Lock, User } from 'lucide-react';
import api from '../services/api';
import { authStart, authSuccess, authFailure } from '../redux/authSlice';

export default function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ name: '', email: '', password: '' });

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(authStart());
    try {
      const res = await api.post('/auth/register', form);
      dispatch(authSuccess(res.data));
    } catch (err) {
      dispatch(authFailure(err.response?.data?.message || 'Registration failed'));
    }
  };

  return (
    <div className="mx-auto max-w-sm flex flex-col gap-6 py-10 items-center justify-center">
      <div className="w-full rounded-lg border border-cream-dark bg-white p-6 shadow-sm flex flex-col gap-4">
        
        <div className="text-center">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">Create Account</h2>
          <p className="text-xs text-charcoal-light mt-1">Join Garkoti for premium shopping</p>
        </div>

        {error && <p className="text-xs text-red-600 font-bold text-center">{error}</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
              <User size={12} />
              <span>Full Name</span>
            </label>
            <input
              type="text"
              required
              placeholder="E.g. John Doe"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded border border-cream-dark p-2 bg-cream-light focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1 text-xs">
            <label className="font-bold text-charcoal-light uppercase flex items-center gap-1">
              <Mail size={12} />
              <span>Email Address</span>
            </label>
            <input
              type="email"
              required
              placeholder="john@example.com"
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
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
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
              <>
                <LogIn size={14} />
                <span>Sign Up</span>
              </>
            )}
          </button>
        </form>

        <p className="text-xs text-center text-charcoal-light mt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:text-accent font-semibold underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}
