import * as tf from '@tensorflow/tfjs';
import { DetectionResult } from '../types';

interface COCOConfig {
  modelUrl?: string;
  minConfidence?: number;
  maxDetections?: number;
}

export class COCODetectionService {
  private model: any = null;
  private isLoading = false;
  private loadingPromise: Promise<void> | null = null;
  private minConfidence: number;
  private maxDetections: number;

  constructor(config: COCOConfig = {}) {
    this.minConfidence = config.minConfidence || 0.3;
    this.maxDetections = config.maxDetections || 20;
  }

  /**
   * Initialize and load the COCO-SSD model
   */
  async loadModel(): Promise<void> {
    if (this.model) return;
    if (this.isLoading) return this.loadingPromise!;

    this.isLoading = true;
    this.loadingPromise = this.doLoadModel();

    try {
      await this.loadingPromise;
    } finally {
      this.isLoading = false;
      this.loadingPromise = null;
    }
  }

  private async doLoadModel(): Promise<void> {
    try {
      // Set TensorFlow.js backend
      await tf.ready();

      // Try to use WebGL backend for better performance
      try {
        await tf.setBackend('webgl');
      } catch (error) {
        console.warn('WebGL backend not available, falling back to CPU');
        await tf.setBackend('cpu');
      }

      // Dynamically import the COCO-SSD model
      const cocoSsd = await import('@tensorflow-models/coco-ssd');
      this.model = await cocoSsd.load({
        base: 'mobilenet_v2' // Use MobileNet for better mobile performance
      });

      console.log('COCO-SSD model loaded successfully');
    } catch (error) {
      console.error('Failed to load COCO-SSD model:', error);
      throw new Error(`Model loading failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Detect objects in an image
   */
  async detectObjects(imageData: string): Promise<DetectionResult[]> {
    if (!this.model) {
      await this.loadModel();
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const detections = await this.processImage(img);
          resolve(detections);
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image for detection'));
      img.src = imageData;
    });
  }

  private async processImage(img: HTMLImageElement): Promise<DetectionResult[]> {
    try {
      // Convert image to tensor
      const tensor = tf.browser.fromPixels(img);

      // Run detection
      const predictions = await this.model.detect(tensor);

      // Clean up tensor
      tensor.dispose();

      // Convert predictions to our format
      const detections: DetectionResult[] = predictions
        .filter((prediction: any) => prediction.score >= this.minConfidence)
        .slice(0, this.maxDetections)
        .map((prediction: any) => ({
          label: this.normalizeClassName(prediction.class),
          confidence: prediction.score,
          bbox: {
            x: prediction.bbox[0],
            y: prediction.bbox[1],
            width: prediction.bbox[2],
            height: prediction.bbox[3]
          },
          source: 'coco-ssd' as const
        }));

      return detections.sort((a, b) => b.confidence - a.confidence);
    } catch (error) {
      console.error('COCO detection error:', error);
      throw new Error(`Detection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if model is loaded
   */
  isModelLoaded(): boolean {
    return this.model !== null;
  }

  /**
   * Get model info
   */
  getModelInfo(): { loaded: boolean; backend: string } {
    return {
      loaded: this.isModelLoaded(),
      backend: tf.getBackend()
    };
  }

  /**
   * Normalize class names for consistency
   */
  private normalizeClassName(className: string): string {
    const classMap: { [key: string]: string } = {
      'person': 'person',
      'bicycle': 'bicycle',
      'car': 'vehicle',
      'motorcycle': 'vehicle',
      'airplane': 'vehicle',
      'bus': 'vehicle',
      'train': 'vehicle',
      'truck': 'vehicle',
      'boat': 'vehicle',
      'traffic light': 'traffic light',
      'fire hydrant': 'fire hydrant',
      'stop sign': 'stop sign',
      'parking meter': 'parking meter',
      'bench': 'furniture',
      'bird': 'animal',
      'cat': 'animal',
      'dog': 'animal',
      'horse': 'animal',
      'sheep': 'animal',
      'cow': 'animal',
      'elephant': 'animal',
      'bear': 'animal',
      'zebra': 'animal',
      'giraffe': 'animal',
      'backpack': 'bag',
      'umbrella': 'umbrella',
      'handbag': 'bag',
      'tie': 'clothing',
      'suitcase': 'bag',
      'frisbee': 'sports equipment',
      'skis': 'sports equipment',
      'snowboard': 'sports equipment',
      'sports ball': 'sports equipment',
      'kite': 'toy',
      'baseball bat': 'sports equipment',
      'baseball glove': 'sports equipment',
      'skateboard': 'sports equipment',
      'surfboard': 'sports equipment',
      'tennis racket': 'sports equipment',
      'bottle': 'container',
      'wine glass': 'container',
      'cup': 'container',
      'fork': 'utensil',
      'knife': 'utensil',
      'spoon': 'utensil',
      'bowl': 'container',
      'banana': 'food',
      'apple': 'food',
      'sandwich': 'food',
      'orange': 'food',
      'broccoli': 'food',
      'carrot': 'food',
      'hot dog': 'food',
      'pizza': 'food',
      'donut': 'food',
      'cake': 'food',
      'chair': 'furniture',
      'couch': 'furniture',
      'potted plant': 'plant',
      'bed': 'furniture',
      'dining table': 'furniture',
      'toilet': 'bathroom fixture',
      'tv': 'electronics',
      'laptop': 'electronics',
      'mouse': 'electronics',
      'remote': 'electronics',
      'keyboard': 'electronics',
      'cell phone': 'electronics',
      'microwave': 'appliance',
      'oven': 'appliance',
      'toaster': 'appliance',
      'sink': 'bathroom fixture',
      'refrigerator': 'appliance',
      'book': 'paper product',
      'clock': 'electronics',
      'vase': 'container',
      'scissors': 'tool',
      'teddy bear': 'toy',
      'hair drier': 'appliance',
      'toothbrush': 'personal care'
    };

    return classMap[className] || className;
  }

  /**
   * Get waste-relevant objects from detections
   */
  getWasteRelevantObjects(detections: DetectionResult[]): DetectionResult[] {
    const wasteRelevantCategories = [
      'container', 'bottle', 'electronics', 'appliance', 'bag',
      'food', 'paper product', 'toy', 'tool', 'personal care'
    ];

    return detections.filter(detection =>
      wasteRelevantCategories.some(category =>
        detection.label.toLowerCase().includes(category)
      )
    );
  }

  /**
   * Analyze packaging types
   */
  analyzePackaging(detections: DetectionResult[]): {
    hasPlastic: boolean;
    hasGlass: boolean;
    hasMetal: boolean;
    hasPaper: boolean;
    packaging: string[];
  } {
    const packaging: string[] = [];
    let hasPlastic = false;
    let hasGlass = false;
    let hasMetal = false;
    let hasPaper = false;

    for (const detection of detections) {
      const label = detection.label.toLowerCase();

      if (label.includes('bottle')) {
        packaging.push('bottle');
        if (label.includes('plastic') || detection.confidence > 0.7) {
          hasPlastic = true;
        }
      }

      if (label.includes('container')) {
        packaging.push('container');
        hasPlastic = true; // Most containers are plastic
      }

      if (label.includes('wine glass') || label.includes('glass')) {
        packaging.push('glass');
        hasGlass = true;
      }

      if (label.includes('can') || label.includes('metal')) {
        packaging.push('metal container');
        hasMetal = true;
      }

      if (label.includes('paper') || label.includes('book') || label.includes('cardboard')) {
        packaging.push('paper');
        hasPaper = true;
      }

      if (label.includes('bag')) {
        packaging.push('bag');
        hasPlastic = true; // Most bags are plastic
      }
    }

    return {
      hasPlastic,
      hasGlass,
      hasMetal,
      hasPaper,
      packaging: [...new Set(packaging)]
    };
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    if (this.model) {
      this.model.dispose();
      this.model = null;
    }
  }
}

// Create singleton instance
export const cocoDetectionService = new COCODetectionService({
  minConfidence: 0.4,
  maxDetections: 15
});