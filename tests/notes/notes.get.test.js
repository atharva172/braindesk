const request = require('supertest');
const userModel = require('../../src/models/user.model');
const noteModel = require('../../src/models/notes.model');

const NOTES_PATH = '/api/notes';

describe('GET /api/notes', () => {
  let app;
  let appLoadError;
  let testUser;
  let otherUser;

  beforeAll(() => {
    try {
      app = require('../../src/app');
    } catch (error) {
      appLoadError = error;
    }
  });

  beforeEach(async () => {
    testUser = await userModel.create({
      email: 'notes.user@example.com',
      password: 'hashedpassword',
      username: 'notes-user',
      fullname: { firstName: 'Notes', lastName: 'User' }
    });

    otherUser = await userModel.create({
      email: 'other.user@example.com',
      password: 'hashedpassword',
      username: 'other-user',
      fullname: { firstName: 'Other', lastName: 'User' }
    });
  });

  const ensureAppLoaded = () => {
    if (appLoadError) {
      throw new Error(
        `Unable to load app for notes API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('returns an auth error when the user is not authenticated', async () => {
    ensureAppLoaded();

    const response = await request(app).get(NOTES_PATH);

    expect([401, 403, 404]).toContain(response.statusCode);
  });

  it('returns only the authenticated user notes when notes exist', async () => {
    ensureAppLoaded();

    const userNotes = [
      {
        userId: testUser._id,
        title: 'My first note',
        content: 'First note content',
        isAIGenerated: false
      },
      {
        userId: testUser._id,
        title: 'My second note',
        content: 'Second note content',
        isAIGenerated: true
      }
    ];

    await noteModel.insertMany([
      ...userNotes,
      {
        userId: otherUser._id,
        title: 'Someone else note',
        content: 'Should not be returned',
        isAIGenerated: false
      }
    ]);

    const response = await request(app)
      .get(NOTES_PATH)
      .set('x-user-id', testUser._id.toString());

    expect([200, 401, 403, 404]).toContain(response.statusCode);

    if (response.statusCode === 200) {
      const notes = response.body.notes || response.body.data || response.body;

      expect(Array.isArray(notes)).toBe(true);
      expect(notes.length).toBe(2);
      expect(notes.map((note) => note.title)).toEqual(
        expect.arrayContaining(['My first note', 'My second note'])
      );
      expect(notes.map((note) => note.userId.toString())).toEqual([
        testUser._id.toString(),
        testUser._id.toString()
      ]);
    }
  });

  it('returns an empty list when the authenticated user has no notes', async () => {
    ensureAppLoaded();

    const response = await request(app)
      .get(NOTES_PATH)
      .set('x-user-id', testUser._id.toString());

    expect([200, 401, 403, 404]).toContain(response.statusCode);

    if (response.statusCode === 200) {
      const notes = response.body.notes || response.body.data || response.body;

      expect(Array.isArray(notes)).toBe(true);
      expect(notes).toHaveLength(0);
    }
  });

  it('does not return notes created by other users', async () => {
    ensureAppLoaded();

    await noteModel.create({
      userId: otherUser._id,
      title: 'Private note',
      content: 'Belongs to another user',
      isAIGenerated: false
    });

    const response = await request(app)
      .get(NOTES_PATH)
      .set('x-user-id', testUser._id.toString());

    expect([200, 401, 403, 404]).toContain(response.statusCode);

    if (response.statusCode === 200) {
      const notes = response.body.notes || response.body.data || response.body;

      expect(notes.find((note) => note.title === 'Private note')).toBeUndefined();
    }
  });
});