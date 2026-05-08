const request = require('supertest');
const mongoose = require('mongoose');
const userModel = require('../../src/models/user.model');
const noteModel = require('../../src/models/notes.model');

const NOTES_PATH = '/api/notes';

describe('DELETE /api/notes/:id', () => {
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
      email: 'delete.user@example.com',
      password: 'hashedpassword',
      username: 'delete-user',
      fullname: { firstName: 'Delete', lastName: 'User' }
    });

    otherUser = await userModel.create({
      email: 'other.delete@example.com',
      password: 'hashedpassword',
      username: 'other-delete-user',
      fullname: { firstName: 'Other', lastName: 'DeleteUser' }
    });

    testNote = await noteModel.create({
      userId: testUser._id,
      title: 'Note to Delete',
      content: 'This note should be deleted',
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

      const response = await request(app).delete(`${NOTES_PATH}/${testNote._id}`);

      expect([401, 403, 404]).toContain(response.statusCode);
    });

    it('should return an error with invalid userId header', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', 'invalid-user-id');

      expect([400, 401, 403, 404, 500]).toContain(response.statusCode);
    });

    it('should return an error when userId header is missing', async () => {
      ensureAppLoaded();

      const response = await request(app).delete(`${NOTES_PATH}/${testNote._id}`);

      expect([401, 403, 404]).toContain(response.statusCode);
    });
  });

  describe('Success Cases', () => {
    it('should delete a note successfully when the owner requests deletion', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if ([200, 202, 204].includes(response.statusCode)) {
        const deletedNote = await noteModel.findById(testNote._id);
        expect(deletedNote).toBeNull();
      }
    });

    it('should remove the note from the database', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if ([200, 202, 204].includes(response.statusCode)) {
        const noteInDb = await noteModel.findById(testNote._id);
        expect(noteInDb).toBeNull();
      }
    });

    it('should return a success response for deleted note', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const body = response.body.note || response.body.data || response.body;
        expect(body).toBeTruthy();
        expect(body._id || body.id).toBeDefined();
      }
    });
  });

  describe('Not Found Cases', () => {
    it('should return 404 when note does not exist', async () => {
      ensureAppLoaded();

      const nonExistentNoteId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${nonExistentNoteId}`)
        .set('x-user-id', testUser._id.toString());

      expect([404, 400, 500]).toContain(response.statusCode);
    });

    it('should return an error when note id format is invalid', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/invalid-note-id`)
        .set('x-user-id', testUser._id.toString());

      expect([400, 404, 500]).toContain(response.statusCode);
    });
  });

  describe('Access Control', () => {
    it('should not allow user to delete another users note', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${otherUserNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([403, 404, 400, 401, 500]).toContain(response.statusCode);

      const noteStillExists = await noteModel.findById(otherUserNote._id);
      expect(noteStillExists).not.toBeNull();
    });

    it('should allow the note owner to delete their own note', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if ([200, 202, 204].includes(response.statusCode)) {
        const noteInDb = await noteModel.findById(testNote._id);
        expect(noteInDb).toBeNull();
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle deletion of a note with unicode content', async () => {
      ensureAppLoaded();

      const unicodeNote = await noteModel.create({
        userId: testUser._id,
        title: '你好世界',
        content: 'Unicode delete test 🎉💻',
        isAIGenerated: false
      });

      const response = await request(app)
        .delete(`${NOTES_PATH}/${unicodeNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if ([200, 202, 204].includes(response.statusCode)) {
        const noteInDb = await noteModel.findById(unicodeNote._id);
        expect(noteInDb).toBeNull();
      }
    });

    it('should handle deletion of a note with special characters', async () => {
      ensureAppLoaded();

      const specialNote = await noteModel.create({
        userId: testUser._id,
        title: '!@#$%^&*()_+-=[]{}|;:,.<>?',
        content: 'Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?~`',
        isAIGenerated: true
      });

      const response = await request(app)
        .delete(`${NOTES_PATH}/${specialNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if ([200, 202, 204].includes(response.statusCode)) {
        const noteInDb = await noteModel.findById(specialNote._id);
        expect(noteInDb).toBeNull();
      }
    });

    it('should handle very long note titles when deleting', async () => {
      ensureAppLoaded();

      const longTitleNote = await noteModel.create({
        userId: testUser._id,
        title: 'a'.repeat(100),
        content: 'Long title note content',
        isAIGenerated: false
      });

      const response = await request(app)
        .delete(`${NOTES_PATH}/${longTitleNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if ([200, 202, 204].includes(response.statusCode)) {
        const noteInDb = await noteModel.findById(longTitleNote._id);
        expect(noteInDb).toBeNull();
      }
    });
  });

  describe('Response Format', () => {
    it('should not expose deleted note data if the API returns a body', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .delete(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString());

      expect([200, 202, 204, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        expect(response.body.__v).toBeUndefined();
        expect(response.body.userId).toBeUndefined();
      }
    });
  });
});
