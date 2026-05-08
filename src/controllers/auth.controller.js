const userModel = require('../models/user.model');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { registerSchema, loginSchema, updateProfileSchema } = require('../validators/auth.validator');


async function register(req, res) {
    try {
        const validationResult = registerSchema.safeParse(req.body);
        if (!validationResult.success) {
            const errorMessages = validationResult.error.issues.map(err => err.message);
            return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
        }
        const { email, password, username, fullname = {}, role } = req.body || {};
        const { firstName, lastName } = fullname;

        if (!email || !password || !username || !firstName) {
            return res.status(400).json({
                message: 'email, password, username and fullname.firstName are required'
            });
        }
     
    const existingUser = await userModel.findOne({
        $or: [{ email }, { username }]
    });
    if (existingUser) {
        return res.status(409).json({ message: 'Email or username already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new userModel({
        email,
        password: hashedPassword,
        username,
        fullname: { firstName, lastName },
        role
    });
    
    const token = jwt.sign({
         userid: newUser._id,
         username: newUser.username,
         email: newUser.email,
         role: newUser.role }, process.env.JWT_SECRET, { expiresIn: '1d' });
    
    res.cookie('token', token, { httpOnly: true, secure: false, maxAge: 24 * 60 * 60 * 1000 });
    await newUser.save();
    res.status(201).json({ message: 'User registered successfully', 
    user: {
        id: newUser._id,
        email: newUser.email,
        username: newUser.username,
        fullname: newUser.fullname,
        role: newUser.role
    } });
} catch (error) {
    console.error('Error occurred while registering user:', error);
    res.status(500).json({ message: 'Internal server error' });
}  

}

async function login(req, res) {
    try {
        const validationResult = loginSchema.safeParse(req.body);
        if (!validationResult.success) {
            const errorMessages = validationResult.error.issues.map(err => err.message);
            return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
        }
        const { email, password } = req.body || {};
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }
        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid password' });
        }
        const token = jwt.sign({
            userid: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.cookie('token', token, { httpOnly: true, secure: false, maxAge: 24 * 60 * 60 * 1000 });
        res.status(200).json({ message: 'Login successful', 
        user: {
            id: user._id,
            email: user.email,
            username: user.username,
            fullname: user.fullname,
            role: user.role
        } });
    } catch (error) {
        console.error('Error occurred while logging in user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}

async function getProfile(req, res) {
    try {
        const userId = req.user && req.user.userid;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const user = await userModel.findById(userId).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({ 
            user: {
                id: user._id,
                email: user.email,
                username: user.username,
                fullname: user.fullname,
                role: user.role
            } 
        });
    }
    catch (error) {
        console.error('Error occurred while fetching user profile:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}

async function updateProfile(req, res) {
    try{
        const userId = req.user && req.user.userid;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const validationResult = updateProfileSchema.safeParse(req.body);
        if (!validationResult.success) {
            const errorMessages = validationResult.error.issues.map(err => err.message);
            return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
        }

        const existingUser = await userModel.findOne({
            $or: [
                { email: req.body.email },
                { username: req.body.username }
            ],
            _id: { $ne: userId }
        });
        if (existingUser) {
            return res.status(400).json({ message: 'Email or username already exists' });
        }
        const updateData = {};
        const { username, fullname, avatar } = req.body || {};
        if (username) updateData.username = username;
        if (fullname) {
            updateData.fullname = {};
            if (fullname.firstName) updateData.fullname.firstName = fullname.firstName;
            if (fullname.lastName) updateData.fullname.lastName = fullname.lastName;
        }
        if (avatar) updateData.avatar = avatar;

        const updatedUser = await userModel.findOneAndUpdate({ _id: userId }, updateData, { new: true });
        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        // Remove password before sending response
        const userResponse = updatedUser.toObject();
        delete userResponse.password;
        
        res.status(200).json({ message: 'Profile updated successfully', user: userResponse });

    }catch (error) {
        console.error('Error occurred while updating user profile:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
}

async function logout(req, res) {
    try{
        const userId = req.user && req.user.userid;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        res.clearCookie('token', { httpOnly: true, secure: false });
        res.status(200).json({ message: 'Logout successful' });
    }catch (error) {
        console.error('Error occurred while logging out user:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = {
    register,
    login,
    getProfile,
    updateProfile,
    logout
}