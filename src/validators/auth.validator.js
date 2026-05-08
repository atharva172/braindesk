const {z} = require('zod');

const registerSchema = z.object({
    username: z.string().trim().min(3, {
        message: 'Username must be at least 3 characters long'
    }).max(50),
    email: z.string().trim().email().min(10, {
        message: 'Email must be at least 10 characters long'
    }).max(50),
    password: z.string().trim().min(6, {
        message: 'Password must be at least 6 characters long'
    }).max(100)
});

const loginSchema = z.object({
    email: z.string().trim().email().min(10, {
        message: 'Email must be at least 10 characters long'
    }).max(50),
    password: z.string().trim().min(6, {
        message: 'Password must be at least 6 characters long'
    }).max(100)
});

const updateProfileSchema = z.object({
    username: z.string().trim().min(3, {
        message: 'Username must be at least 3 characters long'
    }).max(50).optional(),
    fullname: z.object({
        firstName: z.string().min(1, {
            message: 'First name is required'
        }).max(50).optional(),
        lastName: z.string().min(1, {
            message: 'Last name is required'
        }).max(50).optional()
    }).optional(),
    avatar: z.string().trim().min(1, {
        message: 'Avatar must not be empty'
    }).max(500).optional()
});

module.exports = {
    registerSchema,
    loginSchema,
    updateProfileSchema
}