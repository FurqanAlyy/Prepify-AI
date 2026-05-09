import { Brain, FileText, Mic, BarChart2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const features = [
  {
    icon: FileText,
    title: 'Resume Analysis',
    description: 'Upload your resume and get AI match scores against any job description.',
    iconColor: 'text-primary-400',
    iconBg: 'bg-primary-400/10',
  },
  {
    icon: Mic,
    title: 'Interview Practice',
    description: 'AI-generated questions tailored to your role with real-time answer feedback.',
    iconColor: 'text-secondary-400',
    iconBg: 'bg-secondary-400/10',
  },
  {
    icon: Brain,
    title: 'ATS Optimizer',
    description: 'Boost keyword coverage and formatting to pass Applicant Tracking Systems.',
    iconColor: 'text-accent-400',
    iconBg: 'bg-accent-400/10',
  },
  {
    icon: BarChart2,
    title: 'Analytics',
    description: 'Track preparation progress and score trends over time with rich charts.',
    iconColor: 'text-green-400',
    iconBg: 'bg-green-400/10',
  },
];

export default function Home() {
  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <div className="text-center py-12">
        <div className="inline-flex items-center gap-2 bg-primary-500/10 text-primary-500 dark:text-primary-400 border border-primary-500/20 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
          <Brain size={14} />
          Powered by Gemini AI
        </div>

        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4 leading-tight">
          Ace Your Next Interview
          <span className="block text-primary-500 dark:text-primary-400 mt-1">with AI Precision</span>
        </h1>

        <p className="text-gray-500 dark:text-neutral-400 text-lg max-w-xl mx-auto mb-8">
          Upload your resume, match it against job descriptions, and practice with
          questions tailored to your target role.
        </p>

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
        >
          Get Started <ArrowRight size={18} />
        </Link>
      </div>

      {/* Feature cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        {features.map(({ icon: Icon, title, description, iconColor, iconBg }) => (
          <div
            key={title}
            className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl p-6 hover:border-gray-300 dark:hover:border-neutral-700 transition-colors"
          >
            <div className={`w-10 h-10 ${iconBg} rounded-lg flex items-center justify-center mb-4`}>
              <Icon size={20} className={iconColor} />
            </div>
            <h3 className="text-gray-900 dark:text-white font-semibold mb-2">{title}</h3>
            <p className="text-gray-500 dark:text-neutral-400 text-sm leading-relaxed">{description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
