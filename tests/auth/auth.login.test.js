const request = require('supertest');
const bcrypt = require('bcrypt');
const userModel = require('../../src/models/user.model');

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(() => 'mocked-login-token')
}));

const LOGIN_PATH = '/api/auth/login';

describe('POST /api/auth/login', () => {
  let app;
  let appLoadError;

  beforeAll(() => {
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
        `Unable to load app for login API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('logs in an existing user with valid credentials', async () => {
    ensureAppLoaded();

    const rawPassword = 'StrongPass123!';
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    await userModel.create({
      email: 'login.user@example.com',
      password: hashedPassword,
      username: 'login-user',
      fullname: { firstName: 'Login', lastName: 'User' }
    });

    const response = await request(app).post(LOGIN_PATH).send({
      email: 'login.user@example.com',
      password: rawPassword
    });

    expect([200, 201]).toContain(response.statusCode);

    const hasTokenInBody = Boolean(response.body && response.body.token);
    const cookies = response.headers['set-cookie'] || [];
    const hasTokenCookie = cookies.some((cookie) => cookie.startsWith('token='));
    expect(hasTokenInBody || hasTokenCookie).toBe(true);

    if (response.body && response.body.user) {
      expect(response.body.user.email).toBe('login.user@example.com');
      expect(response.body.user.password).toBeUndefined();
    }
  });

  it('returns an error when email or password is missing', async () => {
    ensureAppLoaded();

    const response = await request(app).post(LOGIN_PATH).send({
      email: 'missing.password@example.com'
    });

    expect([400, 422]).toContain(response.statusCode);
  });

  it('rejects login for a non-existent user', async () => {
    ensureAppLoaded();

    const response = await request(app).post(LOGIN_PATH).send({
      email: 'does.not.exist@example.com',
      password: 'StrongPass123!'
    });

    expect([400, 401, 404]).toContain(response.statusCode);
  });

  it('rejects login with an incorrect password', async () => {
    ensureAppLoaded();

    const hashedPassword = await bcrypt.hash('CorrectPassword123!', 10);

    await userModel.create({
      email: 'wrong.password@example.com',
      password: hashedPassword,
      username: 'wrong-password-user',
      fullname: { firstName: 'Wrong', lastName: 'Password' }
    });

    const response = await request(app).post(LOGIN_PATH).send({
      email: 'wrong.password@example.com',
      password: 'IncorrectPassword123!'
    });

    expect([400, 401]).toContain(response.statusCode);
  });
});