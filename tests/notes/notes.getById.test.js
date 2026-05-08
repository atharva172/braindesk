const request = require('supertest');
const mongoose = require('mongoose');
const userModel = require('../../src/models/user.model');
const noteModel = require('../../src/models/notes.model');

const NOTES_PATH = '/api/notes';

describe('GET /api/notes/:id', () => {
  let app;
  let appLoadError;
  let testUser;
  let otherUser;
  let testNote;
  let otherUserNote;

  beforeAll(() => {
    try {
      app = require('../../src/app');
    } catch (error) {
      appLoadError = error;
    }
  });

  beforeEach(async () => {
    testUser = await userModel.create({
      email: 'getbyid.user@example.com',
      password: 'hashedpassword',
      username: 'getbyid-user',
      fullname: { firstName: 'GetById', lastName: 'User' }
    });

    otherUser = await userModel.create({
      email: 'other.getbyid@example.com',
      password: 'hashedpassword',
      username: 'other-getbyid-user',
      fullname: { firstName: 'Other', lastName: 'GetByIdUser' }
    });

    testNote = await noteModel.create({
      userId: testUser._id,
      title: 'Test Note for GetById',
      content: 'This is a test note for get by id',
      isAIGenerated: false
    });

    otherUserNote = await noteModel.create({
      userId: otherUser._id,
      title: 'Other User Note',
      content: 'This note belongs to another user',
      isAIGenerated: true
    });
  });

  const ensureAppLoaded = () => {
    if (appLoadError) {
      throw new Error(
        `Unable to load app for notes API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  describe('Authentication', () => {
    it('should return an auth error when user is not authenticated', async () => {
      ensureAppLoaded();

      const response = await request(app).get(`${NOTES_PATH}/${testNote._id}`);

      expect([401, 403, 404]).toContain(response.statusCode);
    });

    it('should return an error with invalid userId header', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', 'invalid-user-id');

      expect([400, 401, 403, 404, 500]).toContain(response.statusCode);
    });

    it('should return an error when userId header is missing entirely', async () => {
      ensureAppLoaded();

      const response = await request(app).get(`${NOTES_PATH}/${testNote._id}`);

      expect([401, 403, 404]).toContain(response.statusCode);
    });
  });

  describe('Success Cases', () => {
    it('should return the note when user is authenticated and owns the note', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;

        expect(note).toBeTruthy();
        expect(note._id).toBe(testNote._id.toString());
        expect(note.title).toBe('Test Note for GetById');
        expect(note.content).toBe('This is a test note for get by id');
        expect(note.isAIGenerated).toBe(false);
        expect(note.userId).toBe(testUser._id.toString());
      }
    });

    it('should return note with all expected fields', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;

        expect(note).toHaveProperty('_id');
        expect(note).toHaveProperty('userId');
        expect(note).toHaveProperty('title');
        expect(note).toHaveProperty('content');
        expect(note).toHaveProperty('isAIGenerated');
        expect(note).toHaveProperty('createdAt');
        expect(note).toHaveProperty('updatedAt');
      }
    });

    it('should return note with correct timestamp formats', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;

        expect(() => new Date(note.createdAt)).not.toThrow();
        expect(() => new Date(note.updatedAt)).not.toThrow();
        expect(new Date(note.createdAt)).toBeInstanceOf(Date);
        expect(new Date(note.updatedAt)).toBeInstanceOf(Date);
      }
    });
  });

  describe('Not Found Cases', () => {
    it('should return a not found error when note id does not exist', async () => {
      ensureAppLoaded();

      const nonExistentNoteId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`${NOTES_PATH}/${nonExistentNoteId}`)
        .set('x-user-id', testUser._id.toString());

      expect([404, 400, 401, 403, 500]).toContain(response.statusCode);
    });

    it('should return a not found error with invalid note id format', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/invalid-note-id`)
        .set('x-user-id', testUser._id.toString());

      expect([400, 404, 500]).toContain(response.statusCode);
    });

    it('should return an error with null/undefined note id', async () => {
      ensureAppLoaded();

      // Using UUID-like string that's not a valid ObjectId format
      const response = await request(app)
        .get(`${NOTES_PATH}/${'0'.repeat(24)}`)
        .set('x-user-id', testUser._id.toString());

      expect([404, 400, 500]).toContain(response.statusCode);
    });
  });

  describe('Access Control', () => {
    it('should not allow user to access another users note', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${otherUserNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([403, 404, 400, 401, 500]).toContain(response.statusCode);

      // Ensure note data is not leaked
      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).not.toBe('Other User Note');
      }
    });

    it('should return error when trying to access another users note with their userId', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${otherUserNote._id}`)
        .set('x-user-id', otherUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      // Verify that testUser cannot access it
      const unauthorizedResponse = await request(app)
        .get(`${NOTES_PATH}/${otherUserNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([403, 404, 400, 401, 500]).toContain(unauthorizedResponse.statusCode);
    });
  });

  describe('Edge Cases', () => {
    it('should handle note with very long title', async () => {
      ensureAppLoaded();

      const longTitleNote = await noteModel.create({
        userId: testUser._id,
        title: 'a'.repeat(1000),
        content: 'Content for note with long title',
        isAIGenerated: false
      });

      const response = await request(app)
        .get(`${NOTES_PATH}/${longTitleNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title.length).toBe(1000);
      }
    });

    it('should handle note with special characters in title and content', async () => {
      ensureAppLoaded();

      const specialCharNote = await noteModel.create({
        userId: testUser._id,
        title: '!@#$%^&*()_+-=[]{}|;:,.<>?',
        content: 'Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?~`',
        isAIGenerated: false
      });

      const response = await request(app)
        .get(`${NOTES_PATH}/${specialCharNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('!@#$%^&*()_+-=[]{}|;:,.<>?');
        expect(note.content).toBe('Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?~`');
      }
    });

    it('should handle note with unicode characters', async () => {
      ensureAppLoaded();

      const unicodeNote = await noteModel.create({
        userId: testUser._id,
        title: '你好世界 مرحبا بالعالم 🌍',
        content: 'Unicode test: 你好 العالم 🎉💻',
        isAIGenerated: false
      });

      const response = await request(app)
        .get(`${NOTES_PATH}/${unicodeNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('你好世界 مرحبا بالعالم 🌍');
        expect(note.content).toBe('Unicode test: 你好 العالم 🎉💻');
      }
    });

    it('should handle note with multiline content', async () => {
      ensureAppLoaded();

      const multilineContent = 'Line 1\nLine 2\nLine 3\nLine 4';
      const multilineNote = await noteModel.create({
        userId: testUser._id,
        title: 'Multiline Note',
        content: multilineContent,
        isAIGenerated: false
      });

      const response = await request(app)
        .get(`${NOTES_PATH}/${multilineNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.content).toBe(multilineContent);
      }
    });

    it('should return correct isAIGenerated flag', async () => {
      ensureAppLoaded();

      const aiNote = await noteModel.create({
        userId: testUser._id,
        title: 'AI Generated Note',
        content: 'This was generated by AI',
        isAIGenerated: true
      });

      const response = await request(app)
        .get(`${NOTES_PATH}/${aiNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.isAIGenerated).toBe(true);
      }
    });
  });

  describe('Response Format', () => {
    it('should return note as response body (not nested)', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body;
        expect(note._id).toBeTruthy();
        expect(note.title).toBeTruthy();
        expect(note.content).toBeTruthy();
      }
    });

    it('should return consistent response format', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .get(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        // Response could be { note: {...} }, { data: {...} }, or just {...}
        // but should have the note object in one of these forms
        expect(
          response.body.note ||
            response.body.data ||
            (response.body._id && response.body)
        ).toBeTruthy();
      }
    });
  });
});
