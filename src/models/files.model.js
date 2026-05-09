const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
	userId: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true
	},
	originalName: {
		type: String,
		required: true
	},
	fileName: {
		type: String,
		required: true
	},
	mimeType: {
		type: String,
		required: true
	},
	size: {
		type: Number,
		required: true
	},
	imageKitFileId: {
		type: String,
		required: true,
		index: true
	},
	filePath: {
		type: String,
		required: true
	},
	url: {
		type: String,
		required: true
	},
	thumbnailUrl: {
		type: String,
		default: null
	},
	resourceType: {
		type: String,
		default: null
	}
}, {
	timestamps: true
});

const fileModel = mongoose.model('file', fileSchema);

module.exports = fileModel;
