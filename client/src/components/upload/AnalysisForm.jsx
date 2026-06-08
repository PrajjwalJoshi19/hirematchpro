/**
 * AnalysisForm.jsx
 *
 * The main form on AnalysisPage.
 * Contains: DropZone, job description textarea, job title input,
 * version label input, and the submit button.
 *
 * Props:
 *   onSubmit  — async function from useAnalysis hook, accepts FormData
 *   isLoading — boolean, true when status is uploading or analyzing
 *   error     — string | null, error message from the last failed attempt
 */

import { useState } from 'react';
import DropZone from './DropZone.jsx';
import Button from '../ui/Button.jsx';
import Input from '../ui/Input.jsx';
import { AlertCircle } from 'lucide-react';

/**
 * @param {{
 *   onSubmit: (formData: FormData) => void,
 *   isLoading: boolean,
 *   error: string | null
 * }} props
 */
const AnalysisForm = ({ onSubmit, isLoading, error }) => {
  // File state lifted to this component so we can disable the button
  const [pdfFile, setPdfFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [versionLabel, setVersionLabel] = useState('');
  const [validationError, setValidationError] = useState(null);

  // Called by DropZone whenever a file is selected or removed
  const handleFileChange = (file) => {
    setPdfFile(file);
    setValidationError(null);
  };

  const handleSubmit = () => {
    // Client-side validation before making the API call
    if (!pdfFile) {
      setValidationError('Please upload your resume PDF before analyzing.');
      return;
    }

    // Build FormData — matches what our Multer middleware expects on the server
    const formData = new FormData();

    // 'resume' must match the field name in upload.single('resume') on the server
    formData.append('resume', pdfFile);

    // Text fields — Multer parses these into req.body alongside req.file
    formData.append('jobDescription', jobDescription);
    formData.append('jobTitle', jobTitle || 'General');
    formData.append('versionLabel', versionLabel || 'v1');

    // Call the submit function from useAnalysis hook
    onSubmit(formData);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Page heading */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#FAFAFA]">Analyze Your Resume</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Upload your resume and paste a job description to get your ATS score and personalized recommendations.
        </p>
      </div>

      <div className="space-y-6">
        {/* PDF Upload Section */}
        <div>
          <p className="text-sm font-medium text-[#9CA3AF] mb-2">Resume PDF</p>
          <DropZone onFileChange={handleFileChange} />
          {validationError && (
            <div className="flex items-center gap-2 mt-2">
              <AlertCircle size={14} className="text-[#EF4444]" />
              <p className="text-xs text-[#EF4444]">{validationError}</p>
            </div>
          )}
        </div>

        {/* Job Description Textarea */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-[#9CA3AF]">
            Paste the Job Description
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here. Include requirements, responsibilities, and qualifications for the most accurate analysis..."
            rows={8}
            className="
              w-full px-4 py-3 rounded-lg resize-y
              bg-[#1A1830] text-[#FAFAFA] text-sm font-outfit
              placeholder:text-[#6B7280]
              border border-[#2D2B4E]
              focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]
              outline-none transition-colors duration-200
              min-h-[160px]
            "
          />
          <p className="text-xs text-[#6B7280]">
            Leave empty to analyze against general software engineering standards.
          </p>
        </div>

        {/* Job Title and Version Label — side by side on wider screens */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Job Title"
            placeholder="e.g. Software Engineer, Backend Developer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            helperText="Used to group your resume versions in history"
          />
          <Input
            label="Version Label"
            placeholder="v1"
            value={versionLabel}
            onChange={(e) => setVersionLabel(e.target.value)}
            helperText="Optional — helps track iterations over time"
          />
        </div>

        {/* API error from previous failed attempt */}
        {error && (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/20">
            <AlertCircle size={16} className="text-[#EF4444] flex-shrink-0 mt-0.5" />
            <p className="text-sm text-[#EF4444]">{error}</p>
          </div>
        )}

        {/* Submit Button — full width, disabled without PDF */}
        <Button
          variant="primary"
          loading={isLoading}
          disabled={!pdfFile}
          onClick={handleSubmit}
          className="w-full py-3 text-base"
        >
          {isLoading ? 'Analyzing...' : 'Analyze My Resume'}
        </Button>
      </div>
    </div>
  );
};

export default AnalysisForm;