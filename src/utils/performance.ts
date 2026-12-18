export interface PerformanceAnalyticsPayload {
  type: 'performance';
  name: 'page_load_performance';
  path: string;
  clientTimestamp: number;
  metadata: {
    dns: number;
    tcp: number;
    ttfb: number;
    domLoad: number;
    fullLoad: number;
  };
}

function toSafeMetricMs(value: number): number {
  return Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
}

export function buildPerformanceAnalyticsEvent(
  navigation: Pick<
    PerformanceNavigationTiming,
    | 'domainLookupStart'
    | 'domainLookupEnd'
    | 'connectStart'
    | 'connectEnd'
    | 'startTime'
    | 'responseStart'
    | 'domContentLoadedEventEnd'
    | 'loadEventEnd'
  >,
  pathname: string,
  timestamp: number = Date.now()
): PerformanceAnalyticsPayload {
  const safePath = (pathname || '/').slice(0, 256);
  return {
    type: 'performance',
    name: 'page_load_performance',
    path: safePath,
    clientTimestamp: timestamp,
    metadata: {
      dns: toSafeMetricMs(navigation.domainLookupEnd - navigation.domainLookupStart),
      tcp: toSafeMetricMs(navigation.connectEnd - navigation.connectStart),
      ttfb: toSafeMetricMs(navigation.responseStart - navigation.startTime),
      domLoad: toSafeMetricMs(navigation.domContentLoadedEventEnd - navigation.startTime),
      fullLoad: toSafeMetricMs(navigation.loadEventEnd - navigation.startTime),
    },
  };
}

export const trackPerformance = () => {
  window.addEventListener('load', () => {
    setTimeout(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;

      if (navigation) {
        const event = buildPerformanceAnalyticsEvent(navigation, window.location.pathname, Date.now());

        // Use a keepalive fetch to send analytics data
        fetch('/api/v1/analytics/track', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ events: [event] }),
          keepalive: true,
        }).catch(() => {
          // Silent catch for analytics failure
        });
      }
    }, 0);
  });
};
