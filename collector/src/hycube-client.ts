import type {
  HycubeDayValResponse,
  HycubeRealtimeValues,
  HycubeSystemInfo,
} from "../../shared/types.js";
import { config } from "./config.js";

const baseUrl = `http://${config.hycube.host}`;

let cachedToken: string | null = null;

async function authenticate(): Promise<string> {
  const credentials = `${config.hycube.user}:${config.hycube.password}`;
  const encoded = Buffer.from(credentials).toString("base64");

  const res = await fetch(`${baseUrl}/auth/`, {
    headers: { Authorization: `Basic ${encoded}` },
  });

  if (!res.ok) {
    throw new Error(`HyCube auth failed: ${res.status} ${res.statusText}`);
  }

  const token = await res.text();
  if (token === "unauthorized") {
    throw new Error("HyCube auth returned unauthorized");
  }

  cachedToken = token;
  return token;
}

async function getToken(): Promise<string> {
  if (cachedToken) return cachedToken;
  return authenticate();
}

async function fetchWithAuth(path: string): Promise<Response> {
  const token = await getToken();
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { Authorization: token },
  });

  if (res.status === 401) {
    cachedToken = null;
    const newToken = await authenticate();
    return fetch(`${baseUrl}${path}`, {
      headers: { Authorization: newToken },
    });
  }

  return res;
}

export async function getSystemInfo(): Promise<HycubeSystemInfo> {
  const res = await fetchWithAuth("/info/");
  if (!res.ok) {
    throw new Error(`Failed to get system info: ${res.status}`);
  }
  return res.json() as Promise<HycubeSystemInfo>;
}

export async function getRealtimeValues(): Promise<HycubeRealtimeValues> {
  const res = await fetchWithAuth("/get_values/");
  if (!res.ok) {
    throw new Error(`Failed to get realtime values: ${res.status}`);
  }
  return res.json() as Promise<HycubeRealtimeValues>;
}

export async function getDayValues(
  from: string,
  to: string,
): Promise<HycubeDayValResponse> {
  const res = await fetchWithAuth(
    `/day_val/?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );
  if (!res.ok) {
    throw new Error(`Failed to get day values: ${res.status}`);
  }
  return res.json() as Promise<HycubeDayValResponse>;
}
