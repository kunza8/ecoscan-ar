import { DetectionResult, ClassificationResult, WasteCategory, LabelMatch, ColorAnalysisResult } from '../types';

interface WeightedVote {
  category: WasteCategory;
  confidence: number;
  weight: number;
  source: string;
  reasoning: string;
}

interface ClassificationWeights {
  googleVision: number;
  cocoSsd: number;
  barcode: number;
  colorAnalysis: number;
  ocr: number;
}

export class WasteClassificationService {
  private weights: ClassificationWeights = {
    googleVision: 0.40,    // Highest weight - most accurate
    cocoSsd: 0.30,         // Good for object detection
    barcode: 0.20,         // Reliable for packaged goods
    colorAnalysis: 0.05,   // Supporting evidence
    ocr: 0.05              // Supporting evidence
  };

  private toxicKeywords = [
    // Batteries & Electronics
    'battery', 'batteries', 'electronics', 'computer', 'phone', 'smartphone',
    'tablet', 'monitor', 'tv', 'television', 'microwave', 'appliance', 'laptop',
    'charger', 'cable', 'wire', 'circuit', 'motherboard', 'processor',

    // Chemicals & Hazardous
    'paint', 'chemical', 'poison', 'toxic', 'hazard', 'cleaner', 'cleaning',
    'bleach', 'disinfectant', 'pesticide', 'fertilizer', 'motor oil', 'oil',
    'antifreeze', 'solvent', 'acid', 'ammonia', 'detergent', 'soap',

    // Medical & Pharmaceutical
    'medicine', 'pharmaceutical', 'pill', 'medication', 'drug', 'syringe',
    'needle', 'thermometer', 'medical', 'prescription',

    // Cosmetics & Personal Care
    'nail polish', 'lipstick', 'makeup', 'cosmetic', 'perfume', 'cologne',
    'shampoo', 'conditioner', 'lotion', 'cream',

    // Light Bulbs & Glass
    'fluorescent', 'bulb', 'light bulb', 'cfl', 'led bulb', 'halogen'
  ];

  private ecoKeywords = [
    // Paper Products
    'cardboard', 'paper', 'newspaper', 'magazine', 'book', 'envelope',
    'receipt', 'document', 'cardboard box', 'tissue', 'napkin',

    // Metals
    'aluminum', 'can', 'aluminum can', 'metal', 'steel', 'tin', 'copper',
    'iron', 'metal container', 'foil',

    // Glass
    'bottle', 'glass', 'glass bottle', 'jar', 'glass jar', 'wine bottle',
    'beer bottle', 'mason jar',

    // Plastics
    'plastic', 'plastic bottle', 'plastic container', 'water bottle',
    'soda bottle', 'milk jug', 'yogurt container', 'tupperware',

    // Food & Organic
    'container', 'food', 'organic', 'compost', 'banana', 'apple', 'orange',
    'vegetable', 'fruit', 'peel', 'core', 'leftovers', 'scraps',

    // Common Recyclables
    'cereal box', 'pizza box', 'egg carton', 'milk carton', 'juice box',
    'takeout container', 'coffee cup', 'disposable cup'
  ];

  private recyclablePackaging = [
    'plastic bottle', 'glass bottle', 'aluminum can', 'cardboard box',
    'paper bag', 'metal container', 'plastic container'
  ];

  /**
   * Classify waste based on multiple detection sources
   */
  classifyWaste(
    detections: DetectionResult[],
    colorAnalysis?: ColorAnalysisResult,
    imageData?: string
  ): ClassificationResult {
    const votes: WeightedVote[] = [];

    // Process each detection source
    this.processGoogleVisionDetections(detections, votes);
    this.processCocoSsdDetections(detections, votes);
    this.processBarcodeDetections(detections, votes);
    this.processOcrDetections(detections, votes);

    if (colorAnalysis) {
      this.processColorAnalysis(colorAnalysis, votes);
    }

    // Calculate weighted average
    const result = this.calculateWeightedResult(votes);

    // Validate and adjust result
    const finalResult = this.validateAndAdjustResult(result, detections);

    // Check for label matches
    const labelMatch = this.checkLabelMatch(detections);

    return {
      ...finalResult,
      detections,
      labelMatch
    };
  }

  /**
   * Process Google Vision detections
   */
  private processGoogleVisionDetections(detections: DetectionResult[], votes: WeightedVote[]): void {
    const visionDetections = detections.filter(d => d.source === 'google-vision');

    for (const detection of visionDetections) {
      const label = detection.label.toLowerCase();
      let category: WasteCategory = 'unknown';
      let reasoning = '';

      if (this.isToxicItem(label)) {
        category = 'toxic';
        reasoning = `Google Vision detected toxic item: ${detection.label}`;
      } else if (this.isEcoItem(label)) {
        category = 'eco';
        reasoning = `Google Vision detected recyclable item: ${detection.label}`;
      } else {
        category = 'unknown';
        reasoning = `Google Vision detected unclassified item: ${detection.label}`;
      }

      votes.push({
        category,
        confidence: detection.confidence,
        weight: this.weights.googleVision,
        source: 'google-vision',
        reasoning
      });
    }
  }

  /**
   * Process COCO-SSD detections
   */
  private processCocoSsdDetections(detections: DetectionResult[], votes: WeightedVote[]): void {
    const cocoDetections = detections.filter(d => d.source === 'coco-ssd');

    for (const detection of cocoDetections) {
      const label = detection.label.toLowerCase();
      let category: WasteCategory = 'unknown';
      let reasoning = '';

      if (label.includes('electronics') || label.includes('appliance')) {
        category = 'toxic';
        reasoning = `COCO-SSD detected electronic waste: ${detection.label}`;
      } else if (this.recyclablePackaging.some(pkg => label.includes(pkg))) {
        category = 'eco';
        reasoning = `COCO-SSD detected recyclable packaging: ${detection.label}`;
      } else if (label.includes('food') || label.includes('container')) {
        category = 'eco';
        reasoning = `COCO-SSD detected potentially recyclable item: ${detection.label}`;
      } else {
        category = 'unknown';
        reasoning = `COCO-SSD detected item: ${detection.label}`;
      }

      votes.push({
        category,
        confidence: detection.confidence,
        weight: this.weights.cocoSsd,
        source: 'coco-ssd',
        reasoning
      });
    }
  }

  /**
   * Process barcode detections
   */
  private processBarcodeDetections(detections: DetectionResult[], votes: WeightedVote[]): void {
    const barcodeDetections = detections.filter(d => d.source === 'barcode');

    for (const detection of barcodeDetections) {
      // Most barcoded items are packaged goods which are typically recyclable
      // unless they contain toxic substances
      let category: WasteCategory = 'eco';
      let reasoning = `Barcode detected - likely packaged product: ${detection.label}`;

      // Check if barcode indicates toxic product (would need product database)
      const barcode = detection.label.replace('Barcode: ', '');
      if (this.isKnownToxicBarcode(barcode)) {
        category = 'toxic';
        reasoning = `Barcode indicates toxic product: ${detection.label}`;
      }

      votes.push({
        category,
        confidence: detection.confidence,
        weight: this.weights.barcode,
        source: 'barcode',
        reasoning
      });
    }
  }

  /**
   * Process OCR text detections
   */
  private processOcrDetections(detections: DetectionResult[], votes: WeightedVote[]): void {
    const ocrDetections = detections.filter(d => d.source === 'ocr');

    for (const detection of ocrDetections) {
      const text = detection.label.toLowerCase();
      let category: WasteCategory = 'unknown';
      let reasoning = '';

      if (this.containsWarningText(text)) {
        category = 'toxic';
        reasoning = `OCR detected warning text: ${detection.label}`;
      } else if (this.containsRecyclingInfo(text)) {
        category = 'eco';
        reasoning = `OCR detected recycling information: ${detection.label}`;
      } else {
        reasoning = `OCR detected text: ${detection.label}`;
      }

      votes.push({
        category,
        confidence: detection.confidence,
        weight: this.weights.ocr,
        source: 'ocr',
        reasoning
      });
    }
  }

  /**
   * Process color analysis
   */
  private processColorAnalysis(colorAnalysis: ColorAnalysisResult, votes: WeightedVote[]): void {
    if (colorAnalysis.hasWarningColors && colorAnalysis.warningColorPercentage > 10) {
      votes.push({
        category: 'toxic',
        confidence: Math.min(colorAnalysis.warningColorPercentage / 50, 1),
        weight: this.weights.colorAnalysis,
        source: 'color-analysis',
        reasoning: `Warning colors detected (${colorAnalysis.warningColorPercentage.toFixed(1)}% of image)`
      });
    }
  }

  /**
   * Calculate weighted result from all votes
   */
  private calculateWeightedResult(votes: WeightedVote[]): {
    category: WasteCategory;
    confidence: number;
    reasoning: string;
  } {
    if (votes.length === 0) {
      return {
        category: 'unknown',
        confidence: 0,
        reasoning: 'No detection sources provided results'
      };
    }

    // Group votes by category
    const categoryVotes: { [key in WasteCategory]: WeightedVote[] } = {
      toxic: [],
      eco: [],
      unknown: []
    };

    votes.forEach(vote => {
      categoryVotes[vote.category].push(vote);
    });

    // Calculate weighted scores for each category
    const categoryScores: { [key in WasteCategory]: number } = {
      toxic: 0,
      eco: 0,
      unknown: 0
    };

    Object.keys(categoryVotes).forEach(cat => {
      const category = cat as WasteCategory;
      const votes = categoryVotes[category];

      categoryScores[category] = votes.reduce((sum, vote) => {
        return sum + (vote.confidence * vote.weight);
      }, 0);
    });

    // Find category with highest score
    const winningCategory = Object.keys(categoryScores).reduce((a, b) =>
      categoryScores[a as WasteCategory] > categoryScores[b as WasteCategory] ? a : b
    ) as WasteCategory;

    const confidence = categoryScores[winningCategory];
    const winningVotes = categoryVotes[winningCategory];
    const reasoning = this.generateReasoning(winningVotes, categoryScores);

    return {
      category: winningCategory,
      confidence: Math.min(confidence, 1),
      reasoning
    };
  }

  /**
   * Validate and adjust result based on business rules
   */
  private validateAndAdjustResult(
    result: { category: WasteCategory; confidence: number; reasoning: string },
    detections: DetectionResult[]
  ): { category: WasteCategory; confidence: number; reasoning: string } {
    // Apply minimum confidence thresholds (lowered for better detection)
    const minConfidenceThresholds = {
      toxic: 0.15,  // Lower threshold for safety
      eco: 0.20,    // Lower threshold for recyclables
      unknown: 0.05 // Very low threshold
    };

    // Smart fallback: if we have any detections but low confidence, try to infer category
    if (result.confidence < minConfidenceThresholds[result.category] && detections.length > 0) {
      const inferredCategory = this.inferCategoryFromDetections(detections);
      if (inferredCategory !== 'unknown') {
        return {
          category: inferredCategory,
          confidence: 0.5, // Medium confidence for inferred results
          reasoning: `Inferred ${inferredCategory} from detected items: ${detections.map(d => d.label).join(', ')}`
        };
      }

      return {
        category: 'unknown',
        confidence: result.confidence,
        reasoning: `Unable to classify with confidence. Detected: ${detections.map(d => d.label).join(', ')}`
      };
    }

    // Safety rule: If any high-confidence toxic detection, override
    const toxicDetections = detections.filter(d =>
      this.isToxicItem(d.label.toLowerCase()) && d.confidence > 0.7
    );

    if (toxicDetections.length > 0 && result.category !== 'toxic') {
      return {
        category: 'toxic',
        confidence: Math.max(result.confidence, 0.8),
        reasoning: `Safety override: High-confidence toxic detection found. ${result.reasoning}`
      };
    }

    return result;
  }

  /**
   * Check for label matches between detected text and expected labels
   */
  private checkLabelMatch(detections: DetectionResult[]): LabelMatch | undefined {
    const textDetections = detections.filter(d =>
      d.source === 'google-vision' && d.label.startsWith('Text:')
    );

    const objectDetections = detections.filter(d =>
      d.source === 'google-vision' && !d.label.startsWith('Text:')
    );

    if (textDetections.length === 0 || objectDetections.length === 0) {
      return undefined;
    }

    // Simple text matching - in a real app, this would be more sophisticated
    const detectedText = textDetections[0].label.replace('Text: "', '').replace('"', '').toLowerCase();
    const expectedLabel = objectDetections[0].label.toLowerCase();

    const isMatch = detectedText.includes(expectedLabel) || expectedLabel.includes(detectedText);
    const confidence = isMatch ? 0.8 : 0.2;

    return {
      detected: detectedText,
      expected: expectedLabel,
      isMatch,
      confidence
    };
  }

  /**
   * Generate human-readable reasoning
   */
  private generateReasoning(votes: WeightedVote[], scores: { [key in WasteCategory]: number }): string {
    if (votes.length === 0) {
      return 'No supporting evidence found';
    }

    const topVote = votes.reduce((prev, current) =>
      (prev.confidence * prev.weight) > (current.confidence * current.weight) ? prev : current
    );

    const alternativeCategories = Object.keys(scores)
      .filter(cat => cat !== topVote.category && scores[cat as WasteCategory] > 0.1)
      .map(cat => `${cat}: ${(scores[cat as WasteCategory] * 100).toFixed(0)}%`)
      .join(', ');

    let reasoning = topVote.reasoning;

    if (alternativeCategories) {
      reasoning += `. Alternative classifications: ${alternativeCategories}`;
    }

    return reasoning;
  }

  /**
   * Smart inference from detections when confidence is low
   */
  private inferCategoryFromDetections(detections: DetectionResult[]): WasteCategory {
    const labels = detections.map(d => d.label.toLowerCase()).join(' ');

    // Count matches for each category
    let toxicMatches = 0;
    let ecoMatches = 0;

    // Check for toxic items
    this.toxicKeywords.forEach(keyword => {
      if (labels.includes(keyword)) toxicMatches++;
    });

    // Check for eco items
    this.ecoKeywords.forEach(keyword => {
      if (labels.includes(keyword)) ecoMatches++;
    });

    // Check for common recyclable patterns
    if (labels.includes('bottle') || labels.includes('can') || labels.includes('container')) {
      ecoMatches += 2; // Boost for common recyclables
    }

    // Check for electronic patterns
    if (labels.includes('electronic') || labels.includes('device') || labels.includes('battery')) {
      toxicMatches += 2; // Boost for electronics
    }

    // Return category with most matches
    if (toxicMatches > ecoMatches && toxicMatches > 0) return 'toxic';
    if (ecoMatches > toxicMatches && ecoMatches > 0) return 'eco';

    return 'unknown';
  }

  /**
   * Helper methods for classification
   */
  private isToxicItem(label: string): boolean {
    return this.toxicKeywords.some(keyword => label.includes(keyword));
  }

  private isEcoItem(label: string): boolean {
    return this.ecoKeywords.some(keyword => label.includes(keyword));
  }

  private isKnownToxicBarcode(barcode: string): boolean {
    // Known toxic product barcodes (example patterns)
    const toxicPatterns = ['037000', '885909']; // P&G household chemicals, etc.
    return toxicPatterns.some(pattern => barcode.startsWith(pattern));
  }

  private containsWarningText(text: string): boolean {
    const warningPhrases = [
      'danger', 'toxic', 'poison', 'hazard', 'keep away from children',
      'harmful', 'corrosive', 'flammable', 'caution'
    ];
    return warningPhrases.some(phrase => text.includes(phrase));
  }

  private containsRecyclingInfo(text: string): boolean {
    const recyclingPhrases = [
      'recyclable', 'recycle', 'plastic', 'pet', 'hdpe', 'recyclable plastic',
      'deposit', 'return for recycling'
    ];
    return recyclingPhrases.some(phrase => text.includes(phrase));
  }

  /**
   * Update classification weights (for learning/tuning)
   */
  updateWeights(newWeights: Partial<ClassificationWeights>): void {
    this.weights = { ...this.weights, ...newWeights };

    // Ensure weights sum to 1
    const total = Object.values(this.weights).reduce((sum, weight) => sum + weight, 0);
    Object.keys(this.weights).forEach(key => {
      this.weights[key as keyof ClassificationWeights] /= total;
    });
  }

  /**
   * Get current weights
   */
  getWeights(): ClassificationWeights {
    return { ...this.weights };
  }

  /**
   * Get classification statistics
   */
  getClassificationStats(result: ClassificationResult): {
    totalDetections: number;
    sourceBreakdown: { [key: string]: number };
    confidenceDistribution: { high: number; medium: number; low: number };
  } {
    const totalDetections = result.detections.length;
    const sourceBreakdown: { [key: string]: number } = {};
    let high = 0, medium = 0, low = 0;

    result.detections.forEach(detection => {
      sourceBreakdown[detection.source] = (sourceBreakdown[detection.source] || 0) + 1;

      if (detection.confidence > 0.7) high++;
      else if (detection.confidence > 0.4) medium++;
      else low++;
    });

    return {
      totalDetections,
      sourceBreakdown,
      confidenceDistribution: { high, medium, low }
    };
  }
}

// Create singleton instance
export const wasteClassifier = new WasteClassificationService();