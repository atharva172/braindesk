const mongoose = require('mongoose');


const userSchema = new mongoose.Schema({
    email:{
        type:String,
        required:true,
        unique:true
    },
    password:{
        type:String,
        required:true
    },
    username:{
        type:String,
        required:true,
        unique:true
    },
    fullname:{
      firstName:{
        type:String,
        required:true
    },
      lastName:{
        type:String
    }
    },
      role:{
        type:String,
        enum:['user','admin'],
        default:'user'
      },
      isVerified:{
        type:Boolean,
        default:false
        },
     avatar:{
        type:String
     },
    },{
    timestamps:true
    })

const userModel = mongoose.model('User',userSchema)

module.exports = userModel

