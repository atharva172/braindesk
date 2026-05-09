const path = require('path');
const { ImageKit, toFile } = require('@imagekit/nodejs');

const acceptedMimeTypes = new Set([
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

const acceptedExtensions = new Set([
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

let imageKitClient;

function getEnvValue(...keys) {
	for (const key of keys) {
		const value = process.env[key];
		if (value && value.trim()) {
			return value.trim();
		}
	}

	return undefined;
}

function getImageKitClient() {
	if (imageKitClient) {
		return imageKitClient;
	}

	const privateKey = getEnvValue('ImageKit_PrivateKey', 'IMAGEKIT_PRIVATE_KEY');

	if (!privateKey) {
		throw new Error('ImageKit private key is missing');
	}

	imageKitClient = new ImageKit({
		privateKey
	});

	return imageKitClient;
}

function isSupportedUpload(file) {
	if (!file || !file.originalname) {
		return false;
	}

	const extension = path.extname(file.originalname).toLowerCase();
	return acceptedMimeTypes.has(file.mimetype) || acceptedExtensions.has(extension);
}

async function uploadFileToImageKit(file, folder = 'braindesk/uploads') {
	if (!isSupportedUpload(file)) {
		throw new Error('Unsupported file type');
	}

	const client = getImageKitClient();
	const uploadableFile = await toFile(file.buffer, file.originalname, {
		type: file.mimetype
	});

	return client.files.upload({
		file: uploadableFile,
		fileName: file.originalname,
		folder,
		useUniqueFileName: true
	});
}

module.exports = {
	uploadFileToImageKit,
	isSupportedUpload
};
