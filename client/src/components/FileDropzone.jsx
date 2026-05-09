import { useRef, useState } from 'react';
import { UploadCloud, FileText, X, AlertCircle } from 'lucide-react';

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_EXTS = new Set(['.pdf', '.docx']);
const MAX_BYTES = 5 * 1024 * 1024;

/** Format bytes → human-readable string */
const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

/** Client-side validation mirrors the server's uploadMiddleware rules */
const validateFile = (file) => {
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (!ALLOWED_TYPES.has(file.type) || !ALLOWED_EXTS.has(ext)) {
    return 'Only .pdf and .docx files are accepted';
  }
  if (file.size > MAX_BYTES) {
    return 'File exceeds the 5 MB limit';
  }
  return null;
};

/**
 * Drag-and-drop / click-to-browse file selector.
 *
 * @param {{ file: File|null, onFileSelect: (file: File|null) => void }} props
 */
export default function FileDropzone({ file, onFileSelect }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSelect = (selectedFile) => {
    if (!selectedFile) return;
    const error = validateFile(selectedFile);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError('');
    onFileSelect(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleSelect(e.dataTransfer.files[0]);
  };

  const handleRemove = () => {
    onFileSelect(null);
    setValidationError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  /* ── File already selected ─────────────────────────────────── */
  if (file) {
    return (
      <div className="flex items-start gap-4 p-4 bg-primary-500/10 border border-primary-500/30 rounded-xl">
        <div className="w-10 h-10 bg-primary-600/20 rounded-lg flex items-center justify-center shrink-0">
          <FileText size={20} className="text-primary-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white truncate">{file.name}</p>
          <p className="text-xs text-neutral-400 mt-0.5">{formatSize(file.size)}</p>
        </div>
        <button
          type="button"
          onClick={handleRemove}
          className="text-neutral-500 hover:text-red-400 transition-colors shrink-0 mt-0.5"
          aria-label="Remove file"
        >
          <X size={18} />
        </button>
      </div>
    );
  }

  /* ── Drop zone ─────────────────────────────────────────────── */
  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        className={`flex flex-col items-center justify-center gap-3 p-10 rounded-xl border-2 border-dashed cursor-pointer transition-colors select-none ${
          isDragging
            ? 'border-primary-500 bg-primary-500/10'
            : 'border-neutral-700 hover:border-neutral-500 hover:bg-neutral-800/50'
        }`}
      >
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${isDragging ? 'bg-primary-500/20' : 'bg-neutral-800'}`}>
          <UploadCloud size={24} className={isDragging ? 'text-primary-400' : 'text-neutral-400'} />
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-neutral-200">
            {isDragging ? 'Drop to upload' : 'Drag & drop your resume'}
          </p>
          <p className="text-xs text-neutral-500 mt-1">or click to browse</p>
        </div>
        <span className="text-xs text-neutral-600 bg-neutral-800 px-3 py-1 rounded-full">
          PDF or DOCX · max 5 MB
        </span>
      </div>

      {validationError && (
        <div className="flex items-center gap-2 mt-2 text-red-400 text-xs">
          <AlertCircle size={13} />
          {validationError}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => handleSelect(e.target.files[0])}
        className="hidden"
        aria-hidden
      />
    </div>
  );
}
