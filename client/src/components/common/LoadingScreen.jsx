import { Notebook } from '@phosphor-icons/react/Notebook';
export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center animate-pulse">
          <Notebook size={24} className="text-white" />
        </div>
        <p className="text-muted text-sm">Loading...</p>
      </div>
    </div>
  );
}
