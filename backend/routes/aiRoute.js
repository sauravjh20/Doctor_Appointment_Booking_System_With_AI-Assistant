import express from 'express'
//import { triage, chat, triageConfig } from '../controllers/aiController.js'
import { triage, chat, triageConfig, triageGpt } from '../controllers/aiController.js';
const router = express.Router()

router.get('/triage/config', triageConfig)
router.post('/triage', triage)
router.post('/chat', chat)
router.post('/triage/gpt', triageGpt);

export default router
