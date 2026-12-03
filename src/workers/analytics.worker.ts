import { computeFullAnalytics, type AnalyticsInput, type FullAnalyticsReport } from '../analytics/analyticsService';

interface WorkerRequest {
  requestId: number;
  payload: AnalyticsInput;
}

interface WorkerResponse {
  requestId: number;
  report: FullAnalyticsReport;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, payload } = event.data;
  const report = computeFullAnalytics(payload);
  const response: WorkerResponse = { requestId, report };
  self.postMessage(response);
};
