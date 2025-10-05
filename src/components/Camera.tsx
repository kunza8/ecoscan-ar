import React, { useRef, useEffect, useState, useCallback } from 'react';
import { CameraSettings } from '../types';

interface CameraProps {
  isActive: boolean;
  onCapture: (imageData: string) => void;
  onError: (error: string) => void;
  settings: CameraSettings;
  children?: React.ReactNode;
  autoCapture?: boolean;
  autoCaptureDelay?: number;
}

export const Camera: React.FC<CameraProps> = ({
  isActive,
  onCapture,
  onError,
  settings,
  children,
  autoCapture = false,
  autoCaptureDelay = 3000
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const autoCaptureTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const startStream = useCallback(async () => {
    try {
      setIsInitializing(true);

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: settings.facingMode,
          width: { ideal: settings.resolution.width },
          height: { ideal: settings.resolution.height },
          aspectRatio: { ideal: 21/9 } // Ultra-wide aspect ratio for maximum capture area
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(err => {
            console.error('Video play error:', err);
            onError('Failed to start video playback');
          });
        };
      }

      streamRef.current = stream;
      setIsStreaming(true);
      setHasPermission(true);
      setIsInitializing(false);
    } catch (error) {
      console.error('Camera access error:', error);
      setHasPermission(false);
      setIsInitializing(false);

      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          onError('Camera permission denied. Please allow camera access.');
        } else if (error.name === 'NotFoundError') {
          onError('No camera found. Please check your device.');
        } else if (error.name === 'NotSupportedError') {
          onError('Camera not supported on this device.');
        } else {
          onError(`Camera error: ${error.message}`);
        }
      } else {
        onError('Unknown camera error occurred.');
      }
    }
  }, [settings, onError]);

  const captureImage = useCallback(() => {
    console.log('📷 Capture button clicked', {
      hasVideo: !!videoRef.current,
      hasCanvas: !!canvasRef.current,
      isStreaming,
      videoWidth: videoRef.current?.videoWidth,
      videoHeight: videoRef.current?.videoHeight
    });

    if (!videoRef.current || !canvasRef.current || !isStreaming || isCapturing) {
      onError('Camera not ready for capture');
      return;
    }

    setIsCapturing(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      onError('Canvas context not available');
      return;
    }

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw the current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to base64 image data
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    console.log('📷 Image captured successfully', {
      dataLength: imageData.length,
      dimensions: `${canvas.width}x${canvas.height}`
    });

    onCapture(imageData);

    // Keep button hidden for a moment after capture
    setTimeout(() => {
      setIsCapturing(false);
    }, 2000); // Hide for 2 seconds
  }, [isStreaming, onCapture, onError, isCapturing]);


  // Smart button handler - starts countdown or cancels
  const handleSmartCapture = useCallback(() => {
    if (countdown !== null) {
      // Currently counting down - cancel it
      console.log('🚫 Canceling auto-capture countdown...');
      // Cancel countdown inline
      if (autoCaptureTimeoutRef.current) {
        clearTimeout(autoCaptureTimeoutRef.current);
        autoCaptureTimeoutRef.current = null;
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      setCountdown(null);
    } else if (autoCapture) {
      // Start countdown inline
      console.log('▶️ Starting auto-capture countdown...');
      if (!autoCapture || !isStreaming || countdown !== null) return;

      console.log('🕐 Starting auto-capture countdown...');

      // Start countdown
      let timeLeft = Math.ceil(autoCaptureDelay / 1000);
      setCountdown(timeLeft);

      countdownIntervalRef.current = setInterval(() => {
        timeLeft -= 1;
        setCountdown(timeLeft);

        if (timeLeft <= 0) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          setCountdown(null);
          console.log('📸 Auto-capturing image...');
          captureImage();
        }
      }, 1000);
    } else {
      // Immediate capture (no auto-capture mode)
      console.log('📸 Taking immediate photo...');
      captureImage();
    }
  }, [countdown, autoCapture, isStreaming, autoCaptureDelay, captureImage]);

  // Handle active state changes
  useEffect(() => {
    if (isActive && hasPermission !== false) {
      startStream();
    } else {
      stopStream();
      // Stop auto-capture inline
      if (autoCaptureTimeoutRef.current) {
        clearTimeout(autoCaptureTimeoutRef.current);
        autoCaptureTimeoutRef.current = null;
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      setCountdown(null);
      setIsCapturing(false);
    }

    return () => {
      stopStream();
      // Stop auto-capture inline
      if (autoCaptureTimeoutRef.current) {
        clearTimeout(autoCaptureTimeoutRef.current);
        autoCaptureTimeoutRef.current = null;
      }
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      setCountdown(null);
      setIsCapturing(false);
    };
  }, [isActive, hasPermission, startStream, stopStream]);

  // Check for camera support
  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setHasPermission(false);
      onError('Camera not supported on this browser');
    }
  }, [onError]);

  // Auto-capture is now manually triggered by button click
  // useEffect(() => {
  //   if (autoCapture && isStreaming && isActive && countdown === null) {
  //     // Small delay to ensure camera is stable
  //     const delayTimer = setTimeout(() => {
  //       startAutoCapture();
  //     }, 1000);

  //     return () => clearTimeout(delayTimer);
  //   }
  // }, [autoCapture, isStreaming, isActive, countdown]);

  // Manual capture override with space key
  useEffect(() => {
    if (isActive && isStreaming) {
      const handleSpacePress = (event: KeyboardEvent) => {
        if (event.code === 'Space' && !event.repeat) {
          event.preventDefault();
          // Stop auto-capture if running
          if (autoCaptureTimeoutRef.current) {
            clearTimeout(autoCaptureTimeoutRef.current);
            autoCaptureTimeoutRef.current = null;
          }
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          setCountdown(null);
          captureImage();
        }
      };

      document.addEventListener('keydown', handleSpacePress);
      return () => document.removeEventListener('keydown', handleSpacePress);
    }
  }, [isActive, isStreaming, captureImage]);

  if (hasPermission === false) {
    return (
      <div className="relative w-full h-full bg-gray-900 rounded-lg flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-red-400 text-6xl mb-4">📷</div>
          <h3 className="text-white text-lg font-semibold mb-2">Camera Access Required</h3>
          <p className="text-gray-300 text-sm mb-4">
            Please allow camera access to use the scanner
          </p>
          <button
            onClick={() => {
              setHasPermission(null);
              setIsInitializing(false);
              startStream();
            }}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-cover"
        style={{
          transform: settings.facingMode === 'user' ? 'scaleX(-1)' : 'none'
        }}
      />

      {/* Hidden canvas for image capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Simplified Loading overlay */}
      {isActive && !isStreaming && hasPermission === null && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-3 border-white/30 border-t-white mx-auto mb-4"></div>
            <p className="text-white text-sm">Starting camera...</p>
          </div>
        </div>
      )}

      {/* Enhanced instructions */}
      {autoCapture && isStreaming && countdown === null && (
        <div className="absolute top-4 left-4 right-4 z-10">
          <div className="bg-gradient-to-r from-purple-600/90 to-pink-600/90 backdrop-blur-md text-white p-4 rounded-2xl shadow-xl border border-white/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center animate-pulse">
                <span className="text-lg">🎯</span>
              </div>
              <div>
                <p className="text-sm font-bold">Ready to scan!</p>
                <p className="text-xs opacity-90">Point at any waste item</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AR overlay and controls */}
      {isStreaming && children}

      {/* Simplified countdown */}
      {countdown !== null && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
          <div className="text-center">
            <div className="text-6xl font-bold text-white mb-4">{countdown}</div>
            <div className="bg-white/20 px-4 py-2 rounded-lg">
              <p className="text-white text-sm">Tap to cancel</p>
            </div>
          </div>
        </div>
      )}

      {/* Simplified Capture feedback */}
      {isCapturing && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-30">
          <div className="text-center">
            <div className="text-6xl mb-4">📸</div>
            <div className="bg-white px-4 py-2 rounded-lg shadow-lg">
              <p className="text-gray-800 text-lg font-bold">Processing...</p>
              <p className="text-gray-600 text-sm">Analyzing waste item</p>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced capture button */}
      {isActive && (isStreaming || isInitializing) && (hasPermission === true || hasPermission === null) && !isCapturing && (
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10">
          <div className="relative">
            {/* Glow effect */}
            <div className={`absolute inset-0 rounded-full blur-lg ${
              countdown !== null
                ? 'bg-red-500/50'
                : isStreaming
                  ? 'bg-purple-500/50 animate-pulse'
                  : 'bg-gray-500/50'
            }`}></div>

            <button
              onClick={handleSmartCapture}
              disabled={!isStreaming}
              className={`relative w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all duration-300 transform hover:scale-110 active:scale-95 shadow-2xl ${
                countdown !== null
                  ? 'bg-gradient-to-br from-red-500 to-pink-500 border-red-300 animate-pulse'
                  : isStreaming
                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 border-white hover:from-purple-600 hover:to-pink-600'
                    : 'bg-gradient-to-br from-gray-500 to-gray-600 border-gray-300 opacity-75'
              }`}
              aria-label={countdown !== null ? 'Cancel countdown' : isStreaming ? 'Capture image' : 'Initializing camera...'}
            >
              {/* Inner glow */}
              <div className="absolute inset-2 rounded-full bg-white/20 animate-pulse"></div>

              {countdown !== null ? (
                <span className="relative text-white text-2xl font-bold">✕</span>
              ) : isStreaming ? (
                <span className="relative text-white text-3xl animate-bounce">📸</span>
              ) : (
                <div className="relative animate-spin rounded-full h-8 w-8 border-3 border-white border-t-transparent"></div>
              )}
            </button>

            {/* Enhanced button label */}
            <div className="absolute -bottom-10 left-1/2 transform -translate-x-1/2">
              <div className="bg-black/70 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                <span className="text-white text-sm font-bold">
                  {countdown !== null ? 'Cancel' : isStreaming ? 'Capture' : 'Loading...'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};