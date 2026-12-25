let tokenProvider = null;

export function setTokenProvider(provider) {
  tokenProvider = provider;
}

async function request(path, options = {}) {
  const token = tokenProvider ? await tokenProvider() : null;
  const headers = { ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...options, headers });
  if (!response.ok) {
    let detail = "Something went wrong.";
    try {
      const data = await response.json();
      if (typeof data.detail === "string") detail = data.detail;
      else if (Array.isArray(data.detail) && data.detail.length) {
        detail = data.detail.map((error) => error.msg || "Please check the input.").join(" ");
      }
    } catch {
      detail = "The server did not answer.";
    }
    throw new Error(detail);
  }
  return response.json();
}

function post(path, body) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export const getSample = (mode) => request(`/api/sample?mode=${encodeURIComponent(mode)}`);
export const detect = (rates, startMoney) => post("/api/detect", { rates, start_money: startMoney });
export const writeStory = (rates, startMoney, words) =>
  post("/api/story", { rates, start_money: startMoney, words });
export const getCloudProfile = () => request("/api/profile");
export const saveCloudProfile = (profile) => request("/api/profile", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(profile),
});
export const deleteCloudProfile = () => request("/api/profile", { method: "DELETE" });
export const startMatch = (routeId) => post("/api/matches/start", { route_id: routeId });
export const recordMatchTrade = (matchId, target) => post("/api/matches/trade", { match_id: matchId, target });
export const submitMatch = (matchId, result) => post("/api/matches/finish", { match_id: matchId, result });
export const abandonMatch = (matchId) => post("/api/matches/abandon", { match_id: matchId });
