// Simple Error-Free Monitoring for EcoScan AR
(function() {
  'use strict';

  // Basic error tracking
  window.addEventListener('error', function(event) {
    console.warn('Error caught:', event.message);
  });

  // Basic performance tracking
  window.addEventListener('load', function() {
    setTimeout(function() {
      try {
        if (performance && performance.timing) {
          const timing = performance.timing;
          const metrics = {
            loadTime: timing.loadEventEnd - timing.navigationStart,
            domReady: timing.domContentLoadedEventEnd - timing.navigationStart,
            firstByte: timing.responseStart - timing.navigationStart
          };

          console.log('Performance Metrics:', metrics);
        }
      } catch (error) {
        // Silently handle errors
      }
    }, 1000);
  });

  // Simple user interaction tracking
  let clickCount = 0;
  document.addEventListener('click', function() {
    clickCount++;
  });

  // Export simple stats
  window.EcoScanStats = {
    getClickCount: function() { return clickCount; },
    getTimestamp: function() { return Date.now(); }
  };

  console.log('Simple monitoring initialized');
})();