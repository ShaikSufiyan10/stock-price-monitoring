import { Alert } from "../models/alert.model";
import { User } from "../models/user.model";
import axios from "axios";
import { sendMail } from "../constants/lib"; // Import your existing sendMail function

export class AlertService {
  /**
   * Check and trigger alerts for a specific stock
   */
  static async checkAlertsForStock(symbol: string, currentPrice: number): Promise<any[]> {
    const alerts = await Alert.find({
      stockSymbol: symbol.toUpperCase(),
      isActive: true,
      emailSent: false,
      $or: [
        { 
          condition: 'above', 
          targetPrice: { $lte: currentPrice } 
        },
        { 
          condition: 'below', 
          targetPrice: { $gte: currentPrice } 
        }
      ]
    }).populate('user', 'name email');

    const triggeredAlerts = [];
    
    for (const alert of alerts) {
      // Mark alert as triggered
      alert.emailSent = true;
      alert.triggeredAt = new Date();
      await alert.save();

      // Send email notification
      await this.sendAlertNotification(alert, currentPrice);
      
      triggeredAlerts.push({
        alertId: alert._id,
        userId: alert.user._id,
        userEmail: (alert.user as any).email,
        userName: (alert.user as any).name,
        stockSymbol: alert.stockSymbol,
        targetPrice: alert.targetPrice,
        condition: alert.condition,
        currentPrice,
        triggeredAt: new Date()
      });
    }

    return triggeredAlerts;
  }

  /**
   * Send alert notification via email
   */
  private static async sendAlertNotification(alert: any, currentPrice: number): Promise<void> {
    const user = alert.user;
    const stockSymbol = alert.stockSymbol;
    const targetPrice = alert.targetPrice;
    const condition = alert.condition;
    
    // Create meaningful subject and message
    const subject = `🚨 Stock Alert Triggered: ${stockSymbol}`;
    
    const direction = condition === 'above' ? 'rose above' : 'fell below';
    const message = `Your stock alert for ${stockSymbol} has been triggered! The stock price ${direction} your target price of $${targetPrice}. Current price: $${currentPrice}.`;

    try {
      // Prepare email template variables
      const templateVariables = {
        userName: user.name,
        stockSymbol,
        targetPrice: targetPrice.toString(),
        currentPrice: currentPrice.toString(),
        condition,
        direction,
        triggeredAt: new Date().toLocaleString(),
        message,
        subject
      };

      // Send email using your existing sendMail function
      await sendMail(
        user.email,
        subject,
        'stock-alert.html', // You'll need to create this template
        templateVariables
      );

      console.log(`✅ Alert notification sent to ${user.email} for ${stockSymbol}`);
      
    } catch (error) {
      console.error(`❌ Failed to send alert email to ${user.email}:`, error);
      // Don't throw error here to prevent blocking other alerts
    }
  }

  /**
   * Send simple alert email without template (fallback)
   */
  private static async sendSimpleAlertEmail(user: any, stockSymbol: string, targetPrice: number, currentPrice: number, condition: string): Promise<void> {
    const subject = `Stock Alert: ${stockSymbol}`;
    const direction = condition === 'above' ? 'rose above' : 'fell below';
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; }
          .alert { background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 5px; }
          .price { font-size: 24px; font-weight: bold; color: #e74c3c; }
          .symbol { color: #2c3e50; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="alert">
          <h2>🚨 Stock Price Alert</h2>
          <p>Hello <strong>${user.name}</strong>,</p>
          <p>Your stock alert for <span class="symbol">${stockSymbol}</span> has been triggered!</p>
          <p>The stock price <strong>${direction}</strong> your target price of <strong>$${targetPrice}</strong>.</p>
          <p class="price">Current Price: $${currentPrice}</p>
          <p>Timestamp: ${new Date().toLocaleString()}</p>
          <br>
          <p><em>This is an automated notification from your Stock Monitoring System.</em></p>
        </div>
      </body>
      </html>
    `;

    // If you have a direct send function without templates, you can use it here
    // For now, we'll use the template approach
    const templateVariables = {
      userName: user.name,
      stockSymbol,
      targetPrice: targetPrice.toString(),
      currentPrice: currentPrice.toString(),
      condition,
      direction,
      triggeredAt: new Date().toLocaleString(),
      message: `Your stock alert for ${stockSymbol} has been triggered!`,
      htmlContent
    };

    await sendMail(
      user.email,
      subject,
      'stock-alert.html',
      templateVariables
    );
  }

  /**
   * Monitor multiple stocks for alerts
   */
  static async monitorStocks(symbols: string[]): Promise<void> {
    console.log(`📊 Monitoring ${symbols.length} stocks for alerts...`);
    
    for (const symbol of symbols) {
      try {
        const response = await axios.get(
          `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=d4438cpr01qge0d09do0d4438cpr01qge0d09dog`
        );

        if (response.data && response.data.c) {
          const triggeredAlerts = await this.checkAlertsForStock(symbol, response.data.c);
          
          if (triggeredAlerts.length > 0) {
            console.log(`✅ Triggered ${triggeredAlerts.length} alerts for ${symbol}`);
          }
        }
      } catch (error) {
        console.error(`❌ Error monitoring ${symbol}:`, error);
      }
    }
  }

  /**
   * Get unique stock symbols from all active alerts
   */
  static async getMonitoredSymbols(): Promise<string[]> {
    const alerts = await Alert.find({ 
      isActive: true, 
      emailSent: false 
    }).distinct('stockSymbol');
    
    return alerts;
  }

  /**
   * Manual trigger for testing alerts
   */
  static async manuallyTriggerAlerts(symbol: string): Promise<any[]> {
    try {
      const response = await axios.get(
        `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=d4438cpr01qge0d09do0d4438cpr01qge0d09dog`
      );

      if (response.data && response.data.c) {
        return await this.checkAlertsForStock(symbol, response.data.c);
      }
      return [];
    } catch (error) {
      console.error(`Error manually triggering alerts for ${symbol}:`, error);
      return [];
    }
  }
}