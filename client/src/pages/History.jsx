import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from '@phosphor-icons/react/Plus';
import { FileText } from '@phosphor-icons/react/FileText';
import { Clock } from '@phosphor-icons/react/Clock';
import { CaretRight } from '@phosphor-icons/react/CaretRight';
import { TrashSimple } from '@phosphor-icons/react/TrashSimple';
import { CircleNotch } from '@phosphor-icons/react/CircleNotch';
import { MagnifyingGlass } from '@phosphor-icons/react/MagnifyingGlass';
import { SlidersHorizontal } from '@phosphor-icons/react/SlidersHorizontal';
import toast from 'react-hot-toast';
import { getAllSessions, deleteSessionApi } from '../api/sessionApi';

const STATUS_OPTIONS = ['all', 'draft', 'in-progress', 'completed'];

const STATUS_STYLES = {
  draft:         'bg-gray-100 dark:bg-neutral-700 text-gray-600 dark:text-neutral-300',
  'in-progress': 'bg-yellow-50 dark:bg-yellow-500/20 text-yellow-600 dark:text-yellow-400',
  completed:     'bg-earth-50 dark:bg-earth-500/20 text-earth-600 dark:text-earth-400',
};

function SessionRow({ session, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!window.confirm('Delete this session? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await deleteSessionApi(session._id);
      toast.success('Session deleted');
      onDelete(session._id);
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
      setDeleting(false);
    }
  };

  return (
    <Link
      to={`/sessions/${session._id}`}
      className="flex items-center gap-4 p-4 sm:p-5 bg-surface border border-gray-200 dark:border-neutral-800 rounded-xl hover:border-gray-300 dark:hover:border-neutral-700 transition-colors group"
    >
      <div className="w-10 h-10 bg-primary-500/10 rounded-lg flex items-center justify-center shrink-0">
        <FileText size={18} className="text-primary-400" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
            {session.resumeFileName}
          </p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_STYLES[session.status] ?? STATUS_STYLES.draft}`}>
            {session.status}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-neutral-500 flex-wrap">
          {(session.jobTitle || session.company) && (
            <span className="truncate max-w-[180px]">
              {[session.jobTitle, session.company].filter(Boolean).join(' @ ')}
            </span>
          )}
          <span className="flex items-center gap-1 shrink-0">
            <Clock size={11} />
            {new Date(session.createdAt).toLocaleDateString()}
          </span>
          {session.matchScore != null && (
            <span className="text-primary-500 dark:text-primary-400 font-medium shrink-0">
              {session.matchScore}% match
            </span>
          )}
          {session.atsScore != null && (
            <span className="text-earth-500 dark:text-earth-400 font-medium shrink-0">
              ATS {session.atsScore}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="p-1.5 text-gray-400 dark:text-neutral-600 hover:text-red-500 dark:hover:text-red-400 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-all rounded-md hover:bg-red-50 dark:hover:bg-red-500/10"
          aria-label="Delete session"
        >
          {deleting ? <CircleNotch size={14} className="animate-spin" /> : <TrashSimple size={14} />}
        </button>
        <CaretRight size={16} className="text-gray-400 dark:text-neutral-600 group-hover:text-gray-600 dark:group-hover:text-neutral-400 transition-colors" />
      </div>
    </Link>
  );
}

export default function History() {
  const [allSessions, setAllSessions] = useState([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage]               = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    const fetch = async () => {
      setIsLoading(true);
      try {
        const sessions = await getAllSessions();
        setAllSessions(sessions);
      } catch (err) {
        toast.error(err.message || 'Failed to load sessions');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allSessions.filter((s) => {
      const matchesSearch = !q || [s.resumeFileName, s.jobTitle, s.company]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [allSessions, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = (id) => setAllSessions((prev) => prev.filter((s) => s._id !== id));

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">History</h1>
          <p className="text-gray-500 dark:text-neutral-400 mt-1 text-sm">
            {isLoading ? 'Loading…' : `${filtered.length} session${filtered.length !== 1 ? 's' : ''}`}
          </p>
        </div>
        <Link
          to="/sessions/new"
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
        >
          <Plus size={16} /> New Session
        </Link>
      </div>

      {/* MagnifyingGlass + filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        {/* MagnifyingGlass */}
        <div className="relative flex-1">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
          <input
            type="search"
            placeholder="Search by filename, job title, or company…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-surface border border-gray-200 dark:border-neutral-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-neutral-500 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
          />
        </div>

        {/* Status filter */}
        <div className="relative shrink-0">
          <SlidersHorizontal size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-neutral-500 pointer-events-none" />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            aria-label="Filter by status"
            className="appearance-none bg-surface border border-gray-200 dark:border-neutral-800 text-gray-700 dark:text-neutral-300 rounded-xl pl-9 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? 'All statuses' : s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-100 dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <FileText size={40} className="mx-auto mb-4 text-gray-300 dark:text-neutral-600 opacity-50" />
          <p className="font-medium text-gray-700 dark:text-neutral-400">
            {search || statusFilter !== 'all' ? 'No sessions match your filters' : 'No sessions yet'}
          </p>
          <p className="text-sm mt-1 text-gray-400 dark:text-neutral-600">
            {search || statusFilter !== 'all' ? 'Try clearing the search or filter' : 'Upload a resume to get started'}
          </p>
          {!search && statusFilter === 'all' && (
            <Link
              to="/sessions/new"
              className="inline-flex items-center gap-2 mt-6 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
            >
              <Plus size={15} /> New Session
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {paged.map((s) => (
              <SessionRow key={s._id} session={s} onDelete={handleDelete} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8" role="navigation" aria-label="Pagination">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setPage(i + 1)}
                  aria-label={`Page ${i + 1}`}
                  aria-current={page === i + 1 ? 'page' : undefined}
                  className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                    page === i + 1
                      ? 'bg-primary-600 text-white'
                      : 'bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-600 dark:text-neutral-400 hover:bg-gray-50 dark:hover:bg-neutral-700'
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
