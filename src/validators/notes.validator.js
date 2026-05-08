const {z} = require('zod');

const createNoteSchema = z.object({
    title: z.string().trim().min(1, {
        message: 'Title is required'
    }).max(100),
    content: z.string().trim().min(1, {
        message: 'Content is required'
    }).max(5000),
    isAIGenerated: z.boolean().optional()
});

const getNoteByIdSchema = z.object({
    id: z.string().trim().min(24, {
        message: 'Note ID is required'
    }).max(50),
});

const updateNoteSchema = z.object({
    title: z.string().trim().min(1, {
        message: 'Title is required'
    }).max(100).optional(),
    content: z.string().trim().min(1, {
        message: 'Content is required'
    }).max(5000).optional(),
    isAIGenerated: z.boolean().optional()
}).refine(
    (obj) => Object.values(obj).some(value => value !== undefined),
    {
        message: 'At least one field (title, content, or isAIGenerated) must be provided for update'
    }
);

module.exports = {
    createNoteSchema,
    getNoteByIdSchema,
    updateNoteSchema
}