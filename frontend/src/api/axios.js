import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

// Requests that must never trigger a token refresh
const NO_REFRESH_URLS = [
  "/users/login",
  "/users/register",
  "/users/refresh-token",
  "/users/logout",
];

// One refresh at a time: parallel 401s all wait for the same refresh call
let refreshPromise = null;

const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = API.post("/users/refresh-token").finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

// When the short-lived access token expires, quietly get a new one with the
// refresh cookie and retry the original request once.
API.interceptors.response.use(
  (response) => response,

  async (error) => {
    const original = error.config;

    const isUnauthorized = error.response?.status === 401;
    const skip = NO_REFRESH_URLS.some((url) => original?.url?.includes(url));

    if (!isUnauthorized || !original || original._retry || skip) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      await refreshSession();
      return API(original);
    } catch (refreshError) {
      return Promise.reject(error);
    }
  },
);

export default API;
