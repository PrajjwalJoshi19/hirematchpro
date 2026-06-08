/**
 * useAnalysis.js
 *
 * Custom hook that manages the state and API call for a resume analysis request.
 *
 * Status values:
 *   'idle'      — no analysis running, form is ready for input
 *   'uploading' — FormData sent, PDF is being transmitted to server
 *   'analyzing' — PDF received, Gemini is processing (simulated transition after 2s)
 *   'success'   — analysis complete, result is populated
 *   'error'     — something failed, error message is populated
 *
 * Why a custom hook instead of state in AnalysisPage?
 *   The loading state logic (status transitions, error clearing, submit function)
 *   is reusable. Keeping it in a hook also keeps the component function clean.
 */

import { useState } from 'react';
import api from '../services/api.js';

/**
 * @returns {{
 *   status: 'idle' | 'uploading' | 'analyzing' | 'success' | 'error',
 *   result: Object | null,
 *   error: string | null,
 *   submit: (formData: FormData) => Promise<void>,
 *   reset: () => void
 * }}
 */
const useAnalysis = () => {
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  /**
   * Submits a FormData object to POST /api/v1/resume/analyze.
   * Transitions through uploading → analyzing → success/error.
   *
   * @param {FormData} formData - contains 'resume' file + text fields
   */
  const submit = async (formData) => {
    // Clear previous error state before new attempt
    setError(null);
    setResult(null);

    // Immediately show uploading state — the PDF is being sent over the network
    setStatus('uploading');

    // After 2.5 seconds, transition to 'analyzing' to indicate
    // the PDF arrived and Gemini is now processing it.
    // This is a UX simulation — we cannot know the exact moment
    // the server received the file vs when Gemini started responding.
    const analyzingTimer = setTimeout(() => {
      // Only transition if still in uploading state
      // (don't override success/error if the request finished quickly)
      setStatus(prev => prev === 'uploading' ? 'analyzing' : prev);
    }, 2500);

    try {
      // POST the FormData to the analyze endpoint.
      // Axios detects FormData and automatically sets Content-Type: multipart/form-data.
      // The api.js request interceptor automatically adds the Authorization header.
      const response = await api.post('/resume/analyze', formData);

      // Cancel the analyzing timer if request finished before 2.5s
      clearTimeout(analyzingTimer);

      // response.data.data.analysis is the saved Analysis document from MongoDB
      // It contains both the metadata (jobTitle, versionLabel) and result (Gemini JSON)
      setResult(response.data.data.analysis);
      setStatus('success');

    } catch (err) {
      clearTimeout(analyzingTimer);

      // err.response?.data?.message is our backend's error message format
      // The fallback covers network errors (server down, Render.com sleeping)
      const errorMessage = err.response?.data?.message
        || 'Failed to connect to the server. Please check your connection and try again.';

      setError(errorMessage);
      setStatus('error');
    }
  };

  /**
   * Resets the hook back to idle state.
   * Called when user clicks "Try Again" after an error.
   */
  const reset = () => {
    setStatus('idle');
    setResult(null);
    setError(null);
  };

  return { status, result, error, submit, reset };
};

export default useAnalysis;