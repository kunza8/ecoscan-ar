export interface DetectionResult {
  label: string;
  confidence: number;
  bbox?: BoundingBox;
  source: DetectionSource;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type DetectionSource = 'google-vision' | 'coco-ssd' | 'barcode' | 'color-analysis' | 'ocr';

export type WasteCategory = 'toxic' | 'eco' | 'unknown';

export interface ClassificationResult {
  category: WasteCategory;
  confidence: number;
  reasoning: string;
  detections: DetectionResult[];
  labelMatch?: LabelMatch;
}

export interface LabelMatch {
  detected: string;
  expected: string;
  isMatch: boolean;
  confidence: number;
}

export interface DisposalInstruction {
  category: WasteCategory;
  title: string;
  steps: string[];
  warnings?: string[];
  tips?: string[];
}


export interface CameraSettings {
  facingMode: 'user' | 'environment';
  resolution: {
    width: number;
    height: number;
  };
}

export interface AROverlayProps {
  detections: DetectionResult[];
  classification: ClassificationResult | null;
  isScanning: boolean;
}

export interface ScannerState {
  isScanning: boolean;
  hasPermission: boolean;
  error: string | null;
  detections: DetectionResult[];
  classification: ClassificationResult | null;
  capturedImage: string | null;
}

export interface APIError {
  code: string;
  message: string;
  source: DetectionSource;
}

export interface GoogleVisionResponse {
  labelAnnotations: Array<{
    description: string;
    score: number;
    boundingPoly?: {
      vertices: Array<{ x: number; y: number }>;
    };
  }>;
  textAnnotations: Array<{
    description: string;
    score: number;
    boundingPoly?: {
      vertices: Array<{ x: number; y: number }>;
    };
  }>;
}

export interface COCODetection {
  class: string;
  score: number;
  bbox: [number, number, number, number]; // [x, y, width, height]
}

export interface BarcodeResult {
  code: string;
  format: string;
  confidence: number;
}

export interface ColorAnalysisResult {
  dominantColors: Array<{
    color: string;
    percentage: number;
  }>;
  hasWarningColors: boolean;
  warningColorPercentage: number;
  ecoColorPercentage: number;
}

export interface ShareData {
  title: string;
  text: string;
  url?: string;
  image?: string;
}

export interface PWAInstallPrompt {
  prompt: () => Promise<void>;
  outcome: 'accepted' | 'dismissed' | null;
}

export interface ServiceWorkerUpdate {
  waiting: ServiceWorker | null;
  ready: boolean;
}

export type ThemeMode = 'light' | 'dark' | 'auto';

export interface AppSettings {
  theme: ThemeMode;
  camera: CameraSettings;
  offlineMode: boolean;
  dataUsage: 'low' | 'standard' | 'high';
}