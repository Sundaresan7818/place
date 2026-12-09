
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected!");

    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error("Admin details missing in .env");
    }

    if (password.length < 12) {
      throw new Error("Password must be at least 12 characters");
    }

    const existing = await User.findOne({ email });

    if (existing) {
  const hashedPassword = await bcrypt.hash(password, 10);

  existing.name = name;
  existing.role = "admin";
  existing.password = hashedPassword;

  await existing.save();

  console.log("Admin account and password updated!");
  return;
}
    

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin"
    });

    console.log("Admin created successfully!");

  } catch (error) {
    console.error("ERROR:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("Admin setup finished.");
  }
}

seedAdmin();
