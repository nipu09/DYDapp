import API from "./axios";

// Register user
// userData can be a plain object or FormData (when an avatar is attached)
export const registerUser = async (userData) => {
  const response = await API.post("/users/register", userData);
  return response.data;
};

// Login user
export const loginUser = async (credentials) => {
  const response = await API.post("/users/login", credentials);
  return response.data;
};

// Get profile
export const getCurrentUser = async () => {
  const response = await API.get("/users/me");
  return response.data;
};

// Update profile: { fullName, phoneNumber, timezone }
export const updateProfile = async (updates) => {
  const response = await API.patch("/users/me", updates);
  return response.data;
};

// Change password: { oldPassword, newPassword }
export const changePassword = async (passwords) => {
  const response = await API.patch("/users/change-password", passwords);
  return response.data;
};

// Replace avatar (file is a File from an <input type="file">)
export const updateAvatar = async (file) => {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await API.patch("/users/avatar", formData);
  return response.data;
};

// Logout user
export const logoutUser = async () => {
  const response = await API.post("/users/logout");
  return response.data;
};
