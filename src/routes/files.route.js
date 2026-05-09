const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authMiddleware } = require('../middleware/auth.middleware');
const filesController = require('../controllers/files.controller');

const allowedMimeTypes = new Set([
	'image/jpeg',
	'image/png',
	'image/gif',
	'image/webp',
	'image/bmp',
	'image/svg+xml',
	'application/pdf',
	'text/plain',
	'text/csv',
	'application/msword',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const allowedExtensions = new Set([
	'.jpg',
	'.jpeg',
	'.png',
	'.gif',
	'.webp',
	'.bmp',
	'.svg',
	'.pdf',
	'.txt',
	'.csv',
	'.doc',
	'.docx'
]);

const upload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 25 * 1024 * 1024,
		files: 10
	},
	fileFilter: (req, file, cb) => {
		const extension = path.extname(file.originalname || '').toLowerCase();

		if (allowedMimeTypes.has(file.mimetype) || allowedExtensions.has(extension)) {
			return cb(null, true);
		}

		return cb(new Error('Unsupported file type'));
	}
});

router.post('/upload', authMiddleware, (req, res, next) => {
	upload.array('files', 10)(req, res, (error) => {
		if (error) {
			return res.status(400).json({ message: error.message });
		}

		return filesController.uploadFiles(req, res, next);
	});
});



module.exports = router;