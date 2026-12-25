import { ArrowRight } from '@phosphor-icons/react/ArrowRight';
import { ChartBar } from '@phosphor-icons/react/ChartBar';
import { FileText } from '@phosphor-icons/react/FileText';
import { Microphone } from '@phosphor-icons/react/Microphone';
import { Link } from 'react-router-dom';

const sections = [
  { to: '/ats', title: 'Résumé review', description: 'Check a résumé against the requirements of a role.', icon: FileText },
  { to: '/interview', title: 'Interview practice', description: 'Practice tailored questions and review feedback.', icon: Microphone },
  { to: '/analytics', title: 'Progress', description: 'Review your scores and performance by topic.', icon: ChartBar },
];

export default function Home() {
  return (
    <section className="welcome-panel">
      <h1>Interview workbook</h1>
      <p>Choose a role to prepare for, or open your dashboard to continue a previous session.</p>
      <Link to="/dashboard" className="workbook-action">Open dashboard <ArrowRight size={16} /></Link>
      <div className="workflow">
        {sections.map(({ to, title, description, icon: Icon }) => (
          <Link key={to} to={to}>
            <Icon size={22} /><h2>{title}</h2><p>{description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
