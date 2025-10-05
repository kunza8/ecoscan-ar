import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Camera } from './Camera';
import { AROverlay } from './AROverlay';
import { ScannerState, DetectionResult, ClassificationResult, CameraSettings } from '../types';
import { createVisionService } from '../services/visionAPI';
import { cocoDetectionService } from '../services/cocoDetection';
import { barcodeScanner } from '../services/barcodeScanner';
import { colorAnalyzer } from '../utils/colorAnalysis';
import { wasteClassifier } from '../services/classification';

interface ScannerProps {
  onResult: (result: ClassificationResult, capturedImage: string) => void;
  onError: (error: string) => void;
  cameraSettings?: CameraSettings;
  isActive: boolean;
}

export const Scanner: React.FC<ScannerProps> = ({
  onResult,
  onError,
  cameraSettings = {
    facingMode: 'environment',
    resolution: { width: 1280, height: 720 }
  },
  isActive
}) => {
  const [state, setState] = useState<ScannerState>({
    isScanning: false,
    hasPermission: true,
    error: null,
    detections: [],
    classification: null,
    capturedImage: null
  });

  const [scanProgress, setScanProgress] = useState<{
    current: number;
    total: number;
    stage: string;
  }>({ current: 0, total: 5, stage: 'Initializing' });

  // Service instances
  const visionService = useRef(createVisionService());
  const abortController = useRef<AbortController | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortController.current) {
        abortController.current.abort();
      }
    };
  }, []);

  // Handle camera capture
  const handleCapture = useCallback(async (imageData: string) => {
    if (state.isScanning) return;

    console.log('🔍 Starting AI scan...', {
      imageDataLength: imageData.length,
      hasGoogleVisionKey: !!process.env.REACT_APP_GOOGLE_VISION_API_KEY,
      googleVisionKey: process.env.REACT_APP_GOOGLE_VISION_API_KEY?.substring(0, 10) + '...'
    });

    setState(prev => ({
      ...prev,
      isScanning: true,
      error: null,
      detections: [],
      classification: null,
      capturedImage: imageData
    }));

    setScanProgress({ current: 0, total: 5, stage: 'Starting scan...' });

    // Cancel any previous scan
    if (abortController.current) {
      abortController.current.abort();
    }
    abortController.current = new AbortController();

    try {

      // Run all detection services with extended timeout for better results
      const detectionResults = await Promise.race([
        runDetectionSuite(
          imageData,
          abortController.current.signal,
          setScanProgress,
          visionService.current
        ),
        new Promise<{detections: DetectionResult[], colorAnalysis: any}>((_, reject) =>
          setTimeout(() => reject(new Error('Detection suite timeout - taking too long')), 60000) // 60 second extended timeout
        )
      ]);

      // Classify results
      setScanProgress({ current: 4, total: 5, stage: 'Classifying waste...' });
      const classification = wasteClassifier.classifyWaste(
        detectionResults.detections,
        detectionResults.colorAnalysis,
        imageData
      );

      setScanProgress({ current: 5, total: 5, stage: 'Complete!' });

      // Update state with results
      setState(prev => ({
        ...prev,
        isScanning: false,
        detections: detectionResults.detections,
        classification
      }));


      // Call result handler
      onResult(classification, imageData);

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // Scan was cancelled
        setState(prev => ({ ...prev, isScanning: false }));
        return;
      }

      const errorMessage = error instanceof Error ? error.message : 'Unknown scanning error';
      console.error('Scanning error:', error);

      setState(prev => ({
        ...prev,
        isScanning: false,
        error: errorMessage
      }));


      onError(errorMessage);
    }
  }, [state.isScanning, onResult, onError]);

  // Handle camera errors
  const handleCameraError = useCallback((error: string) => {
    setState(prev => ({ ...prev, error, hasPermission: false }));
    onError(error);
  }, [onError]);

  // Cancel current scan
  const cancelScan = useCallback(() => {
    if (abortController.current) {
      abortController.current.abort();
    }
    setState(prev => ({ ...prev, isScanning: false }));
  }, []);

  return (
    <div className="relative w-full h-full">
      <Camera
        isActive={isActive}
        onCapture={handleCapture}
        onError={handleCameraError}
        settings={cameraSettings}
        autoCapture={true}
        autoCaptureDelay={3000}
      >
        {/* AR Overlay */}
        <AROverlay
          detections={state.detections}
          classification={state.classification}
          isScanning={state.isScanning}
        />

        {/* Scanning Progress */}
        {state.isScanning && (
          <ScanningProgress
            progress={scanProgress}
            onCancel={cancelScan}
          />
        )}

        {/* Error Display */}
        {state.error && !state.isScanning && (
          <ErrorDisplay
            error={state.error}
            onRetry={() => setState(prev => ({ ...prev, error: null }))}
          />
        )}
      </Camera>
    </div>
  );
};

// Scanning progress component
const ScanningProgress: React.FC<{
  progress: { current: number; total: number; stage: string };
  onCancel: () => void;
}> = ({ progress, onCancel }) => {
  const percentage = Math.min((progress.current / progress.total) * 100, 100);

  return (
    <div className="absolute inset-x-4 bottom-4 bg-black bg-opacity-90 rounded-lg p-4 text-white">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium">{progress.stage}</span>
        <button
          onClick={onCancel}
          className="text-gray-300 hover:text-white transition-colors p-1"
          aria-label="Cancel scan"
        >
          ✕
        </button>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-600 rounded-full h-3 mb-2 overflow-hidden">
        <div
          className="bg-gradient-to-r from-blue-500 to-blue-400 h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Progress text */}
      <div className="flex justify-between items-center text-xs text-gray-300">
        <span>Progress: {Math.round(percentage)}%</span>
        <span>Step {Math.ceil(progress.current)} of {progress.total}</span>
      </div>
    </div>
  );
};

// Error display component
const ErrorDisplay: React.FC<{
  error: string;
  onRetry: () => void;
}> = ({ error, onRetry }) => {
  return (
    <div className="absolute inset-4 bg-red-900 bg-opacity-90 rounded-lg flex items-center justify-center">
      <div className="text-center p-6">
        <div className="text-red-400 text-4xl mb-4">⚠️</div>
        <h3 className="text-white text-lg font-semibold mb-2">Scan Failed</h3>
        <p className="text-red-200 text-sm mb-4 max-w-sm">{error}</p>
        <button
          onClick={onRetry}
          className="btn-primary"
        >
          Try Again
        </button>
      </div>
    </div>
  );
};

// Main detection suite function
async function runDetectionSuite(
  imageData: string,
  signal: AbortSignal,
  onProgress: (progress: { current: number; total: number; stage: string }) => void,
  visionService: any
): Promise<{
  detections: DetectionResult[];
  colorAnalysis: any;
}> {
  const allDetections: DetectionResult[] = [];
  let colorAnalysis = null;

  console.log('🤖 Starting detection suite...', {
    hasVisionService: !!visionService,
    imageLength: imageData.length,
    isAborted: signal.aborted
  });

  onProgress({ current: 1, total: 5, stage: 'Starting AI analysis...' });

  // Service names for progress tracking
  const serviceNames = ['Google Vision', 'Color Analysis', 'Object Detection', 'Barcode Scanner', 'Text Recognition'];

  // Run ALL detection services in parallel for maximum speed
  const detectionPromises = [
    // Google Vision API (fastest, most accurate)
    visionService.analyzeImage(imageData).catch((error: any) => {
      console.warn('Google Vision failed:', error);
      return [];
    }),

    // Color analysis (very fast)
    colorAnalyzer.analyzeImage(imageData).catch((error: any) => {
      console.warn('Color analysis failed:', error);
      return null;
    }),

    // COCO-SSD detection (load model if needed, then detect)
    (async () => {
      try {
        if (!cocoDetectionService.isModelLoaded()) {
          await cocoDetectionService.loadModel();
        }
        return await cocoDetectionService.detectObjects(imageData);
      } catch (error: any) {
        console.warn('COCO-SSD failed:', error);
        return [];
      }
    })(),

    // Barcode scanning (parallel)
    barcodeScanner.scanWithRetries(imageData, 1).catch((error: any) => {
      console.warn('Barcode scanning failed:', error);
      return [];
    }),

    // OCR detection (parallel)
    runOCR(imageData).catch((error: any) => {
      console.warn('OCR failed:', error);
      return [];
    })
  ];

  onProgress({ current: 2, total: 5, stage: 'AI models processing...' });

  // Wait for all detection services to complete with progressive updates
  const results = [];
  let completedServices = 0;

  // Wait for each service with timeout and update progress
  for (let i = 0; i < detectionPromises.length; i++) {
    try {
      // Extended timeout for better processing results
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const timeoutMs = isMobile ? 15000 : 20000; // 15 seconds on mobile, 20 seconds on desktop
      const result = await Promise.race([
        detectionPromises[i],
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error(`Service timeout: ${serviceNames[i]}`)), timeoutMs)
        )
      ]);

      results.push(result);
      completedServices++;

      const progressValue = 2 + (completedServices / detectionPromises.length);
      onProgress({
        current: progressValue,
        total: 5,
        stage: `${serviceNames[i]} complete (${completedServices}/${detectionPromises.length})`
      });

      console.log(`✅ ${serviceNames[i]} completed:`, result);

    } catch (error) {
      console.warn(`⚠️ ${serviceNames[i]} failed:`, error);
      // Push empty result to continue
      results.push([]);
      completedServices++;

      const progressValue = 2 + (completedServices / detectionPromises.length);
      onProgress({
        current: progressValue,
        total: 5,
        stage: `${serviceNames[i]} failed - continuing... (${completedServices}/${detectionPromises.length})`
      });
    }

    if (signal.aborted) throw new Error('AbortError');

    // Small delay to show each step
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  const [visionResults, colorResults, cocoResults, barcodeResults, ocrResults] = results;

  // Ensure we have valid arrays (fallback for failed services)
  const safeVisionResults = Array.isArray(visionResults) ? visionResults : [];
  const safeColorResults = colorResults || null;
  const safeCocoResults = Array.isArray(cocoResults) ? cocoResults : [];
  const safeBarcodeResults = Array.isArray(barcodeResults) ? barcodeResults : [];
  const safeOcrResults = Array.isArray(ocrResults) ? ocrResults : [];

  console.log('🎯 Detection results:', {
    visionResults: safeVisionResults.length,
    colorResults: !!safeColorResults,
    cocoResults: safeCocoResults.length,
    barcodeResults: safeBarcodeResults.length,
    ocrResults: safeOcrResults.length,
    totalDetections: safeVisionResults.length + safeCocoResults.length + safeBarcodeResults.length + safeOcrResults.length,
    isAborted: signal.aborted
  });

  if (signal.aborted) throw new Error('AbortError');

  onProgress({ current: 4, total: 5, stage: 'Combining results...' });

  // Combine all detection results using safe arrays
  allDetections.push(...safeVisionResults);
  allDetections.push(...safeCocoResults);
  allDetections.push(...safeBarcodeResults);

  // Only add OCR results if Google Vision didn't already detect text
  const hasTextDetections = safeVisionResults.some((d: any) => d.label && d.label.startsWith('Text:'));
  if (!hasTextDetections && safeOcrResults.length > 0) {
    allDetections.push(...safeOcrResults);
  }

  colorAnalysis = safeColorResults;

  // Add color analysis as detection if warning colors found
  if (colorAnalysis && colorAnalysis.hasWarningColors) {
    const colorDetection = {
      label: `Warning colors detected (${colorAnalysis.warningColorPercentage.toFixed(1)}%)`,
      confidence: Math.min(colorAnalysis.warningColorPercentage / 20, 1),
      source: 'color-analysis' as const
    };
    if (colorDetection.confidence > 0.1) {
      allDetections.push(colorDetection);
    }
  }

  onProgress({ current: 5, total: 5, stage: 'Analysis complete!' });

  return {
    detections: allDetections,
    colorAnalysis
  };
}

// OCR function using Tesseract.js
async function runOCR(imageData: string): Promise<DetectionResult[]> {
  try {
    // Dynamically import Tesseract.js
    const Tesseract = await import('tesseract.js');

    const { data: { text, confidence } } = await Tesseract.recognize(imageData, 'eng', {
      logger: () => {} // Disable logging
    });

    if (text.trim().length > 3) {
      return [{
        label: `Text: "${text.trim()}"`,
        confidence: confidence / 100,
        source: 'ocr'
      }];
    }
  } catch (error) {
    console.warn('Tesseract OCR error:', error);
  }

  return [];
}
