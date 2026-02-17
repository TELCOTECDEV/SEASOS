import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:5000";
const AUTH_TOKEN = __ENV.AUTH_TOKEN || "";
const STAGE_TARGET = Number(__ENV.TARGET_VUS || 10000);

const authHeaders = AUTH_TOKEN
  ? { Authorization: `Bearer ${AUTH_TOKEN}` }
  : {};

export const options = {
  scenarios: {
    coherence_read_mix: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "2m", target: Math.floor(STAGE_TARGET * 0.2) },
        { duration: "3m", target: Math.floor(STAGE_TARGET * 0.6) },
        { duration: "4m", target: STAGE_TARGET },
        { duration: "2m", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<2000", "p(99)<3500"],
  },
};

function isOkStatus(status) {
  return status === 200 || status === 304;
}

function checkJsonArrayResponse(res, key) {
  if (res.status !== 200) return true;
  try {
    const body = res.json();
    return Array.isArray(body?.[key]);
  } catch (_) {
    return false;
  }
}

export default function () {
  const urgencesRes = http.get(`${BASE_URL}/api/urgences?page=1&limit=10`, {
    headers: authHeaders,
  });
  check(urgencesRes, {
    "urgences endpoint responds": (r) => isOkStatus(r.status),
  });

  const heatmapRes = http.get(`${BASE_URL}/api/dashboard/heatmap`, {
    headers: authHeaders,
  });
  check(heatmapRes, {
    "heatmap endpoint responds": (r) => isOkStatus(r.status),
    "heatmap payload coherent": (r) => checkJsonArrayResponse(r, "data"),
  });

  const zonesRes = http.get(`${BASE_URL}/api/dashboard/zones`, {
    headers: authHeaders,
  });
  check(zonesRes, {
    "zones endpoint responds": (r) => isOkStatus(r.status),
    "zones payload coherent": (r) => checkJsonArrayResponse(r, "data"),
  });

  if (AUTH_TOKEN) {
    const socketHealthRes = http.get(`${BASE_URL}/api/socket/health`, {
      headers: authHeaders,
    });
    check(socketHealthRes, {
      "socket health responds": (r) => isOkStatus(r.status),
    });
  }

  sleep(Math.random() * 0.5 + 0.2);
}
