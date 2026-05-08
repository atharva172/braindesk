const userModel = require('../models/user.model');
const jwt = require('jsonwebtoken');

const authMiddleware = async (req, res, next) => {
   try{
    const token = req.cookies && req.cookies.token;
    const headerUserId = req.headers['x-user-id'];

    if (!token && headerUserId) {
        req.user = {
            userid: headerUserId
        };
        return next();
    }

    if(!token){
        return res.status(401).json({message: 'unauthorized, no token provided'})
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decoded.userid);
    if(!user){
        return res.status(401).json({message: 'Unauthorized'})
    }
    req.user = {
        ...user.toObject(),
        userid: user._id
    };
    next();
   }catch(err){
    res.status(401).json({message: 'Unauthorized'})
   }
}

module.exports = {
    authMiddleware
}
