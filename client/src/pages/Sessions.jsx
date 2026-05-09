import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FileText, Clock, ChevronRight, Trash2, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { getSessionsApi, deleteSessionApi } from '../api/sessionApi';

const STATUS_STYLES = {
  draft:       'bg-neutral-700 text-neutral-300',
  'in-progress': 'bg-yellow-500/20 text-yellow-400',
  completed:   'bg-green-500/20 text-green-400',
};

function SessionCard({ session, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!window.confirm('Delete this session?')) return;
    setDeleting(true);
    try {
      await deleteSessionApi(session._id);
      toast.success('Session deleted');
      onDelete(session._id);
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Link
      to={`/sessions/${session._id}`}
      className="flex items-center gap-4 p-5 bg-neutral-900 border border-neutral-800 rounded-xl hover:border-neutral-700 transition-colors group"
    >
      <div className="w-10 h-10 bg-primary-500/10 rounded-lg flex items-center justify-center shrink-0">
        <FileText size={18} className="text-primary-400" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <p className="text-sm font-medium text-white truncate">
            {session.resumeFileName}
          </p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_STYLES[session.status]}`}>
            {session.status}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-neutral-500">
          {(session.jobTitle || session.company) && (
            <span className="truncate">
              {[session.jobTitle, session.company].filter(Boolean).join(' @ ')}
            </span>
          )}
          <span className="flex items-center gap-1 shrink-0">
            <Clock size={11} />
            {new Date(session.createdAt).toLocaleDateString()}
          </span>
          {session.matchScore !== null && (
            <span className="text-primary-400 font-medium shrink-0">
              {session.matchScore}% match
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="text-neutral-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 p-1"
          aria-label="Delete session"
        >
          {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
        </button>
        <ChevronRight size={16} className="text-neutral-600 group-hover:text-neutral-400 transition-colors" />
      </div>
    </Link>
  );
}

export default function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const fetchSessions = async (p = 1) => {
    setIsLoading(true);
    try {
      const res = await getSessionsApi({ page: p, limit: 10 });
      setSessions(res.data.sessions);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message || 'Failed to load sessions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchSessions(page); }, [page]);

  const handleDelete = (id) => setSessions((prev) => prev.filter((s) => s._id !== id));

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Sessions</h1>
          <p className="text-neutral-400 mt-1 text-sm">Your resume analysis sessions</p>
        </div>
        <Link
          to="/sessions/new"
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
        >
          <Plus size={16} />
          New Session
        </Link>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-neutral-900 border border-neutral-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-20 text-neutral-500">
          <FileText size={40} className="mx-auto mb-4 opacity-30" />
          <p className="font-medium">No sessions yet</p>
          <p className="text-sm mt-1">Upload a resume to get started</p>
          <Link
            to="/sessions/new"
            className="inline-flex items-center gap-2 mt-6 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            <Plus size={15} /> New Session
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {sessions.map((s) => (
              <SessionCard key={s._id} session={s} onDelete={handleDelete} />
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.pages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {[...Array(pagination.pages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                    page === i + 1
                      ? 'bg-primary-600 text-white'
                      : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
