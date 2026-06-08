/**
 * DropZone.jsx
 *
 * Drag-and-drop PDF upload area built with react-dropzone.
 *
 * Visual states:
 *   - Default: dashed violet border, cloud icon, text instructions
 *   - Drag over: brighter border and background to indicate valid drop target
 *   - File selected: file icon, name, size, remove button
 *   - Error: red message below the zone
 *
 * Props:
 *   onFileChange — called with the File object when a valid PDF is selected,
 *                  or null when the file is removed
 */

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { CloudUpload, FileText, X, AlertCircle } from 'lucide-react';

/**
 * Format bytes to human-readable string.
 * @param {number} bytes
 * @returns {string} e.g. "245.3 KB"
 */
const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * @param {{ onFileChange: (file: File | null) => void }} props
 */
const DropZone = ({ onFileChange }) => {
  // selectedFile: the File object chosen by the user, or null
  const [selectedFile, setSelectedFile] = useState(null);
  // dropError: validation error message shown below the zone
  const [dropError, setDropError] = useState(null);

  // useCallback memoizes this function so useDropzone doesn't re-create it on every render
  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    // Clear previous error
    setDropError(null);

    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]; // we only allow maxFiles: 1
      setSelectedFile(file);
      onFileChange(file); // notify parent (AnalysisForm)
    }

    if (rejectedFiles.length > 0) {
      // rejectedFiles[0].errors[0].code tells us WHY it was rejected
      const code = rejectedFiles[0].errors[0].code;

      if (code === 'file-invalid-type') {
        setDropError('Only PDF files are accepted. Please select a .pdf file.');
      } else if (code === 'file-too-large') {
        setDropError('File is too large. Maximum allowed size is 5MB.');
      } else {
        setDropError(`File rejected: ${rejectedFiles[0].errors[0].message}`);
      }
    }
  }, [onFileChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    // react-dropzone v12+ accept format: MIME type mapped to extensions
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB in bytes
  });

  // Remove the selected file and reset to default state
  const handleRemoveFile = (e) => {
    // Stop propagation prevents the click from reaching getRootProps
    // which would re-open the file picker
    e.stopPropagation();
    setSelectedFile(null);
    setDropError(null);
    onFileChange(null); // notify parent that file was removed
  };

  return (
    <div>
      {/* Drop Zone Container */}
      <div
        {...getRootProps()}
        className={`
          relative min-h-[160px] rounded-xl
          border-2 border-dashed
          flex flex-col items-center justify-center gap-3
          cursor-pointer transition-all duration-200 p-6
          ${isDragActive
            ? 'border-[#A78BFA] bg-[#8B5CF6]/10'
            : selectedFile
              ? 'border-[#8B5CF6] bg-[#8B5CF6]/5'
              : 'border-[#8B5CF6]/50 bg-[#100F1C] hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/5'
          }
        `}
      >
        {/* Hidden file input — react-dropzone manages this */}
        <input {...getInputProps()} />

        {selectedFile ? (
          // ── File Selected State ──────────────────────────────────────────
          <div className="flex items-center gap-3 w-full max-w-sm">
            {/* File icon */}
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-[#8B5CF6]/20 flex items-center justify-center">
              <FileText size={20} className="text-[#8B5CF6]" />
            </div>

            {/* File name and size */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#FAFAFA] truncate">
                {selectedFile.name}
              </p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>

            {/* Remove button */}
            <button
              onClick={handleRemoveFile}
              className="flex-shrink-0 w-7 h-7 rounded-full bg-[#1A1830] hover:bg-[#EF4444]/20 flex items-center justify-center transition-colors duration-200"
              aria-label="Remove file"
            >
              <X size={14} className="text-[#9CA3AF] hover:text-[#EF4444]" />
            </button>
          </div>

        ) : (
          // ── Default / Drag Active State ──────────────────────────────────
          <>
            {/* Cloud upload icon */}
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDragActive ? 'bg-[#8B5CF6]/20' : 'bg-[#1A1830]'}`}>
              <CloudUpload
                size={24}
                className={isDragActive ? 'text-[#A78BFA]' : 'text-[#8B5CF6]'}
              />
            </div>

            {/* Primary text */}
            <div className="text-center">
              <p className="text-sm font-medium text-[#FAFAFA]">
                {isDragActive
                  ? 'Drop your PDF here'
                  : 'Drop your resume PDF here or click to browse'
                }
              </p>
              {/* Subtext */}
              <p className="text-xs text-[#6B7280] mt-1">
                PDF only · Maximum file size 5MB
              </p>
            </div>
          </>
        )}
      </div>

      {/* Error message below zone */}
      {dropError && (
        <div className="flex items-center gap-2 mt-2">
          <AlertCircle size={14} className="text-[#EF4444] flex-shrink-0" />
          <p className="text-xs text-[#EF4444]">{dropError}</p>
        </div>
      )}
    </div>
  );
};

export default DropZone;
