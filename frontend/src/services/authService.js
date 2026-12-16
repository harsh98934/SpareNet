import apiClient, {
  USE_MOCK,
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from './apiClient';
import { getDb, updateDb } from '../mocks/mockDb';
import { USER_ROLES, VERIFICATION_STATUS } from '../constants/roles';

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * POST /api/auth/login
 * Request: { email, password, rememberMe }
 * Response: { token, user }
 */
export async function login({ email, password, rememberMe = true }) {
  if (USE_MOCK) {
    await delay();
    const db = getDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (password !== 'Demo@123' && password.length < 6) {
      throw new Error('Invalid email or password.');
    }

    let user = null;
    if (normalizedEmail === db.adminUser.email.toLowerCase()) {
      if (password !== 'Demo@123') throw new Error('Invalid email or password.');
      user = db.adminUser;
    } else {
      const org = db.organizations.find((o) => o.email.toLowerCase() === normalizedEmail);
      if (!org) throw new Error('No account found with this email.');
      if (!org.isActive) throw new Error('This organization account has been deactivated.');
      const expectedPassword = org.password || 'Demo@123';
      if (password !== expectedPassword) throw new Error('Invalid email or password.');
      user = org;
    }

    const session = { token: `mock-jwt-${user.id}-${Date.now()}`, user };
    saveStoredSession(session, rememberMe);
    return session;
  }

  const { data } = await apiClient.post('/auth/login', { email, password });
  saveStoredSession(data, rememberMe);
  return data;
}

/**
 * POST /api/auth/register
 * Request: { name, contactPerson, email, phone, password, type, address, city, industrialArea, lat, lng }
 * Response: { token, user }
 */
export async function register(payload) {
  if (USE_MOCK) {
    await delay(300);
    const db = getDb();
    const exists = db.organizations.some(
      (o) => o.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      throw new Error('An organization with this email already exists.');
    }

    const newOrg = {
      id: `org-${Date.now()}`,
      name: payload.name.trim(),
      type: payload.type,
      contactPerson: payload.contactPerson.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      password: payload.password,
      address: payload.address.trim(),
      city: payload.city.trim(),
      industrialArea: payload.industrialArea.trim(),
      lat: Number(payload.lat),
      lng: Number(payload.lng),
      verificationStatus: VERIFICATION_STATUS.PENDING,
      isActive: true,
      role: USER_ROLES.ORGANIZATION,
      defaultVisibility: 'PUBLIC',
      createdAt: new Date().toISOString(),
    };

    updateDb((draft) => {
      draft.organizations.push(newOrg);
      draft.notifications.unshift({
        id: `notif-${Date.now()}`,
        organizationId: newOrg.id,
        type: 'VERIFICATION_UPDATE',
        title: 'Registration Submitted — Pending Verification',
        description:
          'Your organization profile is under review by SpareLink Admin. You can set up your inventory in the meantime.',
        relatedId: null,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    });

    const { password: _pw, ...safeUser } = newOrg;
    const session = { token: `mock-jwt-${newOrg.id}-${Date.now()}`, user: safeUser };
    saveStoredSession(session, true);
    return session;
  }

  const { data } = await apiClient.post('/auth/register', payload);
  saveStoredSession(data, true);
  return data;
}

/**
 * POST /api/auth/forgot-password
 * Request: { email }
 * Response: { message }
 */
export async function forgotPassword(email) {
  if (USE_MOCK) {
    await delay(250);
    return {
      message: `If an account exists for ${email}, password reset instructions have been sent.`,
    };
  }
  const { data } = await apiClient.post('/auth/forgot-password', { email });
  return data;
}

/**
 * GET /api/auth/me
 * Request: Bearer token
 * Response: { user }
 */
export async function getCurrentUser() {
  const session = getStoredSession();
  if (!session?.token) return null;

  if (USE_MOCK) {
    const db = getDb();
    if (session.user?.role === USER_ROLES.ADMIN) {
      return db.adminUser;
    }
    const freshOrg = db.organizations.find((o) => o.id === session.user?.id);
    return freshOrg || session.user;
  }

  const { data } = await apiClient.get('/auth/me');
  return data;
}

export function logout() {
  clearStoredSession();
}
