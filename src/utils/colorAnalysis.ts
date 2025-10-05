import { ColorAnalysisResult, DetectionResult } from '../types';

interface ColorData {
  r: number;
  g: number;
  b: number;
  count: number;
}

interface WarningColor {
  name: string;
  rgb: [number, number, number];
  tolerance: number;
}

// Warning colors commonly found on toxic/hazardous materials
const WARNING_COLORS: WarningColor[] = [
  { name: 'Bright Red', rgb: [255, 0, 0], tolerance: 50 },
  { name: 'Orange', rgb: [255, 165, 0], tolerance: 40 },
  { name: 'Yellow Warning', rgb: [255, 255, 0], tolerance: 40 },
  { name: 'Bright Green', rgb: [0, 255, 0], tolerance: 50 },
  { name: 'Magenta', rgb: [255, 0, 255], tolerance: 45 },
  { name: 'Cyan', rgb: [0, 255, 255], tolerance: 45 },
  { name: 'Neon Pink', rgb: [255, 20, 147], tolerance: 40 },
  { name: 'Lime', rgb: [50, 205, 50], tolerance: 40 },
];

const ECO_COLORS: WarningColor[] = [
  { name: 'Forest Green', rgb: [34, 139, 34], tolerance: 30 },
  { name: 'Dark Green', rgb: [0, 100, 0], tolerance: 30 },
  { name: 'Earth Brown', rgb: [139, 69, 19], tolerance: 40 },
  { name: 'Nature Green', rgb: [107, 142, 35], tolerance: 35 },
];

export class ColorAnalyzer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context not supported');
    }
    this.ctx = ctx;
  }

  /**
   * Analyze colors in an image and detect warning colors
   */
  async analyzeImage(imageData: string): Promise<ColorAnalysisResult> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const result = this.processImage(img);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = imageData;
    });
  }

  private processImage(img: HTMLImageElement): ColorAnalysisResult {
    // Resize for performance
    const maxSize = 200;
    const scale = Math.min(maxSize / img.width, maxSize / img.height);
    const width = Math.floor(img.width * scale);
    const height = Math.floor(img.height * scale);

    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx.drawImage(img, 0, 0, width, height);

    const imageData = this.ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;

    // Count colors
    const colorMap = new Map<string, ColorData>();
    const totalPixels = width * height;

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const alpha = pixels[i + 3];

      // Skip transparent pixels
      if (alpha < 128) continue;

      // Reduce color space for better grouping
      const groupedR = Math.floor(r / 10) * 10;
      const groupedG = Math.floor(g / 10) * 10;
      const groupedB = Math.floor(b / 10) * 10;
      const key = `${groupedR},${groupedG},${groupedB}`;

      if (colorMap.has(key)) {
        colorMap.get(key)!.count++;
      } else {
        colorMap.set(key, { r: groupedR, g: groupedG, b: groupedB, count: 1 });
      }
    }

    // Get dominant colors
    const sortedColors = Array.from(colorMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const dominantColors = sortedColors.map(color => ({
      color: `rgb(${color.r}, ${color.g}, ${color.b})`,
      percentage: (color.count / totalPixels) * 100
    }));

    // Check for warning colors
    let warningColorCount = 0;
    let ecoColorCount = 0;

    for (const color of sortedColors) {
      const isWarning = this.isWarningColor(color.r, color.g, color.b);
      const isEco = this.isEcoColor(color.r, color.g, color.b);

      if (isWarning) {
        warningColorCount += color.count;
      }
      if (isEco) {
        ecoColorCount += color.count;
      }
    }

    const warningColorPercentage = (warningColorCount / totalPixels) * 100;
    const ecoColorPercentage = (ecoColorCount / totalPixels) * 100;
    const hasWarningColors = warningColorPercentage > 5; // 5% threshold

    return {
      dominantColors,
      hasWarningColors,
      warningColorPercentage,
      ecoColorPercentage
    };
  }

  private isWarningColor(r: number, g: number, b: number): boolean {
    return WARNING_COLORS.some(warningColor => {
      const [wr, wg, wb] = warningColor.rgb;
      const distance = Math.sqrt(
        Math.pow(r - wr, 2) + Math.pow(g - wg, 2) + Math.pow(b - wb, 2)
      );
      return distance <= warningColor.tolerance;
    });
  }

  private isEcoColor(r: number, g: number, b: number): boolean {
    return ECO_COLORS.some(ecoColor => {
      const [er, eg, eb] = ecoColor.rgb;
      const distance = Math.sqrt(
        Math.pow(r - er, 2) + Math.pow(g - eg, 2) + Math.pow(b - eb, 2)
      );
      return distance <= ecoColor.tolerance;
    });
  }

  /**
   * Convert color analysis to detection result
   */
  static toDetectionResult(analysis: ColorAnalysisResult): DetectionResult {
    const confidence = analysis.hasWarningColors
      ? Math.min(analysis.warningColorPercentage / 20, 1) // Scale to 0-1
      : 0.1; // Low confidence if no warning colors

    const label = analysis.hasWarningColors
      ? `Warning colors detected (${analysis.warningColorPercentage.toFixed(1)}%)`
      : 'No warning colors detected';

    return {
      label,
      confidence,
      source: 'color-analysis'
    };
  }

  /**
   * Get dominant color as hex
   */
  static getDominantColorHex(analysis: ColorAnalysisResult): string {
    if (analysis.dominantColors.length === 0) return '#808080';

    const rgb = analysis.dominantColors[0].color;
    const match = rgb.match(/rgb\((\d+), (\d+), (\d+)\)/);
    if (!match) return '#808080';

    const [, r, g, b] = match;
    return `#${parseInt(r).toString(16).padStart(2, '0')}${parseInt(g).toString(16).padStart(2, '0')}${parseInt(b).toString(16).padStart(2, '0')}`;
  }

  /**
   * Analyze specific regions of interest
   */
  async analyzeRegions(imageData: string, regions: Array<{x: number, y: number, width: number, height: number}>): Promise<ColorAnalysisResult[]> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const results = regions.map(region => this.processRegion(img, region));
          resolve(results);
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = imageData;
    });
  }

  private processRegion(img: HTMLImageElement, region: {x: number, y: number, width: number, height: number}): ColorAnalysisResult {
    this.canvas.width = region.width;
    this.canvas.height = region.height;

    this.ctx.drawImage(
      img,
      region.x, region.y, region.width, region.height,
      0, 0, region.width, region.height
    );

    return this.processImage(img);
  }
}

// Singleton instance
export const colorAnalyzer = new ColorAnalyzer();