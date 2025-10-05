import Quagga from 'quagga';
import { DetectionResult } from '../types';

interface BarcodeScannerConfig {
  locator?: {
    patchSize?: string;
    halfSample?: boolean;
  };
  decoder?: {
    readers?: string[];
  };
  locate?: boolean;
  src?: string | HTMLImageElement | HTMLCanvasElement;
}

export class BarcodeScannerService {
  private isInitialized = false;
  private supportedFormats: string[] = [
    'code_128_reader',
    'ean_reader',
    'ean_8_reader',
    'code_39_reader',
    'code_39_vin_reader',
    'codabar_reader',
    'upc_reader',
    'upc_e_reader',
    'i2of5_reader'
  ];

  constructor() {
    this.checkBrowserSupport();
  }

  /**
   * Check if barcode scanning is supported in the current browser
   */
  private checkBrowserSupport(): boolean {
    if (typeof window === 'undefined') return false;

    const canvas = document.createElement('canvas');
    const supported = !!(canvas.getContext && canvas.getContext('2d'));

    if (!supported) {
      console.warn('Canvas not supported - barcode scanning disabled');
    }

    return supported;
  }

  /**
   * Scan barcode from image data
   */
  async scanImage(imageData: string): Promise<DetectionResult[]> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        try {
          const results = await this.processImage(img);
          resolve(results);
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image for barcode scanning'));
      img.src = imageData;
    });
  }

  private async processImage(img: HTMLImageElement): Promise<DetectionResult[]> {
    return new Promise((resolve, reject) => {
      // Create canvas for image processing
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      // Set canvas size to image size
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const config: BarcodeScannerConfig = {
        decoder: {
          readers: this.supportedFormats
        },
        locate: true,
        locator: {
          patchSize: 'medium',
          halfSample: true
        },
        src: canvas
      };

      Quagga.decodeSingle(config, (result) => {
        if (result && result.codeResult) {
          const detection: DetectionResult = {
            label: `Barcode: ${result.codeResult.code}`,
            confidence: this.calculateConfidence(result.codeResult),
            bbox: this.extractBoundingBox(result.line),
            source: 'barcode'
          };
          resolve([detection]);
        } else {
          // No barcode found
          resolve([]);
        }
      });

      // Set timeout to prevent hanging
      setTimeout(() => {
        resolve([]);
      }, 5000);
    });
  }

  /**
   * Calculate confidence score based on Quagga result
   */
  private calculateConfidence(codeResult: any): number {
    if (!codeResult) return 0;

    let confidence = 0.5; // Base confidence

    // Increase confidence based on format
    if (codeResult.format) {
      confidence += 0.2;
    }

    // Increase confidence based on start/end detection
    if (codeResult.startInfo && codeResult.endInfo) {
      confidence += 0.2;
    }

    // Increase confidence based on code length (longer codes are typically more reliable)
    if (codeResult.code && codeResult.code.length >= 8) {
      confidence += 0.1;
    }

    return Math.min(confidence, 1.0);
  }

  /**
   * Extract bounding box from Quagga line result
   */
  private extractBoundingBox(line: any) {
    if (!line || !Array.isArray(line) || line.length < 2) {
      return undefined;
    }

    const x1 = Math.min(line[0].x, line[1].x);
    const y1 = Math.min(line[0].y, line[1].y);
    const x2 = Math.max(line[0].x, line[1].x);
    const y2 = Math.max(line[0].y, line[1].y);

    return {
      x: x1,
      y: y1 - 10, // Add some padding
      width: x2 - x1,
      height: Math.max(y2 - y1 + 20, 30) // Ensure minimum height
    };
  }

  /**
   * Look up product information from barcode
   */
  async lookupProduct(barcode: string): Promise<{
    name?: string;
    brand?: string;
    category?: string;
    recyclable?: boolean;
    materials?: string[];
  } | null> {
    try {
      // This would typically use a product database API
      // For demo purposes, we'll use some common barcode patterns
      const productInfo = this.getProductInfoFromBarcode(barcode);

      if (productInfo) {
        return productInfo;
      }

      // Try to fetch from a public API (example - would need real API)
      // const response = await fetch(`https://api.barcodespider.com/v1/lookup?token=YOUR_TOKEN&upc=${barcode}`);
      // if (response.ok) {
      //   const data = await response.json();
      //   return data;
      // }

      return null;
    } catch (error) {
      console.error('Product lookup error:', error);
      return null;
    }
  }

  /**
   * Get basic product info from barcode patterns
   */
  private getProductInfoFromBarcode(barcode: string): any {
    // Common barcode prefixes for different product categories
    const barcodePatterns = {
      // Coca-Cola products
      '049000': { brand: 'Coca-Cola', category: 'beverage', recyclable: true, materials: ['plastic', 'aluminum'] },
      // Pepsi products
      '012000': { brand: 'PepsiCo', category: 'beverage', recyclable: true, materials: ['plastic', 'aluminum'] },
      // Nestle products
      '072270': { brand: 'Nestlé', category: 'food', recyclable: false, materials: ['plastic', 'paper'] },
      // Unilever products
      '872270': { brand: 'Unilever', category: 'personal care', recyclable: false, materials: ['plastic'] },
      // Procter & Gamble
      '037000': { brand: 'P&G', category: 'household', recyclable: false, materials: ['plastic'] }
    };

    for (const [prefix, info] of Object.entries(barcodePatterns)) {
      if (barcode.startsWith(prefix)) {
        return info;
      }
    }

    // Generic classification based on barcode structure
    if (barcode.length === 13 && barcode.startsWith('0')) {
      return { category: 'general product', recyclable: true, materials: ['unknown'] };
    }

    return null;
  }

  /**
   * Detect packaging type from barcode
   */
  detectPackagingFromBarcode(barcode: string): {
    type: 'plastic' | 'glass' | 'metal' | 'paper' | 'unknown';
    recyclable: boolean;
  } {
    const productInfo = this.getProductInfoFromBarcode(barcode);

    if (productInfo && productInfo.materials) {
      const materials = productInfo.materials;

      if (materials.includes('plastic')) {
        return { type: 'plastic', recyclable: true };
      }
      if (materials.includes('glass')) {
        return { type: 'glass', recyclable: true };
      }
      if (materials.includes('aluminum') || materials.includes('metal')) {
        return { type: 'metal', recyclable: true };
      }
      if (materials.includes('paper')) {
        return { type: 'paper', recyclable: true };
      }
    }

    return { type: 'unknown', recyclable: false };
  }

  /**
   * Enhanced barcode scanning with multiple attempts
   */
  async scanWithRetries(imageData: string, maxRetries: number = 3): Promise<DetectionResult[]> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const results = await this.scanImage(imageData);
        if (results.length > 0) {
          return results;
        }
      } catch (error) {
        console.warn(`Barcode scan attempt ${attempt + 1} failed:`, error);
      }

      // If not the last attempt, try with different processing
      if (attempt < maxRetries - 1) {
        // Add a small delay between attempts
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    return [];
  }

  /**
   * Process multiple regions of an image
   */
  async scanRegions(
    imageData: string,
    regions: Array<{ x: number; y: number; width: number; height: number }>
  ): Promise<DetectionResult[]> {
    const results: DetectionResult[] = [];

    for (const region of regions) {
      try {
        const regionResults = await this.scanImageRegion(imageData, region);
        results.push(...regionResults);
      } catch (error) {
        console.warn('Region scanning error:', error);
      }
    }

    // Remove duplicates based on barcode value
    const uniqueResults = results.filter((result, index, arr) =>
      arr.findIndex(r => r.label === result.label) === index
    );

    return uniqueResults;
  }

  private async scanImageRegion(
    imageData: string,
    region: { x: number; y: number; width: number; height: number }
  ): Promise<DetectionResult[]> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          reject(new Error('Canvas context not available'));
          return;
        }

        canvas.width = region.width;
        canvas.height = region.height;

        ctx.drawImage(
          img,
          region.x, region.y, region.width, region.height,
          0, 0, region.width, region.height
        );

        const config: BarcodeScannerConfig = {
          decoder: { readers: this.supportedFormats },
          locate: true,
          src: canvas
        };

        Quagga.decodeSingle(config, (result) => {
          if (result && result.codeResult) {
            const detection: DetectionResult = {
              label: `Barcode: ${result.codeResult.code}`,
              confidence: this.calculateConfidence(result.codeResult),
              bbox: {
                x: region.x,
                y: region.y,
                width: region.width,
                height: region.height
              },
              source: 'barcode'
            };
            resolve([detection]);
          } else {
            resolve([]);
          }
        });
      };
      img.src = imageData;
    });
  }

  /**
   * Get supported barcode formats
   */
  getSupportedFormats(): string[] {
    return [...this.supportedFormats];
  }

  /**
   * Check if a string looks like a valid barcode
   */
  isValidBarcode(code: string): boolean {
    if (!code || typeof code !== 'string') return false;

    // Remove any non-digit characters
    const digits = code.replace(/\D/g, '');

    // Check common barcode lengths
    const validLengths = [8, 12, 13, 14];
    return validLengths.includes(digits.length);
  }
}

// Create singleton instance
export const barcodeScanner = new BarcodeScannerService();