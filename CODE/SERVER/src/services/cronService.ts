import cron from 'node-cron';
import { AlertService } from './alertService';

export class CronService {
  static startAlertMonitoring() {
    // Run every 5 minutes during market hours (9 AM to 4 PM, Monday to Friday)
    cron.schedule('*/5 9-16 * * 1-5', async () => {
      try {
        console.log('🕒 Checking stock alerts...');
        const symbols = await AlertService.getMonitoredSymbols();
        
        if (symbols.length > 0) {
          console.log(`📈 Monitoring ${symbols.length} symbols:`, symbols);
          await AlertService.monitorStocks(symbols);
          console.log(`✅ Completed alert check for ${symbols.length} symbols`);
        } else {
          console.log('ℹ️ No active alerts to monitor');
        }
      } catch (error) {
        console.error('❌ Error in alert monitoring:', error);
      }
    });

    // Additional cron for after-hours check (once per hour)
    cron.schedule('0 17-23,0-8 * * *', async () => {
      try {
        const symbols = await AlertService.getMonitoredSymbols();
        if (symbols.length > 0) {
          console.log('🌙 After-hours alert check...');
          await AlertService.monitorStocks(symbols);
        }
      } catch (error) {
        console.error('Error in after-hours alert monitoring:', error);
      }
    });

    console.log('✅ Alert monitoring cron jobs started');
  }
}