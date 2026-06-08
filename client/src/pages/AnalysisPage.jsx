/**
 * AnalysisPage.jsx
 *
 * The main protected page for running a resume analysis.
 *
 * State machine:
 *   idle / error  → show AnalysisForm
 *   uploading / analyzing → show LoadingAnalysis
 *   success       → navigate to /results with analysis data in router state
 *
 * The useAnalysis hook manages the API call and status transitions.
 * AnalysisForm receives onSubmit and isLoading — it does not call the hook directly.
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAnalysis from '../hooks/useAnalysis.js';
import AnalysisForm from '../components/upload/AnalysisForm.jsx';
import LoadingAnalysis from '../components/upload/LoadingAnalysis.jsx';

const AnalysisPage = () => {
  const navigate = useNavigate();
  const { status, result, error, submit, reset } = useAnalysis();

  // When analysis succeeds, navigate to results page
  // We pass the analysis object via React Router state —
  // ResultsPage reads it with useLocation().state
  useEffect(() => {
    if (status === 'success' && result) {
      navigate('/results', {
        state: { analysis: result },
        // replace: false keeps /analyze in history so user can go back
      });
    }
  }, [status, result, navigate]);

  const isLoading = status === 'uploading' || status === 'analyzing';
  const showForm = status === 'idle' || status === 'error';

  return (
    <div className="min-h-screen bg-[#06050E] py-10 px-4">
      {showForm && (
        <AnalysisForm
          onSubmit={submit}
          isLoading={isLoading}
          error={error}
          onReset={reset}
        />
      )}

      {isLoading && <LoadingAnalysis />}
    </div>
  );
};

export default AnalysisPage;