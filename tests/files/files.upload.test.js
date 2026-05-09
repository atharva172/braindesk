const request = require('supertest');
const userModel = require('../../src/models/user.model');
const fileModel = require('../../src/models/files.model');

jest.mock('../../src/services/imagkit.service', () => ({
  uploadFileToImageKit: jest.fn(async (file) => ({
    fileId: `mock-${file.originalname}`,
    filePath: `/mock/${file.originalname}`,
    url: `https://ik.example.com/${file.originalname}`,
    thumbnailUrl: `https://ik.example.com/thumb/${file.originalname}`,
    name: file.originalname,
    resourceType: 'file'
  }))
}));

const UPLOAD_PATH = '/api/files/upload';

describe('POST /api/files/upload', () => {
  let app;
  let appLoadError;
  let testUser;

  beforeAll(() => {
    try {
      app = require('../../src/app');
    } catch (error) {
      appLoadError = error;
    }
  });

  beforeEach(async () => {
    testUser = await userModel.create({
      email: 'files.user@example.com',
      password: 'hashedpassword',
      username: 'files-user',
      fullname: { firstName: 'Files', lastName: 'User' }
    });
  });

  const ensureAppLoaded = () => {
    if (appLoadError) {
      throw new Error(
        `Unable to load app for files API tests. Complete route/controller wiring first. Original error: ${appLoadError.message}`
      );
    }
  };

  it('uploads pdf, image, text, and docx files through ImageKit and stores metadata', async () => {
    ensureAppLoaded();

    const response = await request(app)
      .post(UPLOAD_PATH)
      .set('x-user-id', testUser._id.toString())
      .attach('files', Buffer.from('%PDF-1.4 fake pdf'), {
        filename: 'contract.pdf',
        contentType: 'application/pdf'
      })
      .attach('files', Buffer.from('fake image bytes'), {
        filename: 'cover.png',
        contentType: 'image/png'
      })
      .attach('files', Buffer.from('plain text file content'), {
        filename: 'notes.txt',
        contentType: 'text/plain'
      })
      .attach('files', Buffer.from('fake docx bytes'), {
        filename: 'report.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      });

    expect([200, 201]).toContain(response.statusCode);
    expect(response.body.message).toBe('Files uploaded successfully');
    expect(Array.isArray(response.body.files)).toBe(true);
    expect(response.body.files).toHaveLength(4);

    const storedFiles = await fileModel.find({ userId: testUser._id });
    expect(storedFiles).toHaveLength(4);
    expect(storedFiles.map((file) => file.originalName)).toEqual(
      expect.arrayContaining(['contract.pdf', 'cover.png', 'notes.txt', 'report.docx'])
    );
  });

  it('rejects unsupported file types', async () => {
    ensureAppLoaded();

    const response = await request(app)
      .post(UPLOAD_PATH)
      .set('x-user-id', testUser._id.toString())
      .attach('files', Buffer.from('fake executable bytes'), {
        filename: 'app.exe',
        contentType: 'application/octet-stream'
      });

    expect([400, 500]).toContain(response.statusCode);
  });
});