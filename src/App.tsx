import { useState } from 'react';
import { Landing } from './components/Landing';
import { Dashboard } from './components/Dashboard';
import { LoadingScreen } from './components/LoadingScreen';
import { Results } from './components/Results';
import { placeholderResult, type AnalysisResult } from './data/placeholder';
import { analyzeCsv } from './lib/analyzeCsv';

type View = 'landing' | 'dashboard' | 'loading' | 'results';

export default function App() {
  const [view, setView] = useState<View>('landing');
  const [analysisCompleted, setAnalysisCompleted] = useState(false);
  const [result, setResult] = useState<AnalysisResult>(placeholderResult);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  return (
    <>
      {view === 'landing' && (
        <Landing
          onPrimary={() => setView('dashboard')}
          onSecondary={() => {
            setResult(placeholderResult);
            setAnalysisCompleted(false);
            setAnalysisError(null);
            setView('results');
          }}
        />
      )}

      {view === 'dashboard' && (
        <Dashboard
          onBack={() => setView('landing')}
          onAnalyze={(file) => {
            setPendingFile(file);
            setAnalysisError(null);
            setView('loading');
          }}
          error={analysisError}
        />
      )}

      {view === 'loading' && (
        <LoadingScreen
          onComplete={async () => {
            if (!pendingFile) return;
            try {
              const csv = await pendingFile.text();
              setResult(analyzeCsv(csv, pendingFile.name));
              setAnalysisCompleted(true);
              setView('results');
            } catch (error) {
              setAnalysisError(error instanceof Error ? error.message : 'This CSV could not be analyzed.');
              setView('dashboard');
            }
          }}
        />
      )}

      {view === 'results' && (
        <Results
          result={result}
          analysisCompleted={analysisCompleted}
          onNewAnalysis={() => {
            setAnalysisCompleted(false);
            setAnalysisError(null);
            setView('dashboard');
          }}
          onBack={() => setView('landing')}
        />
      )}
    </>
  );
}
