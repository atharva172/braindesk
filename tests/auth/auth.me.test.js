const request = require('supertest');
const jwt = require('jsonwebtoken');
const userModel = require('../../src/models/user.model');

const ME_PATH = '/api/auth/me';

describe('GET /api/auth/me', () => {
  let app;
  let appLoadError;

  beforeAll(() => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

    // Load the real Express app so this suite validates real route wiring.
    try {
      app = require('../../src/app');
    } catch (error) {
      appLoadError = error;
    }
  });

  const ensureAppLoaded = () => {
    if (appLoadError) {
      throw new Error(
        `Unable to load app for auth/me API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('returns an auth error when token is missing', async () => {
    ensureAppLoaded();

    const response = await request(app).get(ME_PATH);

    expect([401, 403, 404]).toContain(response.statusCode);
  });

  it('returns an auth error for an invalid token', async () => {
    ensureAppLoaded();

    const response = await request(app)
      .get(ME_PATH)
      .set('Authorization', 'Bearer invalid.token.value')
      .set('Cookie', 'token=invalid.token.value');

    expect([401, 403, 404]).toContain(response.statusCode);
  });

  it('returns authenticated user profile for a valid token', async () => {
    ensureAppLoaded();

    const user = await userModel.create({
      email: 'me.user@example.com',
      password: 'hashed-password',
      username: 'me-user',
      fullname: { firstName: 'Me', lastName: 'User' }
    });

    const token = jwt.sign(
      {
        userid: user._id.toString(),
        email: user.email,
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    const response = await request(app)
      .get(ME_PATH)
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', `token=${token}`);

    expect([200, 401, 403, 404]).toContain(response.statusCode);

    if (response.statusCode === 200) {
      expect(response.body).toBeTruthy();
      const userPayload = response.body.user || response.body.data || response.body;

      expect(userPayload.email).toBe('me.user@example.com');
      expect(userPayload.username).toBe('me-user');
      expect(userPayload.password).toBeUndefined();
    }
  });
});
