const mongoose = require('mongoose');
const fileModel = require('../models/files.model');
const userModel = require('../models/user.model');
const { uploadFileToImageKit } = require('../services/imagkit.service');
const { uploadFilesSchema } = require('../validators/files.validator');

async function uploadFiles(req, res) {
	try {
		const userId = (req.user && req.user.userid) || req.headers['x-user-id'];

		if (!userId) {
			return res.status(401).json({ message: 'user not authenticated' });
		}

		if (!mongoose.Types.ObjectId.isValid(userId)) {
			return res.status(400).json({ message: 'invalid user id' });
		}

		const user = await userModel.findById(userId);
		if (!user) {
			return res.status(401).json({ message: 'user not found' });
		}
		const files = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];

		const validationResult = uploadFilesSchema.safeParse({ files });
		if (!validationResult.success) {
			const errorMessages = validationResult.error.issues.map(err => err.message);
			return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
		}

		if (!files.length) {
			return res.status(400).json({ message: 'at least one file is required' });
		}

		const uploadedFiles = [];

		for (const file of files) {
			const uploadedFile = await uploadFileToImageKit(file);

			const savedFile = await fileModel.create({
				userId,
				originalName: file.originalname,
				fileName: uploadedFile.name || file.originalname,
				mimeType: file.mimetype,
				size: file.size,
				imageKitFileId: uploadedFile.fileId,
				filePath: uploadedFile.filePath,
				url: uploadedFile.url,
				thumbnailUrl: uploadedFile.thumbnailUrl || null,
				resourceType: uploadedFile.resourceType || null
			});

			uploadedFiles.push(savedFile.toObject());
		}

		res.status(201).json({
			message: 'Files uploaded successfully',
			files: uploadedFiles
		});
	} catch (error) {
		console.error('Error occurred while uploading files:', error);

		if (error.message === 'Unsupported file type') {
			return res.status(400).json({ message: error.message });
		}

		res.status(500).json({ message: 'Internal server error' });
	}
}

module.exports = {
	uploadFiles
};
