/**
 * Mobile utilities for EcoScan AR
 * Handles mobile-specific features and optimizations
 */

export class MobileUtils {
  private static isInitialized = false;

  /**
   * Initialize mobile optimizations
   */
  static initialize(): void {
    if (this.isInitialized) return;

    this.setupViewportHeight();
    this.setupTouchOptimizations();
    this.setupOrientationHandler();
    this.setupPerformanceOptimizations();

    this.isInitialized = true;
  }

  /**
   * Fix viewport height issues on mobile browsers
   */
  private static setupViewportHeight(): void {
    const setVH = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);

      // Update CSS custom property for app height
      const appHeight = window.innerHeight;
      document.documentElement.style.setProperty('--app-height', `${appHeight}px`);
    };

    setVH();
    window.addEventListener('resize', setVH);
    window.addEventListener('orientationchange', () => {
      setTimeout(setVH, 100); // Delay for orientation change
    });
  }

  /**
   * Setup touch optimizations
   */
  private static setupTouchOptimizations(): void {
    // Prevent default touch behaviors that interfere with the app
    document.addEventListener('touchstart', (e) => {
      // Prevent zoom on double tap for specific elements
      if (e.target instanceof Element && e.target.classList.contains('prevent-zoom')) {
        e.preventDefault();
      }
    }, { passive: false });

    // Handle touch feedback
    document.addEventListener('touchstart', (e) => {
      if (e.target instanceof Element && e.target.tagName === 'BUTTON') {
        e.target.classList.add('active');
      }
    });

    document.addEventListener('touchend', (e) => {
      if (e.target instanceof Element && e.target.tagName === 'BUTTON') {
        setTimeout(() => {
          (e.target as Element).classList.remove('active');
        }, 150);
      }
    });
  }

  /**
   * Handle orientation changes
   */
  private static setupOrientationHandler(): void {
    let lastOrientation = window.orientation;

    const handleOrientationChange = () => {
      const currentOrientation = window.orientation;

      if (lastOrientation !== currentOrientation) {
        // Orientation changed
        document.body.classList.add('orientation-changing');

        setTimeout(() => {
          document.body.classList.remove('orientation-changing');
          // Trigger resize event for components that need to adjust
          window.dispatchEvent(new Event('orientationchanged'));
        }, 300);

        lastOrientation = currentOrientation;
      }
    };

    window.addEventListener('orientationchange', handleOrientationChange);
  }

  /**
   * Setup performance optimizations for mobile
   */
  private static setupPerformanceOptimizations(): void {
    // Reduce animations when battery is low
    if ('getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        const checkBattery = () => {
          if (battery.level < 0.2) {
            document.body.classList.add('low-battery');
          } else {
            document.body.classList.remove('low-battery');
          }
        };

        battery.addEventListener('levelchange', checkBattery);
        checkBattery();
      });
    }

    // Reduce animations when data saver is on
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      if (connection && connection.saveData) {
        document.body.classList.add('save-data');
      }
    }
  }

  /**
   * Check if device is mobile
   */
  static isMobile(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  }

  /**
   * Check if device is iOS
   */
  static isIOS(): boolean {
    return /iPad|iPhone|iPod/.test(navigator.userAgent);
  }

  /**
   * Check if device is Android
   */
  static isAndroid(): boolean {
    return /Android/.test(navigator.userAgent);
  }

  /**
   * Check if device is in standalone mode (PWA)
   */
  static isStandalone(): boolean {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    );
  }

  /**
   * Get device orientation
   */
  static getOrientation(): 'portrait' | 'landscape' {
    return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
  }

  /**
   * Vibrate device (if supported)
   */
  static vibrate(pattern: number | number[]): boolean {
    if ('vibrate' in navigator) {
      navigator.vibrate(pattern);
      return true;
    }
    return false;
  }

  /**
   * Check camera permissions
   */
  static async checkCameraPermission(): Promise<'granted' | 'denied' | 'prompt'> {
    try {
      const result = await navigator.permissions.query({ name: 'camera' as PermissionName });
      return result.state;
    } catch (error) {
      // Fallback: try to access camera to check permission
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach(track => track.stop());
        return 'granted';
      } catch {
        return 'denied';
      }
    }
  }

  /**
   * Prevent screen sleep during scanning
   */
  static async preventSleep(): Promise<any | null> {
    if ('wakeLock' in navigator) {
      try {
        const wakeLock = await (navigator as any).wakeLock.request('screen');
        return wakeLock;
      } catch (error) {
        console.warn('Wake lock failed:', error);
      }
    }
    return null;
  }

  /**
   * Share content using native share API
   */
  static async share(data: ShareData): Promise<boolean> {
    if ('share' in navigator) {
      try {
        await navigator.share(data);
        return true;
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Share failed:', error);
        }
      }
    }
    return false;
  }

  /**
   * Add to home screen prompt
   */
  static async promptInstall(deferredPrompt: any): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!deferredPrompt) return 'unavailable';

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      return outcome;
    } catch (error) {
      console.error('Install prompt failed:', error);
      return 'unavailable';
    }
  }

  /**
   * Get device info for debugging
   */
  static getDeviceInfo(): {
    userAgent: string;
    viewport: { width: number; height: number };
    pixelRatio: number;
    orientation: string;
    standalone: boolean;
    online: boolean;
    platform: string;
  } {
    return {
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      },
      pixelRatio: window.devicePixelRatio || 1,
      orientation: this.getOrientation(),
      standalone: this.isStandalone(),
      online: navigator.onLine,
      platform: navigator.platform
    };
  }

  /**
   * Haptic feedback for supported devices
   */
  static hapticFeedback(type: 'light' | 'medium' | 'heavy' = 'light'): void {
    // iOS haptic feedback
    if (this.isIOS() && 'Taptic Engine' in window) {
      const patterns = {
        light: [10],
        medium: [20],
        heavy: [30]
      };
      this.vibrate(patterns[type]);
    }
    // Android vibration
    else if (this.isAndroid()) {
      const patterns = {
        light: [50],
        medium: [100],
        heavy: [200]
      };
      this.vibrate(patterns[type]);
    }
  }

  /**
   * Format file size for mobile display
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  /**
   * Optimize image for mobile processing
   */
  static optimizeImageForMobile(
    canvas: HTMLCanvasElement,
    maxWidth: number = 800,
    quality: number = 0.8
  ): string {
    const { width, height } = canvas;

    if (width <= maxWidth) {
      return canvas.toDataURL('image/jpeg', quality);
    }

    const ratio = maxWidth / width;
    const newHeight = height * ratio;

    const optimizedCanvas = document.createElement('canvas');
    const ctx = optimizedCanvas.getContext('2d');

    optimizedCanvas.width = maxWidth;
    optimizedCanvas.height = newHeight;

    if (ctx) {
      ctx.drawImage(canvas, 0, 0, maxWidth, newHeight);
    }

    return optimizedCanvas.toDataURL('image/jpeg', quality);
  }

  /**
   * Check if reduced motion is preferred
   */
  static prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Check if dark mode is preferred
   */
  static prefersDarkMode(): boolean {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
}

// Auto-initialize on import
if (typeof window !== 'undefined') {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => MobileUtils.initialize());
  } else {
    MobileUtils.initialize();
  }
}