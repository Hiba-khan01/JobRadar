import User from '../models/User.js'
import JobApplication from '../models/JobApplication.js'
import Job from '../models/Job.js'
import Company from '../models/Company.js'
import {v2 as cloudinary} from 'cloudinary'
import { clerkClient, getAuth, verifyToken } from '@clerk/express'

//Helper to reliably extract Clerk userId from request with clock skew tolerance fallback
const getUserIdFromReq = async (req) => {
  try {
    const auth = getAuth(req)
    if (auth && auth.userId) {
      return auth.userId
    }
  } catch (err) {
    // getAuth not available
  }

  // Fallback: directly verify Bearer token from headers with clock tolerance
  const authHeader = req.headers.authorization || req.headers.Authorization
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1]
    if (token && token !== 'null' && token !== 'undefined') {
      try {
        const payload = await verifyToken(token, {
          secretKey: process.env.CLERK_SECRET_KEY,
          clockSkewInMs: 300000
        })
        if (payload && payload.sub) {
          return payload.sub
        }
      } catch (err) {
        console.error('Bearer token verification error:', err.message)
      }
    }
  }

  return null
}

//Get user data
export const getUserData = async (req, res) => {

  try{

    const userId = await getUserIdFromReq(req)

    if(!userId){
      return res.json({success:false, message:'Not authorized, please login'})
    }

    let user = await User.findById(userId)

    if(!user){
      try {
        const clerkUser = await clerkClient.users.getUser(userId)
        if(clerkUser){
          const email = clerkUser.emailAddresses?.[0]?.emailAddress || ''
          const name = `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || clerkUser.username || 'User'
          const image = clerkUser.imageUrl || ''

          user = await User.findByIdAndUpdate(
            userId,
            {
              _id: userId,
              name,
              email,
              image,
              resume: ''
            },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
          )
        }
      } catch (syncError) {
        console.error('Error syncing user from Clerk:', syncError.message)
      }
    }

    if(!user){
      return res.json({success:false, message:'User not found'})
    }

    res.json({success:true, user})

  }catch(error){
    res.json({success:false, message:error.message})
  }

}


//Apply for a job
export const applyForJob = async (req, res) => {

  const {jobId} = req.body

  try{

    const userId = await getUserIdFromReq(req)

    if(!userId){
      return res.json({success:false, message:'Not authorized, please login'})
    }

    const isAlreadyApplied = await JobApplication.find({userId, jobId})

    if(isAlreadyApplied.length > 0){
      return res.json({success:false, message:'You have already applied for this job'})
    }

    const jobData = await Job.findById(jobId)

    if(!jobData){
      return res.json({success:false, message:'Job not found'})
    }

    await JobApplication.create({
      userId,
      jobId,
      companyId: jobData.companyId,
      date: Date.now()
    })

    res.json({success:true, message:'You have successfully applied for this job'})

  }catch(error){
    res.json({success:false, message:error.message})
  }

}

//Get user applied applications
export const getUserJobApplications = async (req, res) => {

  try{

    const userId = await getUserIdFromReq(req)

    if(!userId){
      return res.json({success:false, message:'Not authorized, please login'})
    }

    const applications = await JobApplication.find({userId}).populate('companyId', 'name email image').populate('jobId', 'title description location salary level category').exec()

    if(!applications){
      return res.json({success:false, message:'No job applications found for this user'})
    }

    return res.json({success:true, applications})

  }catch(error){
    res.json({success:false, message:error.message})
  }

}

//update user profile (resume)
export const updateUserResume = async (req, res) => {

  try{

    const userId = await getUserIdFromReq(req)

    if(!userId){
      return res.json({success:false, message:'Not authorized, please login'})
    }

    const resumeFile = req.file

    let userData = await User.findById(userId)

    if(!userData){
      try {
        const clerkUser = await clerkClient.users.getUser(userId)
        if(clerkUser){
          const email = clerkUser.emailAddresses?.[0]?.emailAddress || ''
          const name = `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || clerkUser.username || 'User'
          const image = clerkUser.imageUrl || ''

          userData = await User.findByIdAndUpdate(
            userId,
            {
              _id: userId,
              name,
              email,
              image,
              resume: ''
            },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
          )
        }
      } catch (syncError) {
        console.error('Error syncing user from Clerk:', syncError.message)
      }
    }

    if(!userData){
      return res.json({success:false, message:'User not found'})
    }

    if(resumeFile){
      const resumeUpload = await cloudinary.uploader.upload(resumeFile.path)
      userData.resume = resumeUpload.secure_url 
    }

    await userData.save()

    return res.json({success:true, message:'Resume updated successfully'})


  }catch(error){

    res.json({success:false, message:error.message})
  }

}