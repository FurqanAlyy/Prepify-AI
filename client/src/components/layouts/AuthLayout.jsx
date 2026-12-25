import { Outlet } from 'react-router-dom';
import { Notebook } from '@phosphor-icons/react/Notebook';
import { PencilSimpleLine } from '@phosphor-icons/react/PencilSimpleLine';
import ThemeToggle from '../common/ThemeToggle';

export default function AuthLayout() {
  return (
    <main className="auth-shell">
      <header className="brand-bar">
        <span className="brand"><Notebook weight="fill" size={29} />Prepify</span>
        <ThemeToggle />
      </header>
      <div className="auth-spread">
        <section className="auth-form"><Outlet /></section>
        <aside className="practice-note" aria-label="Sample interview question">
          <div className="note-label"><PencilSimpleLine size={21} /> Practice question</div>
          <blockquote>Tell me about a decision you made with incomplete information.</blockquote>
          <p>What did you know at the time? What did you learn afterward?</p>
        </aside>
      </div>
    </main>
  );
}
