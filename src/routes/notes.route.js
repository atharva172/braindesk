const express = require('express');
const noteController = require('../controllers/notes.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const router = express.Router();

router.post('/', authMiddleware, noteController.createNote);
router.post('/ai', authMiddleware, noteController.createNoteWithAI);
router.get('/', authMiddleware, noteController.getNotes);
router.get('/:id', authMiddleware, noteController.getNoteById);
router.patch('/:id', authMiddleware, noteController.updateNote);
router.get('/search', authMiddleware, noteController.searchNotes);  
router.delete('/:id', authMiddleware, noteController.deleteNote);

module.exports = router;