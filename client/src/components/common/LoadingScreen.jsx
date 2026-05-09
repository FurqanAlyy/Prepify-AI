import { Brain } from 'lucide-react';

export default function LoadingScreen() {
  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center animate-pulse">
          <Brain size={24} className="text-white" />
        </div>
        <p className="text-neutral-400 text-sm">Loading...</p>
      </div>
    </div>
  );
}
