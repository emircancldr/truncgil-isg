// The endpoints of the journeys with their p95 limit in milliseconds (NFR-01): lists and details
// 300, with 80 as the goal; dashboard 1000. Uploads and logins are only measured.
export const GOAL = 80;
export const LIMITS = {
  "notifications: unread count": 300,
  "notifications: list": 300,
  me: 300,
  "reports: own list": 300,
  "reports: queue": 300,
  "reports: all": 300,
  "reports: search": 300,
  "report: detail": 300,
  "report: comments": 300,
  "report: timeline": 300,
  "report: submit": 300,
  "work orders: list": 300,
  "work orders: teams": 300,
  "work order: detail": 300,
  "work order: comments": 300,
  "work order: timeline": 300,
  "map: work orders": 1000,
  "dashboard: summary": 1000,
  "dashboard: trends": 1000,
  "photo: signed address": null,
  "photo: upload to storage": null,
  "photo: check": null,
  login: null,
};
