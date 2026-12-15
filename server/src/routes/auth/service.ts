/*************************************************
 * CineCircle
 * service.ts
 * Created by Sarankumar on 10/01/2025
 * Copyright © 2025 CineCircle. All rights reserved.
 *************************************************/

import bcrypt from "bcryptjs";
import UserModel from "../../model/UserModel";

const create = async (userData: any) => {
  const passwordHash = await bcrypt.hash(userData.password, 10);
  const data = await UserModel.create({
    ...userData,
    emailId: userData.emailId.toLowerCase(),
    username: userData.username.toLowerCase(),
    passwordHash,
  });
  return data ? data.toObject() : null;
};

const getByEmailId = async (emailId: string) => {
  return await UserModel.findOne({ emailId: emailId.toLowerCase() })
    .select("+passwordHash")
    .lean();
};

const getByUsername = async (username: string) => {
  return await UserModel.findOne({ username: username.toLowerCase() }).lean();
};

const getById = async (_id: string) => {
  return await UserModel.findById(_id).lean();
};

const verifyPassword = async (password: string, passwordHash: string): Promise<boolean> => {
  return await bcrypt.compare(password, passwordHash);
};

const updatePassword = async (_id: string, newPassword: string) => {
  const passwordHash = await bcrypt.hash(newPassword, 10);
  const data = await UserModel.findByIdAndUpdate(
    _id,
    { $set: { passwordHash } },
    { new: true }
  );
  return data ? data.toObject() : null;
};

const updateById = async (_id: string, updateData: any) => {
  const data = await UserModel.findByIdAndUpdate(
    _id,
    { $set: updateData },
    { new: true }
  );
  return data ? data.toObject() : null;
};

export = {
  create,
  getByEmailId,
  getByUsername,
  getById,
  verifyPassword,
  updatePassword,
  updateById,
};
