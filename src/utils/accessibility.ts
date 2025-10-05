/**
 * Accessibility utilities for EcoScan AR
 * Ensures the app is usable by people with disabilities
 */

export class AccessibilityUtils {
  private static focusableElements = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');

  /**
   * Announce message to screen readers
   */
  static announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', priority);
    announcer.setAttribute('aria-atomic', 'true');
    announcer.setAttribute('class', 'sr-only');
    announcer.textContent = message;

    document.body.appendChild(announcer);

    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcer);
    }, 1000);
  }

  /**
   * Trap focus within an element
   */
  static trapFocus(element: HTMLElement): () => void {
    const focusableElements = element.querySelectorAll(this.focusableElements);
    const firstFocusable = focusableElements[0] as HTMLElement;
    const lastFocusable = focusableElements[focusableElements.length - 1] as HTMLElement;

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstFocusable) {
            e.preventDefault();
            lastFocusable.focus();
          }
        } else {
          if (document.activeElement === lastFocusable) {
            e.preventDefault();
            firstFocusable.focus();
          }
        }
      }
    };

    element.addEventListener('keydown', handleTabKey);

    // Return cleanup function
    return () => {
      element.removeEventListener('keydown', handleTabKey);
    };
  }

  /**
   * Focus first focusable element in container
   */
  static focusFirst(container: HTMLElement): boolean {
    const focusableElements = container.querySelectorAll(this.focusableElements);
    const firstFocusable = focusableElements[0] as HTMLElement;

    if (firstFocusable) {
      firstFocusable.focus();
      return true;
    }
    return false;
  }

  /**
   * Get next focusable element
   */
  static getNextFocusable(
    current: HTMLElement,
    container: HTMLElement = document.body
  ): HTMLElement | null {
    const focusableElements = Array.from(
      container.querySelectorAll(this.focusableElements)
    ) as HTMLElement[];

    const currentIndex = focusableElements.indexOf(current);
    if (currentIndex === -1) return null;

    const nextIndex = (currentIndex + 1) % focusableElements.length;
    return focusableElements[nextIndex];
  }

  /**
   * Get previous focusable element
   */
  static getPreviousFocusable(
    current: HTMLElement,
    container: HTMLElement = document.body
  ): HTMLElement | null {
    const focusableElements = Array.from(
      container.querySelectorAll(this.focusableElements)
    ) as HTMLElement[];

    const currentIndex = focusableElements.indexOf(current);
    if (currentIndex === -1) return null;

    const prevIndex = currentIndex === 0 ? focusableElements.length - 1 : currentIndex - 1;
    return focusableElements[prevIndex];
  }

  /**
   * Add skip link for keyboard navigation
   */
  static addSkipLink(targetId: string, text: string = 'Skip to main content'): void {
    const skipLink = document.createElement('a');
    skipLink.href = `#${targetId}`;
    skipLink.textContent = text;
    skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 bg-blue-600 text-white p-2 z-50';

    skipLink.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.getElementById(targetId);
      if (target) {
        target.focus();
        target.scrollIntoView();
      }
    });

    document.body.insertBefore(skipLink, document.body.firstChild);
  }

  /**
   * Generate unique ID for accessibility labels
   */
  static generateId(prefix: string = 'a11y'): string {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Set up keyboard navigation for a list
   */
  static setupListNavigation(
    listElement: HTMLElement,
    itemSelector: string = '[role="option"], button, a'
  ): () => void {
    const handleKeyDown = (e: KeyboardEvent) => {
      const items = Array.from(listElement.querySelectorAll(itemSelector)) as HTMLElement[];
      const currentIndex = items.findIndex(item => item === document.activeElement);

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          const nextIndex = (currentIndex + 1) % items.length;
          items[nextIndex]?.focus();
          break;

        case 'ArrowUp':
          e.preventDefault();
          const prevIndex = currentIndex === 0 ? items.length - 1 : currentIndex - 1;
          items[prevIndex]?.focus();
          break;

        case 'Home':
          e.preventDefault();
          items[0]?.focus();
          break;

        case 'End':
          e.preventDefault();
          items[items.length - 1]?.focus();
          break;

        case 'Enter':
        case ' ':
          if (document.activeElement && items.includes(document.activeElement as HTMLElement)) {
            e.preventDefault();
            (document.activeElement as HTMLElement).click();
          }
          break;
      }
    };

    listElement.addEventListener('keydown', handleKeyDown);

    return () => {
      listElement.removeEventListener('keydown', handleKeyDown);
    };
  }

  /**
   * Check if reduced motion is preferred
   */
  static prefersReducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Check if high contrast is preferred
   */
  static prefersHighContrast(): boolean {
    return window.matchMedia('(prefers-contrast: high)').matches;
  }

  /**
   * Describe image for screen readers
   */
  static describeImage(
    img: HTMLImageElement,
    description: string,
    isDecorative: boolean = false
  ): void {
    if (isDecorative) {
      img.setAttribute('alt', '');
      img.setAttribute('aria-hidden', 'true');
    } else {
      img.setAttribute('alt', description);
    }
  }

  /**
   * Create accessible modal
   */
  static createAccessibleModal(
    content: HTMLElement,
    options: {
      title?: string;
      closeLabel?: string;
      onClose?: () => void;
    } = {}
  ): HTMLElement {
    const modal = document.createElement('div');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';

    if (options.title) {
      const titleId = this.generateId('modal-title');
      modal.setAttribute('aria-labelledby', titleId);

      const titleElement = document.createElement('h2');
      titleElement.id = titleId;
      titleElement.textContent = options.title;
      titleElement.className = 'sr-only';
      modal.appendChild(titleElement);
    }

    const container = document.createElement('div');
    container.className = 'bg-white rounded-lg p-6 max-w-md w-full mx-4';
    container.appendChild(content);

    if (options.onClose) {
      const closeButton = document.createElement('button');
      closeButton.textContent = options.closeLabel || 'Close';
      closeButton.className = 'absolute top-2 right-2 text-gray-400 hover:text-gray-600';
      closeButton.setAttribute('aria-label', options.closeLabel || 'Close modal');
      closeButton.addEventListener('click', options.onClose);

      container.style.position = 'relative';
      container.appendChild(closeButton);

      // Close on Escape key
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          options.onClose?.();
        }
      };
      document.addEventListener('keydown', handleEscape);

      // Clean up listener when modal is removed
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.removedNodes.forEach((node) => {
            if (node === modal) {
              document.removeEventListener('keydown', handleEscape);
              observer.disconnect();
            }
          });
        });
      });
      observer.observe(document.body, { childList: true });
    }

    modal.appendChild(container);

    // Trap focus
    const releaseTrap = this.trapFocus(modal);

    // Release trap when modal is removed
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.removedNodes.forEach((node) => {
          if (node === modal) {
            releaseTrap();
            observer.disconnect();
          }
        });
      });
    });
    observer.observe(document.body, { childList: true });

    return modal;
  }

  /**
   * Create accessible toast notification
   */
  static createToast(
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' = 'info',
    duration: number = 5000
  ): HTMLElement {
    const toast = document.createElement('div');
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');

    const typeClasses = {
      info: 'bg-blue-600 text-white',
      success: 'bg-green-600 text-white',
      warning: 'bg-yellow-600 text-white',
      error: 'bg-red-600 text-white'
    };

    toast.className = `fixed bottom-4 left-4 right-4 ${typeClasses[type]} p-4 rounded-lg shadow-lg z-50 transform transition-transform duration-300 translate-y-full`;
    toast.textContent = message;

    document.body.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      toast.style.transform = 'translateY(0)';
    });

    // Announce to screen readers
    this.announce(message, type === 'error' ? 'assertive' : 'polite');

    // Auto remove
    setTimeout(() => {
      toast.style.transform = 'translateY(100%)';
      setTimeout(() => {
        if (document.body.contains(toast)) {
          document.body.removeChild(toast);
        }
      }, 300);
    }, duration);

    return toast;
  }

  /**
   * Add screen reader only text
   */
  static addScreenReaderText(element: HTMLElement, text: string): void {
    const srText = document.createElement('span');
    srText.className = 'sr-only';
    srText.textContent = text;
    element.appendChild(srText);
  }

  /**
   * Set up roving tabindex for a group of elements
   */
  static setupRovingTabindex(
    container: HTMLElement,
    itemSelector: string,
    initialIndex: number = 0
  ): () => void {
    const items = Array.from(container.querySelectorAll(itemSelector)) as HTMLElement[];

    // Set initial tabindex
    items.forEach((item, index) => {
      item.setAttribute('tabindex', index === initialIndex ? '0' : '-1');
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      const currentIndex = items.findIndex(item => item === document.activeElement);
      let nextIndex = currentIndex;

      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
          e.preventDefault();
          nextIndex = (currentIndex + 1) % items.length;
          break;

        case 'ArrowLeft':
        case 'ArrowUp':
          e.preventDefault();
          nextIndex = currentIndex === 0 ? items.length - 1 : currentIndex - 1;
          break;

        case 'Home':
          e.preventDefault();
          nextIndex = 0;
          break;

        case 'End':
          e.preventDefault();
          nextIndex = items.length - 1;
          break;

        default:
          return;
      }

      // Update tabindex
      items[currentIndex]?.setAttribute('tabindex', '-1');
      items[nextIndex]?.setAttribute('tabindex', '0');
      items[nextIndex]?.focus();
    };

    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }
}

// Add screen reader only class to CSS if not already present
if (typeof document !== 'undefined') {
  const addSROnlyStyles = () => {
    if (!document.querySelector('#sr-only-styles')) {
      const style = document.createElement('style');
      style.id = 'sr-only-styles';
      style.textContent = `
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        .focus\\:not-sr-only:focus {
          position: static;
          width: auto;
          height: auto;
          padding: inherit;
          margin: inherit;
          overflow: visible;
          clip: auto;
          white-space: normal;
        }
      `;
      document.head.appendChild(style);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addSROnlyStyles);
  } else {
    addSROnlyStyles();
  }
}