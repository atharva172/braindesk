const {z} = require('zod');

const uploadFilesSchema = z.object({
    files: z.array(z.object({
        originalname: z.string().trim().min(1, {
            message: 'File name is required'
        }),
        mimetype: z.string().trim().min(1, {
            message: 'MIME type is required'
        }),
        size: z.number().int().nonnegative(),
        buffer: z.any()
    })).min(1, {
        message: 'At least one file is required'
    }).max(10, {
        message: 'You can upload at most 10 files'
    })
});

module.exports = {
    uploadFilesSchema
}