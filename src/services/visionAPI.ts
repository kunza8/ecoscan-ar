import { DetectionResult, GoogleVisionResponse } from '../types';

interface VisionAPIConfig {
  apiKey: string;
  endpoint?: string;
  features?: string[];
  maxResults?: number;
}

export class GoogleVisionService {
  private apiKey: string;
  private endpoint: string;
  private defaultFeatures: string[];
  private maxResults: number;

  constructor(config: VisionAPIConfig) {
    this.apiKey = config.apiKey;
    this.endpoint = config.endpoint || 'https://vision.googleapis.com/v1/images:annotate';
    this.defaultFeatures = config.features || ['LABEL_DETECTION', 'TEXT_DETECTION', 'OBJECT_LOCALIZATION'];
    this.maxResults = config.maxResults || 20;
  }

  /**
   * Analyze image using Google Cloud Vision API
   */
  async analyzeImage(imageData: string): Promise<DetectionResult[]> {
    if (!this.apiKey) {
      throw new APIError('google-vision', 'Google Vision API key not configured', 'MISSING_API_KEY');
    }

    try {
      // Remove data URL prefix if present
      const base64Image = imageData.replace(/^data:image\/[a-z]+;base64,/, '');

      const requestBody = {
        requests: [
          {
            image: {
              content: base64Image
            },
            features: this.defaultFeatures.map(type => ({
              type,
              maxResults: this.maxResults
            }))
          }
        ]
      };

      const response = await fetch(`${this.endpoint}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new APIError(
          'google-vision',
          errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`,
          errorData.error?.code || 'HTTP_ERROR'
        );
      }

      const data = await response.json();

      if (data.responses?.[0]?.error) {
        throw new APIError(
          'google-vision',
          data.responses[0].error.message,
          data.responses[0].error.code
        );
      }

      return this.parseVisionResponse(data.responses[0]);
    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }

      console.error('Google Vision API error:', error);
      throw new APIError(
        'google-vision',
        error instanceof Error ? error.message : 'Unknown error occurred',
        'UNKNOWN_ERROR'
      );
    }
  }

  /**
   * Parse Google Vision API response into standard detection results
   */
  private parseVisionResponse(response: GoogleVisionResponse): DetectionResult[] {
    const detections: DetectionResult[] = [];

    // Parse label annotations
    if (response.labelAnnotations) {
      for (const annotation of response.labelAnnotations) {
        detections.push({
          label: annotation.description,
          confidence: annotation.score,
          bbox: this.parseBoundingBox(annotation.boundingPoly),
          source: 'google-vision'
        });
      }
    }

    // Parse text annotations (skip first one as it's usually the full text)
    if (response.textAnnotations && response.textAnnotations.length > 1) {
      for (let i = 1; i < response.textAnnotations.length; i++) {
        const annotation = response.textAnnotations[i];
        if (annotation.description.trim().length > 2) { // Filter out single characters
          detections.push({
            label: `Text: "${annotation.description}"`,
            confidence: annotation.score || 0.8, // Text detection doesn't always provide scores
            bbox: this.parseBoundingBox(annotation.boundingPoly),
            source: 'google-vision'
          });
        }
      }
    }

    return detections.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Parse bounding box from Google Vision format
   */
  private parseBoundingBox(boundingPoly: any) {
    if (!boundingPoly?.vertices || boundingPoly.vertices.length < 4) {
      return undefined;
    }

    const vertices = boundingPoly.vertices;
    const minX = Math.min(...vertices.map((v: any) => v.x || 0));
    const minY = Math.min(...vertices.map((v: any) => v.y || 0));
    const maxX = Math.max(...vertices.map((v: any) => v.x || 0));
    const maxY = Math.max(...vertices.map((v: any) => v.y || 0));

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  /**
   * Test API connectivity
   */
  async testConnection(): Promise<boolean> {
    try {
      // Create a small test image (1x1 white pixel)
      const testImage = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

      const requestBody = {
        requests: [
          {
            image: { content: testImage },
            features: [{ type: 'LABEL_DETECTION', maxResults: 1 }]
          }
        ]
      };

      const response = await fetch(`${this.endpoint}?key=${this.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Get API usage info (if available)
   */
  async getUsageInfo(): Promise<{ requestsRemaining?: number; quotaExceeded?: boolean }> {
    // This would require additional Google Cloud APIs to implement
    // For now, return empty object
    return {};
  }

  /**
   * Extract product information from text detections
   */
  extractProductInfo(detections: DetectionResult[]): {
    brands: string[];
    ingredients: string[];
    warnings: string[];
  } {
    const textDetections = detections.filter(d => d.label.startsWith('Text:'));
    const brands: string[] = [];
    const ingredients: string[] = [];
    const warnings: string[] = [];

    const commonBrands = [
      'coca-cola', 'pepsi', 'nestlé', 'unilever', 'procter', 'johnson',
      'colgate', 'oral-b', 'dove', 'axe', 'rexona', 'hellmann', 'knorr'
    ];

    const warningKeywords = [
      'toxic', 'poison', 'danger', 'warning', 'caution', 'hazard',
      'flammable', 'corrosive', 'irritant', 'harmful', 'keep away from children'
    ];

    const ingredientKeywords = [
      'ingredients', 'contents', 'composition', 'formula'
    ];

    for (const detection of textDetections) {
      const text = detection.label.toLowerCase().replace('text: "', '').replace('"', '');

      // Check for brands
      for (const brand of commonBrands) {
        if (text.includes(brand)) {
          brands.push(brand);
        }
      }

      // Check for warnings
      for (const warning of warningKeywords) {
        if (text.includes(warning)) {
          warnings.push(text);
        }
      }

      // Check for ingredient lists
      for (const keyword of ingredientKeywords) {
        if (text.includes(keyword)) {
          ingredients.push(text);
        }
      }
    }

    return {
      brands: [...new Set(brands)],
      ingredients: [...new Set(ingredients)],
      warnings: [...new Set(warnings)]
    };
  }
}

// Create service instance with environment variables
export const createVisionService = (apiKey?: string): GoogleVisionService => {
  const key = apiKey || process.env.REACT_APP_GOOGLE_VISION_API_KEY || '';

  if (!key) {
    console.warn('Google Vision API key not found. Service will not function.');
  }

  return new GoogleVisionService({
    apiKey: key,
    maxResults: 15
  });
};

// API Error class
class APIError extends Error {
  constructor(
    public source: string,
    public message: string,
    public code: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}