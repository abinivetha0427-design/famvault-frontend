import { useEffect, useId, useRef, useState } from 'react';
import { FileText, Image as ImageIcon, RefreshCw, UploadCloud, X } from 'lucide-react';
import { ALLOWED_ACCEPT } from '../utils/validators';
import { fileKind, formatBytes } from '../utils/format';

/**
 * Drag-and-drop upload zone with click-to-choose, image preview for JPG/PNG
 * and a PDF tile for PDFs. Validation happens in the parent via onFileSelect.
 */
export default function FileDropZone({ file, onFileSelect, onClear, error, disabled = false }) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const inputRef = useRef(null);
  const dragDepth = useRef(0);

  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  const kind = file ? fileKind(file.type, file.name) : null;

  // Object URL for image previews; revoked when the file changes or on unmount.
  useEffect(() => {
    if (!file || kind !== 'image') {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, kind]);

  const pickFromList = (fileList, source) => {
    if (!fileList || fileList.length === 0) return;
    onFileSelect(fileList[0], { multiple: fileList.length > 1, source });
  };

  const handleInputChange = (event) => {
    const picked = event.target.files;
    pickFromList(picked, 'picker');
    // Reset so choosing the same file again still fires "change".
    event.target.value = '';
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepth.current += 1;
    setDragging(true);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepth.current = 0;
    setDragging(false);
    if (disabled) return;
    pickFromList(event.dataTransfer?.files, 'drop');
  };

  const describedBy = error ? errorId : file ? undefined : hintId;

  const dropzoneClasses = [
    'dropzone',
    dragging ? 'is-dragging' : '',
    error ? 'has-error' : '',
    file ? 'has-file' : '',
    disabled ? 'is-disabled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={dropzoneClasses}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid="file-dropzone"
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ALLOWED_ACCEPT}
        className="visually-hidden"
        onChange={handleInputChange}
        disabled={disabled}
        aria-describedby={describedBy}
        aria-invalid={error ? 'true' : undefined}
      />

      {!file ? (
        <label htmlFor={inputId} className="dropzone__empty">
          <span className="dropzone__icon" aria-hidden="true">
            <UploadCloud size={28} />
          </span>
          <span className="dropzone__title">
            Drag &amp; drop your file here, or{' '}
            <span className="dropzone__browse">browse files</span>
          </span>
          <span id={hintId} className="dropzone__hint">
            JPG, PNG or PDF · maximum 5 MB
          </span>
        </label>
      ) : (
        <div className="dropzone__selected">
          <div className="dropzone__preview">
            {kind === 'image' && previewUrl ? (
              <img src={previewUrl} alt={`Preview of ${file.name}`} />
            ) : kind === 'pdf' ? (
              <span className="dropzone__pdf" aria-hidden="true">
                <FileText size={32} />
                <span>PDF</span>
              </span>
            ) : (
              <span className="dropzone__pdf" aria-hidden="true">
                <ImageIcon size={30} />
              </span>
            )}
          </div>

          <div className="dropzone__fileinfo">
            <span className="dropzone__filename" title={file.name}>
              {file.name}
            </span>
            <span className="dropzone__filemeta">
              {formatBytes(file.size)} · {kind === 'pdf' ? 'PDF document' : 'Image'} · Ready to
              upload
            </span>
            <div className="dropzone__fileactions">
              <label htmlFor={inputId} className="btn btn--secondary btn--sm">
                <RefreshCw size={14} aria-hidden="true" />
                Choose another
              </label>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onClear}
                disabled={disabled}
              >
                <X size={14} aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {error ? (
        <p id={errorId} className="field-error dropzone__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
