import React, { useMemo } from 'react';
import { AROverlayProps, DetectionResult, WasteCategory } from '../types';

interface OverlayBox {
  detection: DetectionResult;
  color: string;
  borderClass: string;
  position: { x: number; y: number; width: number; height: number };
}

export const AROverlay: React.FC<AROverlayProps> = ({
  detections,
  classification,
  isScanning
}) => {
  // Create overlay boxes for detections with bounding boxes
  const overlayBoxes: OverlayBox[] = useMemo(() => {
    return detections
      .filter(detection => detection.bbox)
      .map(detection => {
        const category = getDetectionCategory(detection, classification?.category);
        const { color, borderClass } = getCategoryStyle(category);

        return {
          detection,
          color,
          borderClass,
          position: detection.bbox!
        };
      });
  }, [detections, classification]);

  // Get main classification overlay
  const mainOverlay = useMemo(() => {
    if (!classification) return null;

    const { color, borderClass, bgClass } = getCategoryStyle(classification.category);
    return { color, borderClass, bgClass, classification };
  }, [classification]);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Main classification overlay */}
      {mainOverlay && !isScanning && (
        <div className={`absolute inset-4 rounded-lg ${mainOverlay.borderClass}`}>
          {/* Classification badge */}
          <div className={`absolute top-2 left-2 px-3 py-1 rounded-full ${mainOverlay.bgClass} text-white font-semibold text-sm shadow-lg`}>
            {formatCategoryName(mainOverlay.classification.category)}
            <span className="ml-2 text-xs opacity-90">
              {(mainOverlay.classification.confidence * 100).toFixed(0)}%
            </span>
          </div>

          {/* Directional arrows for guidance */}
          <DirectionalArrows category={mainOverlay.classification.category} />
        </div>
      )}

      {/* Individual detection boxes */}
      {overlayBoxes.map((box, index) => (
        <DetectionBox key={index} box={box} isScanning={isScanning} />
      ))}

      {/* Scanning indicators */}
      {isScanning && <ScanningOverlay />}

      {/* Corner scanning frame */}
      <ScanningFrame isActive={isScanning} />
    </div>
  );
};

// Individual detection box component
const DetectionBox: React.FC<{ box: OverlayBox; isScanning: boolean }> = ({ box, isScanning }) => {
  const { detection, color, borderClass, position } = box;

  return (
    <div
      className={`absolute ${borderClass} rounded ${isScanning ? 'animate-pulse' : ''}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        width: `${position.width}px`,
        height: `${position.height}px`
      }}
    >
      {/* Detection label */}
      {!isScanning && (
        <div
          className="absolute -top-6 left-0 px-2 py-1 rounded text-xs font-medium text-white shadow-md max-w-48 truncate"
          style={{ backgroundColor: color }}
        >
          {formatDetectionLabel(detection.label)}
          <span className="ml-1 opacity-75">
            {(detection.confidence * 100).toFixed(0)}%
          </span>
        </div>
      )}

      {/* Detection source indicator */}
      {!isScanning && (
        <div className="absolute -bottom-4 right-0 text-xs text-gray-600 bg-white bg-opacity-80 px-1 py-0.5 rounded">
          {formatSourceName(detection.source)}
        </div>
      )}
    </div>
  );
};

// Directional arrows component
const DirectionalArrows: React.FC<{ category: WasteCategory }> = ({ category }) => {
  const getArrowDirection = (category: WasteCategory) => {
    switch (category) {
      case 'toxic':
        return { direction: '⚠️', text: 'Handle with care', position: 'top-1/2 right-4' };
      case 'eco':
        return { direction: '♻️', text: 'Recyclable', position: 'top-1/2 left-4' };
      default:
        return { direction: '❓', text: 'Unknown', position: 'top-1/2 left-1/2' };
    }
  };

  const arrow = getArrowDirection(category);

  return (
    <div className={`absolute ${arrow.position} transform -translate-y-1/2 -translate-x-1/2`}>
      <div className="text-center animate-bounce-slow">
        <div className="text-2xl mb-1">{arrow.direction}</div>
        <div className="text-xs text-white bg-black bg-opacity-50 px-2 py-1 rounded">
          {arrow.text}
        </div>
      </div>
    </div>
  );
};

// Scanning overlay component
const ScanningOverlay: React.FC = () => {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      {/* Scanning animation */}
      <div className="relative">
        <div className="w-16 h-16 border-4 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-blue-400 text-xl">🔍</div>
        </div>
      </div>

      {/* Scanning text */}
      <div className="absolute bottom-1/3 left-1/2 transform -translate-x-1/2 text-center">
        <div className="text-white text-lg font-semibold bg-black bg-opacity-50 px-4 py-2 rounded-lg">
          Analyzing...
        </div>
        <div className="text-white text-sm mt-2 bg-black bg-opacity-30 px-3 py-1 rounded">
          AI Detection in Progress
        </div>
      </div>
    </div>
  );
};

// Scanning frame component
const ScanningFrame: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const cornerClass = isActive
    ? 'border-blue-400 animate-pulse-slow'
    : 'border-gray-400 opacity-50';

  const cornerSize = 'w-8 h-8';
  const borderWidth = 'border-4';

  return (
    <div className="absolute inset-4">
      {/* Top-left corner */}
      <div className={`absolute top-0 left-0 ${cornerSize} ${borderWidth} ${cornerClass} border-r-0 border-b-0`}></div>

      {/* Top-right corner */}
      <div className={`absolute top-0 right-0 ${cornerSize} ${borderWidth} ${cornerClass} border-l-0 border-b-0`}></div>

      {/* Bottom-left corner */}
      <div className={`absolute bottom-0 left-0 ${cornerSize} ${borderWidth} ${cornerClass} border-r-0 border-t-0`}></div>

      {/* Bottom-right corner */}
      <div className={`absolute bottom-0 right-0 ${cornerSize} ${borderWidth} ${cornerClass} border-l-0 border-t-0`}></div>

      {/* Center crosshairs */}
      {isActive && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="relative">
            <div className="w-8 h-0.5 bg-blue-400 absolute -translate-x-1/2"></div>
            <div className="w-0.5 h-8 bg-blue-400 absolute -translate-y-1/2"></div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper functions
function getDetectionCategory(detection: DetectionResult, mainCategory?: WasteCategory): WasteCategory {
  const label = detection.label.toLowerCase();

  // Check if detection suggests toxic material
  const toxicKeywords = ['battery', 'chemical', 'toxic', 'electronics', 'hazard'];
  if (toxicKeywords.some(keyword => label.includes(keyword))) {
    return 'toxic';
  }

  // Check if detection suggests recyclable material
  const ecoKeywords = ['bottle', 'can', 'container', 'plastic', 'glass', 'paper', 'cardboard'];
  if (ecoKeywords.some(keyword => label.includes(keyword))) {
    return 'eco';
  }

  // Fall back to main category or unknown
  return mainCategory || 'unknown';
}

function getCategoryStyle(category: WasteCategory): {
  color: string;
  borderClass: string;
  bgClass: string;
} {
  switch (category) {
    case 'toxic':
      return {
        color: '#ef4444',
        borderClass: 'toxic-border',
        bgClass: 'bg-toxic-600'
      };
    case 'eco':
      return {
        color: '#22c55e',
        borderClass: 'eco-border',
        bgClass: 'bg-eco-600'
      };
    default:
      return {
        color: '#f59e0b',
        borderClass: 'warning-border',
        bgClass: 'bg-warning-600'
      };
  }
}

function formatCategoryName(category: WasteCategory): string {
  switch (category) {
    case 'toxic':
      return 'TOXIC WASTE';
    case 'eco':
      return 'RECYCLABLE';
    default:
      return 'UNKNOWN';
  }
}

function formatDetectionLabel(label: string): string {
  // Remove common prefixes
  let formatted = label.replace(/^(Text: "|Barcode: )/, '').replace(/"$/, '');

  // Capitalize first letter
  formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);

  // Truncate if too long
  if (formatted.length > 20) {
    formatted = formatted.substring(0, 17) + '...';
  }

  return formatted;
}

function formatSourceName(source: string): string {
  switch (source) {
    case 'google-vision':
      return 'GV';
    case 'coco-ssd':
      return 'AI';
    case 'barcode':
      return 'BC';
    case 'color-analysis':
      return 'CA';
    case 'ocr':
      return 'OCR';
    default:
      return source.toUpperCase().substring(0, 3);
  }
}