import jwt from "jsonwebtoken";

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.model.js";
import { deleteOnCloudinary, uploadOnCloudinary } from "../utils/cloudinary.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// Shared cookie options so every route sets and clears cookies the same way.
// REFRESH_TOKEN_EXPIRY should not be shorter than the refresh cookie lifetime.
const baseCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
});

const accessCookieOptions = () => ({
  ...baseCookieOptions(),
  maxAge: DAY_MS,
});

const refreshCookieOptions = () => ({
  ...baseCookieOptions(),
  maxAge: 10 * DAY_MS,
});

// Checks that a timezone string is a valid IANA timezone, e.g. "Asia/Kolkata"
const isValidTimezone = (timezone) => {
  if (typeof timezone !== "string" || !timezone.trim()) return false;

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Generate Access Token and Refresh Token
const generateAccessAndRefreshTokens = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  // Save refresh token in database
  user.refreshToken = refreshToken;

  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

// REGISTER USER
const registerUser = asyncHandler(async (req, res) => {
  const { fullName, username, email, password, phoneNumber, timezone } =
    req.body;

  // 1. Validate required fields
  if (
    [fullName, username, email, password].some(
      (field) => typeof field !== "string" || field.trim() === "",
    )
  ) {
    throw new ApiError(400, "All required fields are required");
  }

  if (!EMAIL_REGEX.test(email.trim())) {
    throw new ApiError(400, "Please enter a valid email address");
  }

  if (password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters long");
  }

  // 2. Normalize input
  const normalizedUsername = username.toLowerCase().trim();
  const normalizedEmail = email.toLowerCase().trim();

  // 3. Check existing email
  const existingEmail = await User.findOne({ email: normalizedEmail });

  if (existingEmail) {
    throw new ApiError(409, "Email is already registered");
  }

  // 4. Check existing username
  const existingUsername = await User.findOne({ username: normalizedUsername });

  if (existingUsername) {
    throw new ApiError(409, "Username is already taken");
  }

  // 5. Upload avatar (optional)
  const avatarLocalPath = req.file?.path;

  let avatarUrl = "";

  if (avatarLocalPath) {
    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if (!avatar) {
      throw new ApiError(500, "Avatar upload failed");
    }

    avatarUrl = avatar.secure_url;
  }

  // 6. Create user
  const user = await User.create({
    fullName: fullName.trim(),
    username: normalizedUsername,
    email: normalizedEmail,
    password,
    phoneNumber: phoneNumber?.trim() || undefined,
    avatar: avatarUrl,
    ...(isValidTimezone(timezone) && { timezone: timezone.trim() }),
  });

  // 7. Get user without sensitive information
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken",
  );

  if (!createdUser) {
    throw new ApiError(500, "Something went wrong while creating user");
  }

  return res
    .status(201)
    .json(new ApiResponse(201, createdUser, "User registered successfully"));
});

// LOGIN USER
const loginUser = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;

  // 1. Validate input
  if (
    (typeof username !== "string" || !username.trim()) &&
    (typeof email !== "string" || !email.trim())
  ) {
    throw new ApiError(400, "Username or email and password are required");
  }

  if (!password || typeof password !== "string") {
    throw new ApiError(400, "Username or email and password are required");
  }

  // 2. Normalize input
  const normalizedUsername = username?.toLowerCase().trim();
  const normalizedEmail = email?.toLowerCase().trim();

  // 3. Find user by username OR email
  const existingUser = await User.findOne({
    $or: [
      ...(normalizedEmail ? [{ email: normalizedEmail }] : []),
      ...(normalizedUsername ? [{ username: normalizedUsername }] : []),
    ],
  });

  // Same message for "no user" and "wrong password" so accounts can't be probed
  if (!existingUser) {
    throw new ApiError(401, "Invalid credentials");
  }

  // 4. Check password
  const isPasswordValid = await existingUser.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid credentials");
  }

  // 5. Generate tokens
  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
    existingUser._id,
  );

  // 6. Get user without sensitive information
  const loggedInUser = await User.findById(existingUser._id).select(
    "-password -refreshToken",
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, accessCookieOptions())
    .cookie("refreshToken", refreshToken, refreshCookieOptions())
    .json(
      new ApiResponse(200, { user: loggedInUser }, "User logged in successfully"),
    );
});

// LOGOUT
const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $unset: { refreshToken: 1 },
  });

  return res
    .status(200)
    .clearCookie("accessToken", baseCookieOptions())
    .clearCookie("refreshToken", baseCookieOptions())
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});

// REFRESH ACCESS TOKEN
const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Unauthorized request");
  }

  let decodedToken;

  try {
    decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET,
    );
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  // refreshToken is select:false, so it must be requested explicitly
  const user = await User.findById(decodedToken?._id).select("+refreshToken");

  if (!user) {
    throw new ApiError(401, "Invalid refresh token");
  }

  if (incomingRefreshToken !== user.refreshToken) {
    throw new ApiError(401, "Refresh token is expired or already used");
  }

  const { accessToken, refreshToken: newRefreshToken } =
    await generateAccessAndRefreshTokens(user._id);

  return res
    .status(200)
    .cookie("accessToken", accessToken, accessCookieOptions())
    .cookie("refreshToken", newRefreshToken, refreshCookieOptions())
    .json(new ApiResponse(200, {}, "Access token refreshed successfully"));
});

// GET USER DETAILS
const userDetails = asyncHandler(async (req, res) => {
  const user = req.user;

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        avatar: user.avatar,
        phoneNumber: user.phoneNumber,
        timezone: user.timezone,
        isVerified: user.isVerified,
        isPhoneVerified: user.isPhoneVerified,
        createdAt: user.createdAt,
      },
      "Current user details fetched successfully",
    ),
  );
});

// UPDATE PROFILE (full name, phone number, timezone)
const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phoneNumber, timezone } = req.body;

  const updates = {};

  if (fullName !== undefined) {
    if (typeof fullName !== "string" || !fullName.trim()) {
      throw new ApiError(400, "Full name cannot be empty");
    }

    updates.fullName = fullName.trim();
  }

  if (phoneNumber !== undefined) {
    if (phoneNumber !== null && typeof phoneNumber !== "string") {
      throw new ApiError(400, "Invalid phone number");
    }

    const cleaned = phoneNumber?.trim();

    // An empty value removes the number (the unique index ignores nulls)
    updates.phoneNumber = cleaned ? cleaned : null;
  }

  if (timezone !== undefined) {
    if (!isValidTimezone(timezone)) {
      throw new ApiError(400, "Invalid timezone");
    }

    updates.timezone = timezone.trim();
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No valid fields provided for update");
  }

  let user;

  try {
    user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: "after", runValidators: true },
    ).select("-password -refreshToken");
  } catch (error) {
    if (error?.code === 11000) {
      throw new ApiError(409, "Phone number is already in use");
    }

    throw error;
  }

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Profile updated successfully"));
});

// CHANGE CURRENT PASSWORD
const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    throw new ApiError(400, "Old password and new password are required");
  }

  if (typeof newPassword !== "string" || newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters long");
  }

  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const checkPassword = await user.isPasswordCorrect(oldPassword);

  if (!checkPassword) {
    throw new ApiError(400, "Invalid old password");
  }

  if (oldPassword === newPassword) {
    throw new ApiError(400, "New password must be different from old password");
  }

  user.password = newPassword;

  // Clear stored refresh token (logs out other devices)
  user.refreshToken = undefined;

  await user.save();

  return res
    .status(200)
    .clearCookie("accessToken", baseCookieOptions())
    .clearCookie("refreshToken", baseCookieOptions())
    .json(
      new ApiResponse(200, {}, "Password changed successfully. Please log in."),
    );
});

// UPDATE USER AVATAR
const updateUserAvatar = asyncHandler(async (req, res) => {
  const avatarLocalPath = req.file?.path;

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar file is missing");
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  if (!avatar?.secure_url) {
    throw new ApiError(400, "Error while uploading avatar. Try again");
  }

  const userOldAvatarUrl = req.user?.avatar;

  const user = await User.findByIdAndUpdate(
    req.user?._id,
    { $set: { avatar: avatar.secure_url } },
    { returnDocument: "after" },
  ).select("-password -refreshToken");

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Delete the old avatar, but never fail the request because of it
  if (userOldAvatarUrl) {
    try {
      await deleteOnCloudinary(userOldAvatarUrl);
    } catch (error) {
      console.error("Old avatar cleanup failed:", error.message);
    }
  }

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Avatar updated successfully"));
});

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changeCurrentPassword,
  userDetails,
  updateProfile,
  updateUserAvatar,
};
