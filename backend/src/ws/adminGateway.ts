import { notificationService } from '../services/notificationService';
import { verifyBearerAdminToken } from '../services/authService';

export const adminWebSocketHandler = {
  async open(ws: any) {
    const rawQuery = ws?.data?.query;
    const token = typeof rawQuery?.token === 'string' ? rawQuery.token : '';
    const adminUser = token ? await verifyBearerAdminToken(token) : null;
    if (!adminUser) {
      ws.close(1008, 'Authentication required');
      return;
    }
    notificationService.subscribe(ws);
    ws.send(
      JSON.stringify({
        event: 'CONNECTED',
        message: 'Connected to admin real-time stream',
        timestamp: new Date().toISOString(),
      })
    );
  },
  message(ws: any, message: any) {
    if (message === 'ping') {
      ws.send('pong');
    }
  },
  close(ws: any) {
    notificationService.unsubscribe(ws);
  },
};
