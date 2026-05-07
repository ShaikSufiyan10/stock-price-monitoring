import asyncHandler from "../middlewares/AsyncHandler";
import { CookieOptions, Request, Response } from "express";
import { Router } from "express";
import bcrypt from "bcrypt";

import {
  dbUserCheckV2,
  dbUserDelete,
  validate,
} from "../middlewares/Validator";
import {
  idValidater,
  loginValidator,
  roleParamsValidater,
  forgotPasswordValidator,
} from "../validators";
import config from "../config";
import { IBaseUser, Admin, User } from "../models";
import { Role, RoleEnum } from "../types";
import { BadRequest } from "../customErrors";
import {
  generateJwtToken,
  getModelByRole,
  getUserByRole,
  uploadLocal,
} from "../constants/lib";
import CONFIG from "../config";

const router = Router();

type AddUser = IBaseUser & {
  role: Role;
  password?: string;
  mobileNumber?: string;
  address?: string;
  photo?: string;
};

type ChangePassword = {
  newPassword: string;
  role: Role;
};

type UserFilterDropdown = {
  q: string;
  role: Role;
};

router.get(
  "/me",
  asyncHandler(async (req: Request, res: Response) => {
    const { _id: userId, role } = req.user;
    const model = getModelByRole(role);
    if (!model) throw new BadRequest("Invalid role");
    const user = await model.findById(userId);
    if (!user) throw new BadRequest(`User with id ${userId} not found`);
    res.json(user);
  })
);

router.get(
  "/users",
  asyncHandler(async (_req: Request, res: Response) => {
    const users = await User.find({});
    res.json({ users });
  })
);


router.get(
  "/dropdown",
  validate(roleParamsValidater), // Validate role param
  asyncHandler(async (req: Request, res: Response) => {
    const { q, role } = req.query as UserFilterDropdown;
    let toQuery = {};
    if (q) {
      toQuery = {
        ...toQuery,
        $or: [
          { name: { $regex: q, $options: "i" } },
          { email: { $regex: q, $options: "i" } },
        ],
      };
    }
    const modelToUse = getModelByRole(role);
    if (!modelToUse) throw new BadRequest("Invalid role");
    const users = await modelToUse.aggregate([
      { $match: toQuery },
      { $sort: { createdAt: -1 } },
      { $project: { _id: 1, name: 1 } },
    ]);
    res.json(users);
  })
);

router.post(
  "/login",
  validate(loginValidator),
  asyncHandler(async (req: Request, res: Response) => {
    const { email, password, role } = req.body as AddUser;

    const user: any = await getUserByRole(role, { email });

    if (!user) {
      throw new BadRequest(`No ${role} found with email ${email}`);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new BadRequest("Invalid password");
    }

    if (user.isAccepted === false) {
      return res.status(403).json({
        message: "Your account is awaiting admin approval.",
      });
    }

    const token = generateJwtToken(user as IBaseUser, role);
    res.cookie("token", token, CONFIG.COOKIE_SETTINGS as CookieOptions);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const toSendUser = {
      name: user.name,
      email: user.email,
      _id: user._id,
      role,
    };

    res.json({ msg: "Logged in successfully", user: toSendUser });
  })
);

router.post(
  "/change-password",
  validate(forgotPasswordValidator), // Validate newPassword and role
  asyncHandler(async (req: Request, res: Response) => {
    const { newPassword, role } = req.body as ChangePassword;
    const { email } = req.user;
    const user = await getUserByRole(role, { email });
    if (!user) throw new BadRequest(`No ${role} found with email ${email}`);
    const isMatch = await bcrypt.compare(newPassword, user.password);
    if (isMatch)
      throw new BadRequest(
        "New password cannot be the same as the old password"
      );
    const password = await bcrypt.hash(newPassword, config.SALT_ROUNDS);
    await user.updateOne({ password });
    res.json({ msg: "Password changed successfully" });
  })
);

router.post(
  "/register",
  uploadLocal.single("image"),
  asyncHandler(async (req: Request, res: Response) => {
    const {
      name,
      email,
      role,
      password,
      mobileNumber,
      address,
    } = req.body as AddUser;
    const file = req.file;
    if (!name || !email || !password || !mobileNumber || !role) {
      throw new Error(
        "Name, email, password, mobile number, and role are required"
      );
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) throw new Error("Invalid email format");
    const mobileRegex = /^\d{10}$/;
    if (!mobileRegex.test(mobileNumber))
      throw new Error("Mobile number must be 10 digits");
    const [existingUser, existingAdmin] = await Promise.all([
      User.findOne({ email }),
      Admin.findOne({ email }),
    ]);
    if (existingUser || existingAdmin) {
      throw new Error("Email is already in use");
    }
    const hashedPassword = await bcrypt.hash(
      password,
      CONFIG.SALT_ROUNDS || 10
    );
    const baseUser = {
      name,
      email,
      password: hashedPassword,
      mobileNumber,
      address: address || "",
      accountStatus: "Pending",
      accountCreatedAt: new Date(),
      statusUpdatedAt: new Date(),
    };
    let newUser;
    let msg = "";
    switch (role) {
      case RoleEnum.ADMIN:
        newUser = await Admin.create(baseUser);
        msg = "Admin created successfully";
        break;
      case RoleEnum.USER:
        newUser = await User.create({
          ...baseUser,
          image: file ? `${CONFIG.HOST}/static/uploads/${file.filename}` : "",
          fileType: file?.mimetype || "",
        });
        msg = "User created successfully";
        break;
      default:
        throw new Error("Invalid role");
    }
    const { password: _, ...userResponse } = newUser.toObject();

    res.status(201).json({
      msg,
      username: userResponse.name,
      email: userResponse.email,
      id: userResponse._id
    });
  })
);

router.patch(
  "/update-profile",
  uploadLocal.single("image"),
  asyncHandler(async (req: Request, res: Response) => {
    const { _id: userId, role } = req.user;
    const {
      name,
      mobileNumber,
      address,
    } = req.body;

    const file = req.file;
    const model = getModelByRole(role);
    if (!model) throw new BadRequest("Invalid role");

    const updateData: any = {
      ...(name && { name }),
      ...(mobileNumber && { mobileNumber }),
      ...(address && { address }),
    };

    // Handle profile image
    if (file) {
      updateData.image = `${CONFIG.HOST}/static/uploads/${file.filename}`;
      updateData.fileType = file?.mimetype || "";
    }

    const updatedUser = await model.findByIdAndUpdate(userId, updateData, {
      new: true,
    });

    if (!updatedUser) throw new BadRequest("User not found or update failed");

    const { password, ...userWithoutPassword } = updatedUser.toObject();

    res.json({
      msg: "Profile updated successfully",
      user: userWithoutPassword,
    });
  })
);

router.patch(
  "/admin/approve/:role/:id",
  validate(idValidater),
  asyncHandler(async (req: Request, res: Response) => {
    const { role, id } = req.params;
    const { status } = req.body;

    const isAccepted = String(status).toLowerCase() === "true";
    let updatedUser;

    if (role.toUpperCase() === RoleEnum.USER) {
      updatedUser = await User.findByIdAndUpdate(id, { isAccepted }, { new: true });
    } else {
      throw new BadRequest("Invalid role provided. Must be 'USER'.");
    }

    if (!updatedUser) {
      throw new BadRequest(`${role} not found or update failed`);
    }

    // ✅ Update accountStatus and timestamp
    updatedUser.accountStatus = isAccepted ? "Approved" : "Rejected";
    updatedUser.statusUpdatedAt = new Date();
    await updatedUser.save();

    res.json({
      msg: `${role.charAt(0).toUpperCase() + role.slice(1)} ${isAccepted ? "approved" : "rejected"} successfully`,
      user: updatedUser,
    });
  })
);


router.delete(
  "/:id",
  validate(idValidater),
  validate(roleParamsValidater),
  dbUserDelete(true),
  asyncHandler(async (_: Request, res: Response) => {
    res.json({ msg: "User deleted successfully" });
  })
);


export default router;



