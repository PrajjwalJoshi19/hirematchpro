/**
 * HomePage.jsx
 *
 * Public landing page. No auth required.
 * Shows different CTA based on whether user is logged in.
 */

import { Link, useNavigate } from 'react-router-dom';
import { Brain, BarChart3, MessageSquare, ArrowRight, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';

const FEATURES = [
  {
    icon: Brain,
    title: 'AI-Powered ATS Analysis',
    description: 'Gemini AI reads your resume and JD together, scoring keyword overlap, skill alignment, and section quality with 0-100 ATS score.',
  },
  {
    icon: BarChart3,
    title: 'Skill Gap Identification',
    description: 'See exactly which required skills are missing and their importance. Know what to add before submitting — not after rejection.',
  },
  {
    icon: MessageSquare,
    title: 'Interview Preparation',
    description: 'For every missing skill, get one targeted interview question and a talking point. Prepare for gaps before the recruiter finds them.',
  },
];

const HomePage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#06050E]">
      {/* Minimal Navbar for landing page */}
      <nav className="border-b border-[#1E1C36] bg-[#06050E]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="text-base font-bold text-[#FAFAFA]">
            Hire<span className="text-[#8B5CF6]">Match</span> Pro
          </span>
          <div className="flex items-center gap-3">
            {user ? (
              <Button
                variant="primary"
                onClick={() => navigate('/analyze')}
                className="text-sm py-2"
              >
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Link to="/login" className="text-sm text-[#9CA3AF] hover:text-[#FAFAFA] transition-colors">
                  Sign in
                </Link>
                <Button
                  variant="primary"
                  onClick={() => navigate('/register')}
                  className="text-sm py-2"
                >
                  Get Started Free
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-4xl mx-auto px-6 pt-20 pb-16 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 mb-6">
          <Zap size={14} className="text-[#8B5CF6]" />
          <span className="text-xs font-medium text-[#A78BFA]">
            Powered by Google Gemini AI
          </span>
        </div>

        {/* Main Heading */}
        <h1 className="text-4xl sm:text-5xl font-bold text-[#FAFAFA] leading-tight mb-5">
          Know exactly how your resume{' '}
          <span className="text-[#8B5CF6]">scores</span>
          {' '}before you apply
        </h1>

        {/* Subheading */}
        <p className="text-lg text-[#9CA3AF] max-w-2xl mx-auto mb-10 leading-relaxed">
          HireMatch Pro analyzes your resume against any job description using AI. 
          Get your ATS score, identify skill gaps, and receive specific suggestions 
          — in seconds, not days.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {user ? (
            <Button
              variant="primary"
              onClick={() => navigate('/analyze')}
              className="text-base px-8 py-3"
            >
              Analyze My Resume
              <ArrowRight size={18} />
            </Button>
          ) : (
            <>
              <Button
                variant="primary"
                onClick={() => navigate('/register')}
                className="text-base px-8 py-3"
              >
                Analyze My Resume — Free
                <ArrowRight size={18} />
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate('/login')}
                className="text-base px-8 py-3"
              >
                Sign In
              </Button>
            </>
          )}
        </div>
      </section>

      {/* Feature Cards */}
      <section className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="bg-[#100F1C] rounded-xl p-6 border border-[#2D2B4E] hover:border-[#8B5CF6]/50 transition-colors duration-200"
            >
              <div className="w-10 h-10 rounded-lg bg-[#8B5CF6]/15 flex items-center justify-center mb-4">
                <Icon size={20} className="text-[#8B5CF6]" />
              </div>
              <h3 className="text-base font-semibold text-[#FAFAFA] mb-2">{title}</h3>
              <p className="text-sm text-[#9CA3AF] leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HomePage;