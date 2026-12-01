import mongoose from "mongoose";

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Habit } from "../models/habit.model.js";
import { todayIn } from "../utils/dateUtils.js";

// Fields a client is allowed to set or change
const EDITABLE_FIELDS = [
  "title",
  "description",
  "icon",
  "color",
  "category",
  "frequency",
  "daysOfWeek",
  "targetCount",
  "startDate",
  "endDate",
];

// Rejects malformed ids before they reach Mongoose (which would throw a CastError)
const assertValidHabitId = (habitId) => {
  if (!mongoose.isValidObjectId(habitId)) {
    throw new ApiError(400, "Invalid habit id");
  }
};

// Empty strings from forms mean "no value"
const emptyToNull = (value) => (value === "" ? null : value);

// 1. Create Habit
const createHabit = asyncHandler(async (req, res) => {
  const body = req.body ?? {};

  if (typeof body.title !== "string" || !body.title.trim()) {
    throw new ApiError(400, "Habit title cannot be empty");
  }

  const data = {};

  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  }

  data.title = body.title.trim();
  data.endDate = emptyToNull(data.endDate) ?? null;

  // Default the start date to "today" in the user's own timezone
  data.startDate =
    emptyToNull(data.startDate) ?? todayIn(req.user.timezone || "Asia/Kolkata");

  // Only weekly habits carry selected weekdays
  if (data.frequency === "daily" || data.frequency === undefined) {
    data.daysOfWeek = [];
  }

  const habit = await Habit.create({
    ...data,
    userId: req.user._id,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, habit, "Habit created successfully"));
});

// 2. Get All User Habits
const getUserHabits = asyncHandler(async (req, res) => {
  const habits = await Habit.find({
    userId: req.user._id,
    isArchived: false,
  }).sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, habits, "Habits fetched successfully"));
});

// 3. Get Single Habit
const getHabitById = asyncHandler(async (req, res) => {
  assertValidHabitId(req.params.habitId);

  const habit = await Habit.findOne({
    _id: req.params.habitId,
    userId: req.user._id,
    isArchived: false,
  });

  if (!habit) {
    throw new ApiError(404, "Habit not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, habit, "Habit fetched successfully"));
});

// 4. Update Habit
const updateHabit = asyncHandler(async (req, res) => {
  assertValidHabitId(req.params.habitId);

  const updates = {};

  for (const field of EDITABLE_FIELDS) {
    if (req.body?.[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "No valid fields provided for update");
  }

  if (
    updates.title !== undefined &&
    (typeof updates.title !== "string" || !updates.title.trim())
  ) {
    throw new ApiError(400, "Habit title cannot be empty");
  }

  if (updates.title !== undefined) {
    updates.title = updates.title.trim();
  }

  if ("endDate" in updates) {
    updates.endDate = emptyToNull(updates.endDate) ?? null;
  }

  if ("startDate" in updates && !emptyToNull(updates.startDate)) {
    throw new ApiError(400, "Start date cannot be empty");
  }

  const habit = await Habit.findOne({
    _id: req.params.habitId,
    userId: req.user._id,
    isArchived: false,
  });

  if (!habit) {
    throw new ApiError(404, "Habit not found");
  }

  habit.set(updates);

  // Switching to a daily habit clears any selected weekdays
  if (habit.frequency === "daily") {
    habit.daysOfWeek = [];
  }

  // save() runs the schema's cross-field checks (date range, weekly days, ...)
  await habit.save();

  return res
    .status(200)
    .json(new ApiResponse(200, habit, "Habit updated successfully"));
});

// 5. Archive Habit (Soft Delete)
const archiveHabit = asyncHandler(async (req, res) => {
  assertValidHabitId(req.params.habitId);

  const habit = await Habit.findOneAndUpdate(
    {
      _id: req.params.habitId,
      userId: req.user._id,
      isArchived: false,
    },
    {
      $set: {
        isArchived: true,
        archivedAt: todayIn(req.user.timezone || "Asia/Kolkata"),
      },
    },
    {
      new: true,
    },
  );

  if (!habit) {
    throw new ApiError(404, "Habit not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, habit, "Habit archived successfully"));
});

// 6. Pause / Activate Habit
const toggleHabitStatus = asyncHandler(async (req, res) => {
  assertValidHabitId(req.params.habitId);

  const { isActive } = req.body ?? {};

  if (typeof isActive !== "boolean") {
    throw new ApiError(400, "isActive must be true or false");
  }

  const habit = await Habit.findOneAndUpdate(
    {
      _id: req.params.habitId,
      userId: req.user._id,
      isArchived: false,
    },
    {
      $set: { isActive },
    },
    {
      new: true,
    },
  );

  if (!habit) {
    throw new ApiError(404, "Habit not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        habit,
        isActive ? "Habit activated successfully" : "Habit paused successfully",
      ),
    );
});

export {
  createHabit,
  getUserHabits,
  getHabitById,
  updateHabit,
  archiveHabit,
  toggleHabitStatus,
};
