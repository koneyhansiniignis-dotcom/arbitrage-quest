async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    let detail = "Something went wrong.";
    try {
      const data = await response.json();
      detail = typeof data.detail === "string" ? data.detail : "Please check the rates you typed.";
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

export const getSample = (mode) => request(`/api/sample?mode=${mode}`);
export const detect = (rates, startMoney) => post("/api/detect", { rates, start_money: startMoney });
export const writeStory = (rates, startMoney, words) =>
  post("/api/story", { rates, start_money: startMoney, words });
