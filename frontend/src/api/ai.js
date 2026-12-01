import API from "./axios";

// Get the weekly AI report.
// The server keeps one report per day; pass refresh = true to regenerate it.
export const getAiAnalysis = async (refresh = false) => {
  const response = await API.get("/ai/weekly-report", {
    params: refresh ? { refresh: "true" } : {},
  });
  return response.data;
};
