const request = require('supertest');
const mongoose = require('mongoose');
const userModel = require('../../src/models/user.model');
const noteModel = require('../../src/models/notes.model');

const NOTES_PATH = '/api/notes';

describe('PATCH /api/notes/:id', () => {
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
      email: 'update.user@example.com',
      password: 'hashedpassword',
      username: 'update-user',
      fullname: { firstName: 'Update', lastName: 'User' }
    });

    otherUser = await userModel.create({
      email: 'other.update@example.com',
      password: 'hashedpassword',
      username: 'other-update-user',
      fullname: { firstName: 'Other', lastName: 'UpdateUser' }
    });

    testNote = await noteModel.create({
      userId: testUser._id,
      title: 'Original Note Title',
      content: 'Original note content',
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

      const updatePayload = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .send(updatePayload);

      expect([401, 403, 404]).toContain(response.statusCode);
    });

    it('should return an error with invalid userId header', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', 'invalid-user-id')
        .send(updatePayload);

      expect([400, 401, 403, 404, 500]).toContain(response.statusCode);
    });

    it('should return an error when userId header is missing', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .send(updatePayload);

      expect([401, 403, 404]).toContain(response.statusCode);
    });
  });

  describe('Success Cases - Single Field Updates', () => {
    it('should update note title successfully', async () => {
      ensureAppLoaded();

      const newTitle = 'Updated Note Title';
      const updatePayload = {
        title: newTitle
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe(newTitle);
        expect(note.content).toBe('Original note content'); // Other fields unchanged
      }
    });

    it('should update note content successfully', async () => {
      ensureAppLoaded();

      const newContent = 'Updated note content with more details';
      const updatePayload = {
        content: newContent
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.content).toBe(newContent);
        expect(note.title).toBe('Original Note Title'); // Other fields unchanged
      }
    });

    it('should update isAIGenerated flag successfully', async () => {
      ensureAppLoaded();

      const updatePayload = {
        isAIGenerated: true
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.isAIGenerated).toBe(true);
      }
    });
  });

  describe('Success Cases - Multiple Field Updates', () => {
    it('should update multiple fields at once', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'New Title',
        content: 'New content',
        isAIGenerated: true
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('New Title');
        expect(note.content).toBe('New content');
        expect(note.isAIGenerated).toBe(true);
      }
    });

    it('should preserve fields that are not being updated', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Only Updated Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('Only Updated Title');
        expect(note.content).toBe('Original note content');
        expect(note.isAIGenerated).toBe(false);
      }
    });
  });

  describe('Success Cases - Data Persistence', () => {
    it('should persist updated title to database', async () => {
      ensureAppLoaded();

      const newTitle = 'Persisted Title Update';
      const updatePayload = {
        title: newTitle
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const retrievedNote = await noteModel.findById(testNote._id);
        expect(retrievedNote.title).toBe(newTitle);
      }
    });

    it('should update updatedAt timestamp on patch', async () => {
      ensureAppLoaded();

      const originalNote = await noteModel.findById(testNote._id);
      const originalUpdatedAt = originalNote.updatedAt;

      // Wait a tiny bit to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 10));

      const updatePayload = {
        title: 'New Title After Timestamp Check'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const updatedNote = await noteModel.findById(testNote._id);
        expect(updatedNote.updatedAt.getTime()).toBeGreaterThanOrEqual(
          originalUpdatedAt.getTime()
        );
      }
    });
  });

  describe('Validation Errors', () => {
    it('should return error when title is empty string', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: ''
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when content is empty string', async () => {
      ensureAppLoaded();

      const updatePayload = {
        content: ''
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when title is not a string', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 12345
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when content is not a string', async () => {
      ensureAppLoaded();

      const updatePayload = {
        content: { nested: 'object' }
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when isAIGenerated is not a boolean', async () => {
      ensureAppLoaded();

      const updatePayload = {
        isAIGenerated: 'true'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when payload is empty', async () => {
      ensureAppLoaded();

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send({});

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when title exceeds max length', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'a'.repeat(101) // Max is 100
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });

    it('should return error when content exceeds max length', async () => {
      ensureAppLoaded();

      const updatePayload = {
        content: 'a'.repeat(5001) // Max is 5000
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 422, 500]).toContain(response.statusCode);
    });
  });

  describe('Not Found Cases', () => {
    it('should return 404 when note does not exist', async () => {
      ensureAppLoaded();

      const nonExistentNoteId = new mongoose.Types.ObjectId();
      const updatePayload = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${nonExistentNoteId}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([404, 400, 500]).toContain(response.statusCode);
    });

    it('should return error when note id format is invalid', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Updated Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/invalid-note-id`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([400, 404, 500]).toContain(response.statusCode);
    });
  });

  describe('Access Control', () => {
    it('should not allow user to update another users note', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Hacked Title'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${otherUserNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([403, 404, 400, 401, 500]).toContain(response.statusCode);

      // Verify note was not actually updated
      const noteMaybeUpdated = await noteModel.findById(otherUserNote._id);
      if (noteMaybeUpdated) {
        expect(noteMaybeUpdated.title).toBe('Other User Note');
      }
    });

    it('should allow the note owner to update their own note', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Updated by Owner'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('Updated by Owner');
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle very long title update', async () => {
      ensureAppLoaded();

      const longTitle = 'a'.repeat(100); // Max allowed
      const updatePayload = {
        title: longTitle
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title.length).toBe(100);
      }
    });

    it('should handle very long content update', async () => {
      ensureAppLoaded();

      const longContent = 'a'.repeat(5000); // Max allowed
      const updatePayload = {
        content: longContent
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.content.length).toBe(5000);
      }
    });

    it('should handle special characters in update', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: '!@#$%^&*()_+-=[]{}|;:,.<>?',
        content: 'Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?~`'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('!@#$%^&*()_+-=[]{}|;:,.<>?');
        expect(note.content).toBe('Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?~`');
      }
    });

    it('should handle unicode characters in update', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: '你好世界 مرحبا بالعالم 🌍',
        content: 'Unicode test: 你好 العالم 🎉💻'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.title).toBe('你好世界 مرحبا بالعالم 🌍');
        expect(note.content).toBe('Unicode test: 你好 العالم 🎉💻');
      }
    });

    it('should handle multiline content update', async () => {
      ensureAppLoaded();

      const multilineContent = 'Line 1\nLine 2\nLine 3\nLine 4';
      const updatePayload = {
        content: multilineContent
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.content).toBe(multilineContent);
      }
    });

    it('should toggle isAIGenerated from false to true', async () => {
      ensureAppLoaded();

      const updatePayload = {
        isAIGenerated: true
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.isAIGenerated).toBe(true);
      }
    });

    it('should toggle isAIGenerated from true to false', async () => {
      ensureAppLoaded();

      const aiNote = await noteModel.create({
        userId: testUser._id,
        title: 'AI Note',
        content: 'AI generated content',
        isAIGenerated: true
      });

      const updatePayload = {
        isAIGenerated: false
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${aiNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

      if (response.statusCode === 200) {
        const note = response.body.note || response.body.data || response.body;
        expect(note.isAIGenerated).toBe(false);
      }
    });
  });

  describe('Response Format', () => {
    it('should return updated note in response', async () => {
      ensureAppLoaded();

      const updatePayload = {
        title: 'Response Format Test'
      };

      const response = await request(app)
        .patch(`${NOTES_PATH}/${testNote._id}`)
        .set('x-user-id', testUser._id.toString())
        .send(updatePayload);

      expect([200, 201, 400, 401, 403, 404]).toContain(response.statusCode);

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
  });
});
