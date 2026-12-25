'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const logoImg = '/assets/logo.png';

interface AdminLoginPageProps {
  onSuccess?: (role: 'owner' | 'staff') => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onSuccess }) => {
  const router = useRouter();
  const { loginAdmin } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.authenticated) {
        setErrorMsg(data?.error || 'Incorrect email or password.');
        return;
      }

      // Keep existing client AuthContext in sync so all existing admin screens continue working
      loginAdmin(email, password);
      if (onSuccess) {
        onSuccess(data.session?.role === 'staff' ? 'staff' : 'owner');
      } else {
        router.push('/admin');
      }
    } catch {
      setErrorMsg('Could not reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5EF] flex items-center justify-center p-4 font-sans text-[#292522]">
      <div className="w-full max-w-sm bg-[#FFFFFF] border border-[#E6DFD3] rounded-md p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <img src={logoImg} alt="Kavish Handlooms" className="h-9 w-auto object-contain" />
          <h1 className="text-lg font-semibold text-[#292522] pt-2">Shop Admin Sign In</h1>
          <p className="text-sm text-[#5C554E]">
            Sign in with your owner or staff account.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-[#F9EDED] border border-[#7F1D1D]/25 text-[#7F1D1D] text-sm rounded-md flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-[#5C554E] mb-1">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              placeholder="admin@kavishhandlooms.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#E6DFD3] px-3 py-2 rounded-md text-sm text-[#292522] bg-[#FFFFFF] focus:outline-none focus:border-[#641E2B]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#5C554E] mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-[#E6DFD3] px-3 pr-10 py-2 rounded-md text-sm text-[#292522] bg-[#FFFFFF] focus:outline-none focus:border-[#641E2B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C554E] hover:text-[#292522] p-0.5 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#641E2B] hover:bg-[#4A141E] text-[#FFFFFF] py-2.5 rounded-md text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => router.push('/')}
          className="inline-flex items-center gap-1.5 text-xs text-[#5C554E] hover:text-[#292522] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to store</span>
        </button>
      </div>
    </div>
  );
};
