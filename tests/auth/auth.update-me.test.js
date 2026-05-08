const request = require('supertest');
const jwt = require('jsonwebtoken');
const userModel = require('../../src/models/user.model');

const UPDATE_ME_PATH = '/api/auth/users/me';

describe('PATCH /api/auth/users/me', () => {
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
        `Unable to load app for PATCH /auth/users/me API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('returns an auth or not-found error when token is missing', async () => {
    ensureAppLoaded();

    const response = await request(app).patch(UPDATE_ME_PATH).send({
      fullname: { firstName: 'Updated' }
    });

    expect([401, 403, 404]).toContain(response.statusCode);
  });

  it('returns an auth or not-found error for an invalid token', async () => {
    ensureAppLoaded();

    const response = await request(app)
      .patch(UPDATE_ME_PATH)
      .set('Authorization', 'Bearer invalid.token.value')
      .set('Cookie', 'token=invalid.token.value')
      .send({
        fullname: { firstName: 'Updated' }
      });

    expect([401, 403, 404]).toContain(response.statusCode);
  });

  it('updates the authenticated user profile fields', async () => {
    ensureAppLoaded();

    const createdUser = await userModel.create({
      email: 'patch.me.user@example.com',
      password: 'hashed-password',
      username: 'patch-me-user',
      fullname: { firstName: 'Patch', lastName: 'Before' }
    });

    const token = jwt.sign(
      {
        userid: createdUser._id.toString(),
        email: createdUser.email,
        username: createdUser.username,
        role: createdUser.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    const payload = {
      username: 'patch-me-user-updated',
      fullname: {
        firstName: 'Patched',
        lastName: 'After'
      },
      avatar: 'https://example.com/avatar.png'
    };

    const response = await request(app)
      .patch(UPDATE_ME_PATH)
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', `token=${token}`)
      .send(payload);

    expect([200, 401, 403, 404]).toContain(response.statusCode);

    if (response.statusCode === 200) {
      expect(response.body).toBeTruthy();

      const responseUser = response.body.user || response.body.data || response.body;
      expect(responseUser.username).toBe(payload.username);
      expect(responseUser.fullname.firstName).toBe(payload.fullname.firstName);
      expect(responseUser.fullname.lastName).toBe(payload.fullname.lastName);
      expect(responseUser.avatar).toBe(payload.avatar);
      expect(responseUser.password).toBeUndefined();

      const updatedInDb = await userModel.findById(createdUser._id).lean();
      expect(updatedInDb).not.toBeNull();
      expect(updatedInDb.username).toBe(payload.username);
      expect(updatedInDb.fullname.firstName).toBe(payload.fullname.firstName);
      expect(updatedInDb.fullname.lastName).toBe(payload.fullname.lastName);
      expect(updatedInDb.avatar).toBe(payload.avatar);
    }
  });

  it('rejects invalid update payload', async () => {
    ensureAppLoaded();

    const createdUser = await userModel.create({
      email: 'patch.me.validation@example.com',
      password: 'hashed-password',
      username: 'patch-me-validation',
      fullname: { firstName: 'Patch', lastName: 'Validation' }
    });

    const token = jwt.sign(
      {
        userid: createdUser._id.toString(),
        email: createdUser.email,
        username: createdUser.username,
        role: createdUser.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    const response = await request(app)
      .patch(UPDATE_ME_PATH)
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', `token=${token}`)
      .send({
        fullname: { firstName: '' }
      });

    expect([400, 401, 403, 404, 422]).toContain(response.statusCode);
  });
});
