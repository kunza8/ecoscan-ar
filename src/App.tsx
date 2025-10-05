import React, { useState, useCallback, useMemo } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Scanner } from './components/Scanner';
import { Results } from './components/Results';
import { DisposalInstructions } from './components/DisposalInstructions';
import { Settings } from './components/Settings';
import { ClassificationResult, CameraSettings } from './types';

type AppView = 'scanner' | 'results' | 'instructions' | 'settings';

function App() {
  const [isOnline] = useState(navigator.onLine);
  const [currentView, setCurrentView] = useState<AppView>('scanner');
  const [scanResult, setScanResult] = useState<ClassificationResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // ULTRA-WIDE camera settings for maximum capture area
  const cameraSettings: CameraSettings = useMemo(() => ({
    facingMode: 'environment',
    resolution: { width: 3840, height: 1080 } // Ultra-wide 21:9 aspect ratio for maximum coverage
  }), []);

  // Handle scan results
  const handleScanResult = useCallback((result: ClassificationResult, image: string) => {
    console.log('📊 Scan completed:', {
      category: result.category,
      confidence: result.confidence,
      detectionsCount: result.detections.length
    });

    setScanResult(result);
    setCapturedImage(image);
    setCurrentView('results');
    setError(null);
  }, []);

  // Handle scan errors
  const handleScanError = useCallback((errorMessage: string) => {
    console.error('🚨 Scan error:', errorMessage);
    setError(errorMessage);
  }, []);

  // Navigate to disposal instructions
  const showInstructions = useCallback(() => {
    if (scanResult) {
      setCurrentView('instructions');
    }
  }, [scanResult]);

  // Start new scan
  const startNewScan = useCallback(() => {
    setScanResult(null);
    setCapturedImage(null);
    setError(null);
    setCurrentView('scanner');
  }, []);

  // Go back to results from instructions
  const backToResults = useCallback(() => {
    setCurrentView('results');
  }, []);

  // Show settings
  const showSettings = useCallback(() => {
    setCurrentView('settings');
  }, []);

  // Close settings
  const closeSettings = useCallback(() => {
    setCurrentView('scanner');
  }, []);

  return (
    <ErrorBoundary>
      <div className="h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-violet-50 flex flex-col overflow-hidden">
        {/* Modern Header */}
        <div className="bg-white/80 backdrop-blur-lg border-b border-purple-200/50 px-4 py-4 safe-area-top flex-shrink-0 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg rotate-3 hover:rotate-0 transition-transform duration-300">
                <span className="text-white text-xl">🌱</span>
              </div>
              <div>
                <h1 className="text-xl font-black bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">EcoScan AR</h1>
                <p className="text-sm text-purple-600 font-semibold">Smart Waste AI</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-purple-100/60 backdrop-blur-sm px-4 py-2 rounded-full shadow-md border border-purple-200">
              <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-purple-500 animate-pulse' : 'bg-red-500'} shadow-sm`}></div>
              <span className="text-sm text-purple-700 font-bold">{isOnline ? 'AI Ready' : 'Offline'}</span>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 relative overflow-y-auto overscroll-contain">
          {currentView === 'scanner' && (
            <div className="h-full flex flex-col">
              {/* Enhanced Scanner Content - Bigger Frame */}
              <div className="flex-1 flex flex-col items-center justify-center p-4">
                <div className="mb-4 text-center">
                  <h2 className="text-2xl font-bold text-gray-800 mb-2">Point & Scan</h2>
                  <p className="text-purple-600 font-medium">Aim camera at any waste item</p>
                </div>

                <div className="relative w-full max-w-8xl aspect-[21/9] max-h-[calc(100vh-180px)]">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-3xl blur-lg"></div>
                  <div className="relative bg-white/90 backdrop-blur-sm rounded-3xl overflow-hidden shadow-2xl border border-white/50 ring-1 ring-purple-200/50">
                    <Scanner
                      onResult={handleScanResult}
                      onError={handleScanError}
                      cameraSettings={cameraSettings}
                      isActive={true}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                  <span>Press space or tap capture button</span>
                </div>
              </div>

              {/* Modern Error Toast */}
              {error && (
                <div className="absolute bottom-24 left-4 right-4 bg-gradient-to-r from-red-500 to-pink-500 text-white p-4 rounded-2xl shadow-2xl backdrop-blur-lg border border-white/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                        <span className="text-lg">⚠️</span>
                      </div>
                      <span className="text-sm font-medium">{error}</span>
                    </div>
                    <button
                      onClick={() => setError(null)}
                      className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentView === 'results' && scanResult && (
            <div className="h-full">
              <Results
                result={scanResult}
                capturedImage={capturedImage || undefined}
                onNewScan={startNewScan}
                onViewInstructions={showInstructions}
              />
            </div>
          )}

          {currentView === 'instructions' && scanResult && (
            <div className="h-full">
              <DisposalInstructions
                result={scanResult}
                onBack={backToResults}
                onNewScan={startNewScan}
              />
            </div>
          )}

          {currentView === 'settings' && (
            <div className="h-full">
              <Settings onClose={closeSettings} />
            </div>
          )}
        </div>

        {/* Modern Bottom Navigation */}
        <div className="bg-white/90 backdrop-blur-lg border-t border-purple-200/50 px-6 py-4 safe-area-bottom flex-shrink-0 shadow-lg">
          <div className="flex items-center justify-around">
            <button
              onClick={startNewScan}
              className={`flex flex-col items-center p-3 rounded-2xl transition-all duration-300 transform hover:scale-105 ${
                currentView === 'scanner'
                  ? 'text-purple-600 bg-gradient-to-br from-purple-50 to-pink-50 shadow-md border border-purple-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <div className={`p-2 rounded-xl mb-1 ${currentView === 'scanner' ? 'bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg' : ''}`}>
                <span className={`text-xl ${currentView === 'scanner' ? 'text-white' : ''}`}>📸</span>
              </div>
              <span className="text-xs font-bold">Scanner</span>
            </button>

            {scanResult && (
              <button
                onClick={() => setCurrentView('results')}
                className={`flex flex-col items-center p-3 rounded-2xl transition-all duration-300 transform hover:scale-105 ${
                  currentView === 'results'
                    ? 'text-cyan-600 bg-gradient-to-br from-cyan-50 to-blue-50 shadow-md border border-cyan-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <div className={`p-2 rounded-xl mb-1 ${currentView === 'results' ? 'bg-gradient-to-br from-cyan-500 to-blue-500 shadow-lg' : ''}`}>
                  <span className={`text-xl ${currentView === 'results' ? 'text-white' : ''}`}>📊</span>
                </div>
                <span className="text-xs font-bold">Results</span>
              </button>
            )}

            {scanResult && (
              <button
                onClick={showInstructions}
                className={`flex flex-col items-center p-3 rounded-2xl transition-all duration-300 transform hover:scale-105 ${
                  currentView === 'instructions'
                    ? 'text-orange-600 bg-gradient-to-br from-orange-50 to-amber-50 shadow-md border border-orange-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <div className={`p-2 rounded-xl mb-1 ${currentView === 'instructions' ? 'bg-gradient-to-br from-orange-500 to-amber-500 shadow-lg' : ''}`}>
                  <span className={`text-xl ${currentView === 'instructions' ? 'text-white' : ''}`}>📋</span>
                </div>
                <span className="text-xs font-bold">Guide</span>
              </button>
            )}

            <button
              onClick={showSettings}
              className={`flex flex-col items-center p-3 rounded-2xl transition-all duration-300 transform hover:scale-105 ${
                currentView === 'settings'
                  ? 'text-purple-600 bg-gradient-to-br from-purple-50 to-pink-50 shadow-md border border-purple-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <div className={`p-2 rounded-xl mb-1 ${currentView === 'settings' ? 'bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg' : ''}`}>
                <span className={`text-xl ${currentView === 'settings' ? 'text-white' : ''}`}>⚙️</span>
              </div>
              <span className="text-xs font-bold">Settings</span>
            </button>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default App;