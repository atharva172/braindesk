const mongoose = require('mongoose');
const notesModel = require('../models/notes.model');
const {createNoteSchema, getNoteByIdSchema, updateNoteSchema} = require('../validators/notes.validator');
const userModel = require('../models/user.model');
const aiService = require('../services/ai.service');

const createNote = async (req,res) =>{
    try{
      const validationResult = createNoteSchema.safeParse(req.body);
      if(!validationResult.success){
        const errorMessages = validationResult.error.issues.map(err => err.message);
        return res.status(400).json({message: 'Validation failed', errors: errorMessages});
      }
        
        const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
        if(!userId){
            return res.status(401).json({message: 'user not authenticated'})
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: 'invalid user id' });
        }

            const user = await userModel.findById(userId);
            if(!user){
                return res.status(401).json({message: 'user not found'})
            }

         const {title, content, isAIGenerated} = req.body;
        const newNote = new notesModel({
            userId,
            title,
            content,
            isAIGenerated: typeof isAIGenerated === 'boolean' ? isAIGenerated : false
        });
        await newNote.save();
        const resultNote = newNote.toObject();
        delete resultNote.__v;
        res.status(201).json(resultNote)
    }catch(err){
        console.error('Error occurred while creating note:', err);
        res.status(500).json({message: 'Internal server error'})  
    }
}

const createNoteWithAI = async (req,res) =>{
    try{
        const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
        if(!userId){
            return res.status(401).json({message: 'user not authenticated'})
        }
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: 'invalid user id' });
        }
        const user = await userModel.findById(userId);
        if(!user){
            return res.status(401).json({message: 'user not found'})
        }
        const {content} = req.body;
        if(!content){
            return res.status(400).json({message: 'content is required'})
        }
        
        const aiGeneratedContent = await aiService.generateNotes(content);
        const newNote = new notesModel({
            userId,
            title: 'AI Generated Note',
            content: content,
            aiResponse: aiGeneratedContent,
            isAIGenerated: true
        });
        await newNote.save();
        const resultNote = newNote.toObject();
        delete resultNote.__v;
        res.status(201).json(resultNote)
    }
    catch(err){
        console.error('Error occurred while creating AI generated note:', err);
        res.status(500).json({message: 'Internal server error'})  
    }
}

const getNotes = async (req,res) =>{
    try{
        const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
        if(!userId){
            return res.status(401).json({message: 'user not authenticated'})
        }
        const notes = await notesModel.find({ userId });
        res.status(200).json(notes);
    }catch(err){
        console.error('Error occurred while fetching notes:', err);
        res.status(500).json({message: 'Internal server error'});
    }
}

const getNoteById = async (req,res) =>{
    try{
        const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
        if(!userId){
            return res.status(401).json({message: 'user not authenticated'})
        }
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: 'invalid user id' });
        }
        const noteId = req.params.id;
        const validationResult = getNoteByIdSchema.safeParse({ id: noteId });
        if (!validationResult.success) {
            const errorMessages = validationResult.error.issues.map(err => err.message);
            return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
        }
        if (!mongoose.Types.ObjectId.isValid(noteId)) {
            return res.status(400).json({ message: 'invalid note id' });
        }
        const note = await notesModel.findOne({_id: noteId, userId});
        if(!note){
            return res.status(404).json({message: 'note not found'})
        }
        const resultNote = note.toObject();
        delete resultNote.__v;
        res.status(200).json(note);
    }catch(err){
        console.error('Error occurred while fetching note:', err);
        res.status(500).json({message: 'Internal server error'});
    }
}

const updateNote = async (req,res) =>{
      try{
        const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
        if(!userId){
            return res.status(401).json({message: 'user not authenticated'})
        }
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: 'invalid user id' });
        }
        const noteId = req.params.id;
        const validationResult = getNoteByIdSchema.safeParse({ id: noteId });
        if (!validationResult.success) {
            const errorMessages = validationResult.error.issues.map(err => err.message);
            return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
        }
        if (!mongoose.Types.ObjectId.isValid(noteId)) {
            return res.status(400).json({ message: 'invalid note id' });
        }
        const note = await notesModel.findOne({_id: noteId, userId});
        if(!note){
            return res.status(404).json({message: 'note not found'})
        }
        const updateValidationResult = updateNoteSchema.safeParse(req.body);
        if (!updateValidationResult.success) {
            const errorMessages = updateValidationResult.error.issues.map(err => err.message);
            return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
        }
        const {title, content, isAIGenerated} = req.body;
        if(title !== undefined) note.title = title;
        if(content !== undefined) note.content = content;
        if(isAIGenerated !== undefined) note.isAIGenerated = isAIGenerated;
        await note.save();
        const resultNote = note.toObject();
        delete resultNote.__v;
        res.status(200).json(resultNote);
    }catch(err){
        console.error('Error occurred while updating note:', err);
        res.status(500).json({message: 'Internal server error'});
      }
}

const deleteNote = async (req,res) =>{
        try{
            const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
            if(!userId){
                return res.status(401).json({message: 'user not authenticated'})
            }
            if (!mongoose.Types.ObjectId.isValid(userId)) {
                return res.status(400).json({ message: 'invalid user id' });
            }
            const noteId = req.params.id;
            const validationResult = getNoteByIdSchema.safeParse({ id: noteId });
            if (!validationResult.success) {
                const errorMessages = validationResult.error.issues.map(err => err.message);
                return res.status(400).json({ message: 'Validation failed', errors: errorMessages });
            }
            if (!mongoose.Types.ObjectId.isValid(noteId)) {
                return res.status(400).json({ message: 'invalid note id' });
            }
            const deletedNote = await notesModel.findOneAndDelete({_id: noteId, userId});
            if(!deletedNote){
                return res.status(404).json({message: 'note not found'})
            }

            // Remove internal fields before returning
            const result = deletedNote.toObject();
            if (result.__v !== undefined) delete result.__v;
            if (result.userId !== undefined) delete result.userId;

            res.status(200).json(result);
        }catch(err){
            console.error('Error occurred while deleting note:', err);
            res.status(500).json({message: 'Internal server error'});
        }
}

const searchNotes = async (req,res) =>{
    try{
        const userId = (req.user && req.user.userid) || req.headers['x-user-id']  ;
        if(!userId){
            return res.status(401).json({message: 'user not authenticated'})
        }
        const query = req.query.q;
        if(!query){
            return res.status(400).json({message: 'search query is required'})
        }
        const notes = await notesModel.find({
            userId,
            $or: [
                { title: { $regex: query, $options: 'i' } },
                { content: { $regex: query, $options: 'i' } }
            ]
        });
        res.status(200).json(notes);
    }catch(err){
        console.error('Error occurred while searching notes:', err);
        res.status(500).json({message: 'Internal server error'});
    }
}

module.exports = {
    createNote,
    getNotes,
    getNoteById,
    updateNote,
    deleteNote,
    searchNotes,
    createNoteWithAI
}

