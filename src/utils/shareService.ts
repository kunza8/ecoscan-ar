import { ClassificationResult, ShareData } from '../types';

export class ShareService {
  private isWebShareSupported: boolean;

  constructor() {
    this.isWebShareSupported = this.checkWebShareSupport();
  }

  /**
   * Check if Web Share API is supported
   */
  private checkWebShareSupport(): boolean {
    return typeof navigator !== 'undefined' && 'share' in navigator;
  }

  /**
   * Share classification result
   */
  async shareResult(
    result: ClassificationResult,
    capturedImage?: string
  ): Promise<boolean> {
    const shareData = this.createShareData(result, capturedImage);

    try {
      if (this.isWebShareSupported) {
        await this.shareWithWebAPI(shareData);
        return true;
      } else {
        // Fallback to custom share options
        await this.showShareModal(shareData);
        return true;
      }
    } catch (error) {
      console.error('Sharing failed:', error);
      return false;
    }
  }

  /**
   * Create share data from classification result
   */
  private createShareData(
    result: ClassificationResult,
    capturedImage?: string
  ): ShareData {
    const categoryEmoji = this.getCategoryEmoji(result.category);
    const confidence = Math.round(result.confidence * 100);

    const title = `EcoScan AR - ${result.category.toUpperCase()} Waste Detected`;

    const text = `🌍 EcoScan AR detected ${categoryEmoji} ${result.category} waste with ${confidence}% confidence!

${this.getShareMessage(result)}

Scanned with AI-powered waste classification using:
• Google Vision AI
• Object Detection
• Barcode Scanner
• Color Analysis

#EcoScanAR #WasteClassification #AI #Environment`;

    return {
      title,
      text,
      url: window.location.href,
      image: capturedImage
    };
  }

  /**
   * Share using Web Share API
   */
  private async shareWithWebAPI(shareData: ShareData): Promise<void> {
    const webShareData: any = {
      title: shareData.title,
      text: shareData.text,
      url: shareData.url
    };

    // Include image if supported
    if (shareData.image && this.canShareFiles()) {
      try {
        const blob = await this.dataURLToBlob(shareData.image);
        const file = new File([blob], 'scan-result.jpg', { type: 'image/jpeg' });
        webShareData.files = [file];
      } catch (error) {
        console.warn('Failed to include image in share:', error);
      }
    }

    await navigator.share(webShareData);
  }

  /**
   * Show custom share modal as fallback
   */
  private async showShareModal(shareData: ShareData): Promise<void> {
    return new Promise((resolve, reject) => {
      const modal = this.createShareModal(shareData, resolve, reject);
      document.body.appendChild(modal);
    });
  }

  /**
   * Create custom share modal
   */
  private createShareModal(
    shareData: ShareData,
    onResolve: () => void,
    onReject: (error: Error) => void
  ): HTMLElement {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';

    modal.innerHTML = `
      <div class="bg-white rounded-lg max-w-md w-full p-6">
        <div class="flex justify-between items-center mb-4">
          <h3 class="text-lg font-semibold">Share Results</h3>
          <button class="close-btn text-gray-400 hover:text-gray-600">✕</button>
        </div>

        <div class="mb-4">
          <textarea
            class="w-full p-3 border border-gray-300 rounded-lg resize-none h-32 text-sm"
            readonly
          >${shareData.text}</textarea>
        </div>

        <div class="grid grid-cols-2 gap-3 mb-4">
          <button class="share-btn bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg text-sm font-medium" data-method="copy">
            📋 Copy Text
          </button>
          <button class="share-btn bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg text-sm font-medium" data-method="twitter">
            🐦 Twitter
          </button>
          <button class="share-btn bg-blue-800 hover:bg-blue-900 text-white py-2 px-4 rounded-lg text-sm font-medium" data-method="facebook">
            📘 Facebook
          </button>
          <button class="share-btn bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg text-sm font-medium" data-method="whatsapp">
            💬 WhatsApp
          </button>
        </div>

        ${shareData.image ? `
          <div class="mb-4">
            <button class="share-btn w-full bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded-lg text-sm font-medium" data-method="download">
              📥 Download Image
            </button>
          </div>
        ` : ''}

        <button class="cancel-btn w-full bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 px-4 rounded-lg text-sm font-medium">
          Cancel
        </button>
      </div>
    `;

    // Add event listeners
    const closeBtn = modal.querySelector('.close-btn') as HTMLElement;
    const cancelBtn = modal.querySelector('.cancel-btn') as HTMLElement;
    const shareButtons = modal.querySelectorAll('.share-btn') as NodeListOf<HTMLElement>;

    const cleanup = () => {
      document.body.removeChild(modal);
    };

    closeBtn.addEventListener('click', () => {
      cleanup();
      onResolve();
    });

    cancelBtn.addEventListener('click', () => {
      cleanup();
      onResolve();
    });

    shareButtons.forEach(button => {
      button.addEventListener('click', async () => {
        const method = button.getAttribute('data-method');
        try {
          await this.handleShareMethod(method!, shareData);
          cleanup();
          onResolve();
        } catch (error) {
          console.error('Share method failed:', error);
        }
      });
    });

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        cleanup();
        onResolve();
      }
    });

    return modal;
  }

  /**
   * Handle different share methods
   */
  private async handleShareMethod(method: string, shareData: ShareData): Promise<void> {
    switch (method) {
      case 'copy':
        await this.copyToClipboard(shareData.text);
        this.showToast('Copied to clipboard!');
        break;

      case 'twitter':
        this.shareToTwitter(shareData);
        break;

      case 'facebook':
        this.shareToFacebook(shareData);
        break;

      case 'whatsapp':
        this.shareToWhatsApp(shareData);
        break;

      case 'download':
        if (shareData.image) {
          this.downloadImage(shareData.image, 'ecoscan-result.jpg');
        }
        break;

      default:
        throw new Error(`Unknown share method: ${method}`);
    }
  }

  /**
   * Copy text to clipboard
   */
  private async copyToClipboard(text: string): Promise<void> {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    }
  }

  /**
   * Share to Twitter
   */
  private shareToTwitter(shareData: ShareData): void {
    const tweetText = encodeURIComponent(shareData.text);
    const url = encodeURIComponent(shareData.url || '');
    window.open(`https://twitter.com/intent/tweet?text=${tweetText}&url=${url}`, '_blank');
  }

  /**
   * Share to Facebook
   */
  private shareToFacebook(shareData: ShareData): void {
    const url = encodeURIComponent(shareData.url || window.location.href);
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
  }

  /**
   * Share to WhatsApp
   */
  private shareToWhatsApp(shareData: ShareData): void {
    const text = encodeURIComponent(`${shareData.text}\n\n${shareData.url || ''}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  /**
   * Download image
   */
  private downloadImage(dataURL: string, filename: string): void {
    const link = document.createElement('a');
    link.href = dataURL;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Show toast notification
   */
  private showToast(message: string): void {
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-lg z-50';
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
      if (document.body.contains(toast)) {
        document.body.removeChild(toast);
      }
    }, 3000);
  }

  /**
   * Get category emoji
   */
  private getCategoryEmoji(category: string): string {
    switch (category) {
      case 'toxic':
        return '☢️';
      case 'eco':
        return '♻️';
      default:
        return '❓';
    }
  }

  /**
   * Get share message based on result
   */
  private getShareMessage(result: ClassificationResult): string {
    switch (result.category) {
      case 'toxic':
        return 'Remember to dispose of hazardous materials safely! 🚨';
      case 'eco':
        return 'Great! This item can be recycled. Let\'s keep our planet clean! 🌱';
      default:
        return 'Always check disposal guidelines when unsure! 🤔';
    }
  }

  /**
   * Convert data URL to blob
   */
  private async dataURLToBlob(dataURL: string): Promise<Blob> {
    const response = await fetch(dataURL);
    return response.blob();
  }

  /**
   * Check if file sharing is supported
   */
  private canShareFiles(): boolean {
    return 'canShare' in navigator &&
           navigator.canShare &&
           navigator.canShare({ files: [new File([], 'test')] });
  }

  /**
   * Create shareable summary image
   */
  async createSummaryImage(result: ClassificationResult, originalImage?: string): Promise<string> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas context not available');
    }

    // Set canvas size
    canvas.width = 800;
    canvas.height = 600;

    // Background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, this.getCategoryColor(result.category));
    gradient.addColorStop(1, this.getDarkerCategoryColor(result.category));

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw original image if provided
    if (originalImage) {
      try {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = originalImage;
        });

        const imgSize = 200;
        const imgX = (canvas.width - imgSize) / 2;
        const imgY = 50;

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(imgX, imgY, imgSize, imgSize, 10);
        ctx.clip();
        ctx.drawImage(img, imgX, imgY, imgSize, imgSize);
        ctx.restore();
      } catch (error) {
        console.warn('Failed to draw original image:', error);
      }
    }

    // Text content
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';

    // Title
    ctx.font = 'bold 48px Arial';
    ctx.fillText('EcoScan AR', canvas.width / 2, 320);

    // Category
    ctx.font = 'bold 36px Arial';
    ctx.fillText(result.category.toUpperCase(), canvas.width / 2, 370);

    // Confidence
    ctx.font = '24px Arial';
    ctx.fillText(
      `${Math.round(result.confidence * 100)}% Confidence`,
      canvas.width / 2,
      410
    );

    // Footer
    ctx.font = '18px Arial';
    ctx.fillText('AI-Powered Waste Classification', canvas.width / 2, 500);

    return canvas.toDataURL('image/jpeg', 0.8);
  }

  /**
   * Get category color
   */
  private getCategoryColor(category: string): string {
    switch (category) {
      case 'toxic':
        return '#ef4444';
      case 'eco':
        return '#22c55e';
      default:
        return '#f59e0b';
    }
  }

  /**
   * Get darker category color
   */
  private getDarkerCategoryColor(category: string): string {
    switch (category) {
      case 'toxic':
        return '#b91c1c';
      case 'eco':
        return '#15803d';
      default:
        return '#b45309';
    }
  }

  /**
   * Get service status
   */
  getStatus(): {
    webShareSupported: boolean;
    canShareFiles: boolean;
    clipboardSupported: boolean;
  } {
    return {
      webShareSupported: this.isWebShareSupported,
      canShareFiles: this.canShareFiles(),
      clipboardSupported: !!navigator.clipboard
    };
  }
}

// Create singleton instance
export const shareService = new ShareService();

// Add roundRect polyfill for older browsers
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) {
    this.beginPath();
    this.moveTo(x + radius, y);
    this.lineTo(x + width - radius, y);
    this.quadraticCurveTo(x + width, y, x + width, y + radius);
    this.lineTo(x + width, y + height - radius);
    this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    this.lineTo(x + radius, y + height);
    this.quadraticCurveTo(x, y + height, x, y + height - radius);
    this.lineTo(x, y + radius);
    this.quadraticCurveTo(x, y, x + radius, y);
    this.closePath();
  };
}