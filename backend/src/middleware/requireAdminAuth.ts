import { verifyBearerAdminToken, type AdminUser } from '../services/authService';

export async function authenticateAdminRequest(
  headers: Record<string, string | undefined>
): Promise<AdminUser | null> {
  const authHeader = headers['authorization'] || headers['Authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return null;
  }

  return await verifyBearerAdminToken(token);
}

export async function requireAdminBeforeHandle({
  headers,
  set,
}: {
  headers: Record<string, string | undefined>;
  set: any;
}) {
  const user = await authenticateAdminRequest(headers);
  if (!user) {
    set.status = 401;
    return {
      success: false,
      error: 'Authentication required',
    };
  }
  if (user.role !== 'admin') {
    set.status = 403;
    return {
      success: false,
      error: 'Administrator role required',
    };
  }
}
