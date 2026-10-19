import express from 'express'
import { getJobs, getJobById } from '../controllers/jobController.js'

const router = express.Router()

//Routes to get all jobs data
router.get('/', getJobs)

//Route to get a single job by ID
router.get('/:id', getJobById)

//Route to get a single job by ID


export default router