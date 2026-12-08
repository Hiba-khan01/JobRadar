import { Webhook } from "svix";

import User from "../models/User.js";

//API Controller Function to Manage Clerk User with database

export const clerkWebhooks = async (req, res) => {

  try {

    //Create a Svix instance with clerk webhook secret.

    const whook = new Webhook (process.env.CLERK_WEBHOOK_SECRET)

    //Verifying Headers using raw body

    const evt = whook.verify(req.body, {

      "svix-id": req.headers["svix-id"],

      "svix-timestamp": req.headers["svix-timestamp"],

      "svix-signature": req.headers["svix-signature"]

    })

    //Getting data from verified event

    const { data, type } = evt

    //Switch cases for different events

    switch (type) {

      case 'user.created':
      case 'user.updated':{

        const email = data.email_addresses?.[0]?.email_address || ''
        const name = `${data.first_name || ''} ${data.last_name || ''}`.trim() || data.username || 'User'
        const image = data.image_url || ''

        const userData = {

          _id: data.id,

          email,

          name,

          image,

          resume: ''

        }

        await User.findByIdAndUpdate(
          data.id,
          userData,
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
          }
        )

        return res.json({ success: true })

      }

      case 'user.deleted':{

        await User.findByIdAndDelete(data.id)

        return res.json({ success: true })

      }

      default:

        return res.json({ success: true, message: 'Unhandled event' })

    }

  } catch (error) {

    console.error('Clerk webhook error:', error.message);

    return res.status(400).json({ success: false, message: error.message })

  }

}