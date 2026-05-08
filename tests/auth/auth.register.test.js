const request = require('supertest');
const userModel = require('../../src/models/user.model');

jest.mock('jsonwebtoken', () => ({
  sign: jest.fn(() => 'mocked-test-token')
}));

const REGISTER_PATH = '/api/auth/register';

describe('POST /api/auth/register', () => {
  let app;
  let appLoadError;

  beforeAll(() => {
    // Load the real Express app so this suite tests the real route wiring.
    try {
      app = require('../../src/app');
    } catch (error) {
      appLoadError = error;
    }
  });

  const ensureAppLoaded = () => {
    if (appLoadError) {
      throw new Error(
        `Unable to load app for register API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('registers a new user and persists it in the test database', async () => {
    ensureAppLoaded();

    const payload = {
      email: 'new.user@example.com',
      password: 'StrongPass123!',
      username: 'newuser',
      fullname: {
        firstName: 'New',
        lastName: 'User'
      }
    };

    const response = await request(app).post(REGISTER_PATH).send(payload);

    expect([200, 201]).toContain(response.statusCode);

    const createdUser = await userModel.findOne({ email: payload.email, username: payload.username }).lean();
    expect(createdUser).not.toBeNull();
    expect(createdUser.username).toBe(payload.username);
    expect(createdUser.password).not.toBe(payload.password);
  });

  it('returns an error when required fields are missing', async () => {
    ensureAppLoaded();

    const response = await request(app).post(REGISTER_PATH).send({
      email: 'missing.fields@example.com'
    });

    expect([400, 422, 500]).toContain(response.statusCode);
  });

  it('rejects duplicate email registration', async () => {
    ensureAppLoaded();

    await userModel.create({
      email: 'duplicate.email@example.com',
      password: 'hashed-password',
      username: 'first-user',
      fullname: { firstName: 'First' }
    });

    const response = await request(app).post(REGISTER_PATH).send({
      email: 'duplicate.email@example.com',
      password: 'StrongPass123!',
      username: 'second-user',
      fullname: { firstName: 'Second' }
    });

    expect([400, 409]).toContain(response.statusCode);
  });

  it('rejects duplicate username registration', async () => {
    ensureAppLoaded();

    await userModel.create({
      email: 'unique.email@example.com',
      password: 'hashed-password',
      username: 'duplicate-username',
      fullname: { firstName: 'First' }
    });

    const response = await request(app).post(REGISTER_PATH).send({
      email: 'another.unique@example.com',
      password: 'StrongPass123!',
      username: 'duplicate-username',
      fullname: { firstName: 'Second' }
    });

    expect([400, 409]).toContain(response.statusCode);
  });
});
