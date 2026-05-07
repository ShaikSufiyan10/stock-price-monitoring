import asyncHandler from "../middlewares/AsyncHandler";
import { Request, Response, Router } from "express";
import { User } from "../models/user.model";
import { Alert } from "../models/alert.model";
import { StockHistory } from "../models/stockHistory.model";
import { BadRequest } from "../customErrors";

const router = Router();

/**
 * GET /admin/users
 * Get all users with pagination and filtering
 */
router.get(
  "/users",
  asyncHandler(async (req: Request, res: Response) => {
    const { 
      page = 1, 
      limit = 10, 
      search = '',
      status = '' 
    } = req.query;

    const query: any = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (status) {
      query.accountStatus = status;
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(Number(limit) * 1)
      .skip((Number(page) - 1) * Number(limit));

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      total
    });
  })
);

/**
 * PATCH /admin/users/:id/status
 * Update user account status
 */
router.patch(
  "/users/:id/status",
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Active', 'Suspended', 'Pending', 'Ban', 'Warn'].includes(status)) {
      throw new BadRequest("Invalid status value");
    }

    const user = await User.findByIdAndUpdate(
      id,
      { 
        accountStatus: status,
        statusUpdatedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      throw new BadRequest("User not found");
    }

    res.json({
      msg: `User status updated to ${status}`,
      user
    });
  })
);

/**
 * GET /admin/stats
 * Get admin dashboard statistics
 */
router.get(
  "/stats",
  asyncHandler(async (req: Request, res: Response) => {
    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      totalAlerts,
      activeAlerts,
      triggeredAlerts,
      recentRegistrations
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ accountStatus: 'Active' }),
      User.countDocuments({ accountStatus: 'Suspended' }),
      Alert.countDocuments(),
      Alert.countDocuments({ isActive: true }),
      Alert.countDocuments({ emailSent: true }),
      User.find().sort({ createdAt: -1 }).limit(5).select('name email accountStatus createdAt')
    ]);

    res.json({
      userStats: {
        total: totalUsers,
        active: activeUsers,
        suspended: suspendedUsers
      },
      alertStats: {
        total: totalAlerts,
        active: activeAlerts,
        triggered: triggeredAlerts
      },
      recentRegistrations
    });
  })
);

/**
 * GET /admin/alerts
 * Get all alerts across users
 */
router.get(
  "/alerts",
  asyncHandler(async (req: Request, res: Response) => {
    const { 
      page = 1, 
      limit = 10,
      status = '' 
    } = req.query;

    const query: any = {};
    
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'triggered') {
      query.emailSent = true;
    }

    const alerts = await Alert.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(Number(limit) * 1)
      .skip((Number(page) - 1) * Number(limit));

    const total = await Alert.countDocuments(query);

    res.json({
      alerts,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      total
    });
  })
);

export default router;