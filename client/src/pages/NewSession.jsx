import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Sparkles, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import FileDropzone from '../components/FileDropzone';
import { createSessionApi } from '../api/sessionApi';

/* ── Skeleton card for loading state ──────────────────────────── */
function SkeletonBlock({ className = '' }) {
  return <div className={`bg-neutral-800 rounded-lg animate-pulse ${className}`} />;
}

function ParseSkeleton() {
  return (
    <div className="space-y-3 p-6 bg-neutral-900 border border-neutral-800 rounded-xl">
      <SkeletonBlock className="h-4 w-1/3" />
      <SkeletonBlock className="h-3 w-full" />
      <SkeletonBlock className="h-3 w-5/6" />
      <SkeletonBlock className="h-3 w-4/5" />
    </div>
  );
}

/* ── Upload progress bar ───────────────────────────────────────── */
function ProgressBar({ value }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-neutral-400">
        <span>{value < 100 ? 'Uploading...' : 'Processing resume...'}</span>
        <span>{value}%</span>
      </div>
      <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-primary-500 rounded-full transition-all duration-300"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function NewSession() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = file && jobDescription.trim().length >= 20 && !isSubmitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('jobDescription', jobDescription.trim());
    if (jobTitle.trim()) formData.append('jobTitle', jobTitle.trim());
    if (company.trim()) formData.append('company', company.trim());

    try {
      const res = await createSessionApi(formData, (progressEvent) => {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(pct);
        if (pct === 100) setIsParsing(true);
      });

      toast.success('Resume parsed successfully!');
      navigate(`/sessions/${res.data.session._id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to create session');
      setUploadProgress(0);
      setIsParsing(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate(-1)}
          className="text-neutral-400 hover:text-neutral-200 transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">New Session</h1>
          <p className="text-neutral-400 mt-0.5 text-sm">
            Upload your resume and paste the job description to get started
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* ── Left: Resume upload ─────────────────────── */}
          <div className="space-y-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
              <h2 className="text-white font-semibold mb-1">Resume</h2>
              <p className="text-neutral-500 text-xs mb-4">
                Upload a PDF or DOCX file (max 5 MB)
              </p>

              {isParsing ? (
                <ParseSkeleton />
              ) : (
                <FileDropzone file={file} onFileSelect={setFile} />
              )}

              {isSubmitting && uploadProgress > 0 && (
                <div className="mt-4">
                  <ProgressBar value={uploadProgress} />
                </div>
              )}
            </div>
          </div>

          {/* ── Right: JD + optional fields ────────────── */}
          <div className="space-y-4">
            <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 space-y-4">
              <h2 className="text-white font-semibold">Job Details</h2>

              {/* Job Title */}
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">
                  Job Title <span className="text-neutral-600">(optional)</span>
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  disabled={isSubmitting}
                  className="w-full bg-neutral-800 border border-neutral-700 text-white placeholder-neutral-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors disabled:opacity-50"
                />
              </div>

              {/* Company */}
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">
                  Company <span className="text-neutral-600">(optional)</span>
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Acme Corp"
                  disabled={isSubmitting}
                  className="w-full bg-neutral-800 border border-neutral-700 text-white placeholder-neutral-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors disabled:opacity-50"
                />
              </div>

              {/* Job Description */}
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-1.5">
                  Job Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description here..."
                  rows={10}
                  disabled={isSubmitting}
                  className="w-full bg-neutral-800 border border-neutral-700 text-white placeholder-neutral-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors resize-none disabled:opacity-50"
                />
                <div className="flex justify-between mt-1">
                  {jobDescription.trim().length > 0 && jobDescription.trim().length < 20 ? (
                    <p className="text-xs text-red-400">Please enter a more complete job description</p>
                  ) : (
                    <span />
                  )}
                  <p className="text-xs text-neutral-600 ml-auto">
                    {jobDescription.length} chars
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-4">
          {!file && <p className="text-sm text-neutral-500">Upload a resume to continue</p>}
          {file && jobDescription.trim().length < 20 && (
            <p className="text-sm text-neutral-500">Add a job description to continue</p>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            {isSubmitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Sparkles size={16} />
            )}
            {isSubmitting ? 'Analyzing...' : 'Analyze Resume'}
          </button>
        </div>
      </form>
    </div>
  );
}
