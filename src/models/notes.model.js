const mongoose = require('mongoose');
const noteSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    content: {
        type: Object,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    isAIGenerated: {
        type: Boolean,
        default: false
    },
    aiResponse: {
        type: String,
        default: null
    },
},{
    timestamps: true
});

   const noteModel = mongoose.model('note', noteSchema);

    module.exports = noteModel;


