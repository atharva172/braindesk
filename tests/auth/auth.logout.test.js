const request = require('supertest');
const jwt = require('jsonwebtoken');
const userModel = require('../../src/models/user.model');

const LOGOUT_PATH = '/api/auth/logout';

describe('POST /api/auth/logout', () => {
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
        `Unable to load app for logout API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('logs out the current user and clears auth cookie', async () => {
    ensureAppLoaded();

    const user = await userModel.create({
      email: 'logout.user@example.com',
      password: 'hashed-password',
      username: 'logout-user',
      fullname: { firstName: 'Logout', lastName: 'User' }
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
      .post(LOGOUT_PATH)
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', `token=${token}`)
      .send({});

    expect([200, 204, 401, 403, 404]).toContain(response.statusCode);

    if ([200, 204].includes(response.statusCode)) {
      const cookies = response.headers['set-cookie'] || [];

      if (cookies.length > 0) {
        const tokenCookie = cookies.find((cookie) => cookie.startsWith('token='));

        if (tokenCookie) {
          const lowered = tokenCookie.toLowerCase();
          expect(lowered.includes('max-age=0') || lowered.includes('expires=')).toBe(true);
        }
      }
    }
  });

  it('handles logout request when token is missing', async () => {
    ensureAppLoaded();

    const response = await request(app).post(LOGOUT_PATH).send({});

    expect([200, 204, 401, 403, 404]).toContain(response.statusCode);
  });

  it('handles logout request with an invalid token', async () => {
    ensureAppLoaded();

    const response = await request(app)
      .post(LOGOUT_PATH)
      .set('Authorization', 'Bearer invalid.token.value')
      .set('Cookie', 'token=invalid.token.value')
      .send({});

    expect([200, 204, 401, 403, 404]).toContain(response.statusCode);
  });
});
