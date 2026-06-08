/**
 * LoginPage.jsx
 *
 * Email + password login form.
 * On success: saves token via authContext.login, navigates to /analyze.
 * On error: shows toast notification with the server's error message.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    // Prevent the browser's default form submission (full page reload)
    e.preventDefault();

    // Client-side validation before making the API call
    if (!email.trim() || !password) {
      toast.error('Please fill in both email and password.');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      // response.data.data is our standard payload location
      const { user, token } = response.data.data;

      // Save to AuthContext (and localStorage via the login function)
      login(user, token);

      toast.success(`Welcome back, ${user.name}!`);

      // Navigate to the analysis page after successful login
      navigate('/analyze');

    } catch (err) {
      // err.response?.data?.message is the message from our backend errorHandler
      const message = err.response?.data?.message || 'Login failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06050E] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#FAFAFA]">
            Hire<span className="text-[#8B5CF6]">Match</span> Pro
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-2">
            Sign in to your account
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-8">
          {/* Using onSubmit so Enter key also submits */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />

            <Input
              label="Password"
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full py-3 text-sm mt-2"
            >
              Sign In
            </Button>
          </form>

          {/* Register Link */}
          <p className="text-center text-sm text-[#9CA3AF] mt-6">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="text-[#8B5CF6] hover:text-[#A78BFA] font-medium transition-colors"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;