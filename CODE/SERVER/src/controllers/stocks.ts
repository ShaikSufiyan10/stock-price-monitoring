import asyncHandler from "../middlewares/AsyncHandler";
import { Request, Response, Router } from "express";
import axios from "axios";
import { BadRequest } from "../customErrors";
import { Alert } from "../models/alert.model";
import { StockHistory } from "../models/stockHistory.model";
import { AlertService } from "../services/alertService";

const router = Router();







const STOCK_SYMBOLS = ["AAPL", "GOOGL", "MSFT", "AMZN", "TSLA", "META"];

router.get(
  "/getall_stocks",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const stockPromises = STOCK_SYMBOLS.map(async (symbol) => {
        const response = await axios.get(
          `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=d67bd29r01qmckkcq74gd67bd29r01qmckkcq750`
        );

        const data = response.data;
        return {
          symbol,
          currentPrice: data.c,
          change: data.d,
          percentChange: data.dp,
          high: data.h,
          low: data.l,
          open: data.o,
          previousClose: data.pc,
          timestamp: new Date(),
        };
      });

      const allStocks = await Promise.all(stockPromises);

      res.json({
        count: allStocks.length,
        stocks: allStocks,
      });
    } catch (err) {
      console.error(err);
      throw new BadRequest("Failed to fetch all stock data");
    }
  })
);

/**
 * GET /stocks/:symbol
 * Get latest stock price from Finnhub
 */
router.get(
  "/:symbol",
  asyncHandler(async (req: Request, res: Response) => {
    const { symbol } = req.params;

    try {
      const response = await axios.get(
        `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=d67bd29r01qmckkcq74gd67bd29r01qmckkcq750`
      );

      if (!response.data || response.data.d === null) {
        throw new BadRequest("Stock data not found or invalid symbol");
      }

      const stockData = response.data;

      // Save to history
      await StockHistory.create({
        symbol: symbol.toUpperCase(),
        price: stockData.c,
        change: stockData.d,
        percentChange: stockData.dp,
        high: stockData.h,
        low: stockData.l,
        open: stockData.o,
        previousClose: stockData.pc,
        timestamp: new Date()
      });

      // Check for alerts for this stock
      await AlertService.checkAlertsForStock(symbol, stockData.c);

      res.json({
        symbol: symbol.toUpperCase(),
        currentPrice: stockData.c,
        change: stockData.d,
        percentChange: stockData.dp,
        high: stockData.h,
        low: stockData.l,
        open: stockData.o,
        previousClose: stockData.pc,
        timestamp: new Date()
      });
    } catch (err) {
      throw new BadRequest("Failed to fetch stock data");
    }
  })
);

/**
 * POST /stocks/alerts/test-email
 * Test email notification for alerts (admin only)
 */
router.post(
  "/alerts/test-email",
  asyncHandler(async (req: Request, res: Response) => {
    const { symbol, price } = req.body;

    // This should be admin-only in production
    const testAlerts = await AlertService.checkAlertsForStock(
      symbol || 'AAPL',
      price || 150
    );

    res.json({
      message: `Tested email notifications for ${symbol || 'AAPL'}`,
      triggeredAlerts: testAlerts.length,
      alerts: testAlerts
    });
  })
);

/**
 * GET /stocks/alerts/triggered
 * Get user's triggered alerts
 */
router.get(
  "/alerts/triggered",
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user._id;
    const { page = 1, limit = 10 } = req.query;

    const alerts = await Alert.find({
      user: userId,
      emailSent: true
    })
      .sort({ triggeredAt: -1 })
      .limit(Number(limit) * 1)
      .skip((Number(page) - 1) * Number(limit));

    const total = await Alert.countDocuments({
      user: userId,
      emailSent: true
    });

    res.json({
      alerts,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      total
    });
  })
);


/**
 * GET /stocks/:symbol/history
 * Get historical stock data
 */
router.get(
  "/:symbol/history",
  asyncHandler(async (req: Request, res: Response) => {
    const { symbol } = req.params;
    const { period = '24h' } = req.query;

    let hours = 24;
    if (period === '7d') hours = 24 * 7;
    if (period === '30d') hours = 24 * 30;

    const startTime = new Date(Date.now() - hours * 60 * 60 * 1000);

    const history = await StockHistory.find({
      symbol: symbol.toUpperCase(),
      timestamp: { $gte: startTime }
    }).sort({ timestamp: 1 }).limit(1000);

    res.json({
      symbol: symbol.toUpperCase(),
      period,
      data: history
    });
  })
);

/**
 * POST /stocks/alerts
 * Create a price alert
 */
router.post(
  "/alerts",
  asyncHandler(async (req: Request, res: Response) => {
    const { stockSymbol, targetPrice, condition = 'above' } = req.body;
    const userId = req.user._id;

    if (!stockSymbol || !targetPrice) {
      throw new BadRequest("Stock symbol and target price are required");
    }

    if (targetPrice <= 0) {
      throw new BadRequest("Target price must be positive");
    }

    // Check if similar active alert exists
    const existingAlert = await Alert.findOne({
      user: userId,
      stockSymbol: stockSymbol.toUpperCase(),
      targetPrice,
      condition,
      isActive: true
    });

    if (existingAlert) {
      throw new BadRequest("Alert already exists for this stock and price");
    }

    const newAlert = await Alert.create({
      user: userId,
      stockSymbol: stockSymbol.toUpperCase(),
      targetPrice,
      condition,
      isActive: true,
      emailSent: false,
    });

    res.status(201).json({
      msg: "Alert created successfully",
      alert: newAlert,
    });
  })
);

/**
 * GET /stocks/alerts
 * List all alerts for logged-in user
 */
router.get(
  "/user/alerts",
  asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user._id;
    const { page = 1, limit = 10, active } = req.query;

    const query: any = { user: userId };

    if (active !== undefined) {
      query.isActive = active === 'true';
    }

    const alerts = await Alert.find(query)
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

/**
 * PATCH /stocks/alerts/:id
 * Update an alert
 */
router.patch(
  "/alerts/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user._id;
    const { targetPrice, condition, isActive } = req.body;

    const alert = await Alert.findOne({ _id: id, user: userId });
    if (!alert) throw new BadRequest("Alert not found or unauthorized");

    const updateData: any = {};
    if (targetPrice !== undefined) updateData.targetPrice = targetPrice;
    if (condition !== undefined) updateData.condition = condition;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updatedAlert = await Alert.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    res.json({
      msg: "Alert updated successfully",
      alert: updatedAlert
    });
  })
);

/**
 * DELETE /stocks/alerts/:id
 * Delete a specific alert
 */
router.delete(
  "/alerts/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user._id;

    const alert = await Alert.findOneAndDelete({ _id: id, user: userId });
    if (!alert) throw new BadRequest("Alert not found or unauthorized");

    res.json({ msg: "Alert deleted successfully" });
  })
);

/**
 * GET /stocks/alerts/check
 * Check for triggered alerts (for cron job or manual trigger)
 */
router.get(
  "/alerts/check",
  asyncHandler(async (req: Request, res: Response) => {
    const { symbol, currentPrice } = req.query;

    if (!symbol || !currentPrice) {
      throw new BadRequest("Symbol and currentPrice are required");
    }

    const price = Number(currentPrice);
    const alerts = await Alert.find({
      stockSymbol: symbol.toString().toUpperCase(),
      isActive: true,
      emailSent: false,
      $or: [
        {
          condition: 'above',
          targetPrice: { $lte: price }
        },
        {
          condition: 'below',
          targetPrice: { $gte: price }
        }
      ]
    }).populate('user', 'name email');

    const triggeredAlerts = alerts.map(alert => ({
      alertId: alert._id,
      userId: alert.user._id,
      userEmail: (alert.user as any).email,
      userName: (alert.user as any).name,
      stockSymbol: alert.stockSymbol,
      targetPrice: alert.targetPrice,
      condition: alert.condition,
      currentPrice: price
    }));

    res.json({
      triggeredAlerts,
      message: `Found ${triggeredAlerts.length} triggered alerts`
    });
  })
);

export default router;