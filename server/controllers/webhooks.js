import { Webhook } from "svix";
import User from "../models/User.js";

// Manage Clerk users in MongoDB
export const clerkWebhooks = async (req, res) => {
  try {
    // Create Svix instance using Clerk webhook secret
    const whook = new Webhook(process.env.CLERK_WEBHOOK_SECRET);

    // Verify webhook signature using the original raw request body
    const evt = whook.verify(req.body, {
      "svix-id": req.headers["svix-id"],
      "svix-timestamp": req.headers["svix-timestamp"],
      "svix-signature": req.headers["svix-signature"],
    });

    // Parse verified event data
    const { data, type } = evt;

    switch (type) {
      // Create or update user in MongoDB
      case "user.created":
      case "user.updated": {
        const userData = {
          _id: data.id,
          email: data.email_addresses?.[0]?.email_address,
          name: `${data.first_name || ""} ${data.last_name || ""}`.trim(),
          image: data.image_url,
          resume: "",
        };

        await User.findByIdAndUpdate(
          data.id,
          userData,
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          }
        );

        break;
      }

      // Delete user from MongoDB
      case "user.deleted": {
        await User.findByIdAndDelete(data.id);
        break;
      }

      default:
        return res.status(200).json({
          success: true,
          message: "Event received but not processed",
        });
    }

    return res.status(200).json({
      success: true,
      message: "Webhook processed successfully",
    });

  } catch (error) {
    console.error("Clerk webhook error:", error.message);

    return res.status(400).json({
      success: false,
      message: "Webhook verification or processing failed",
    });
  }
};

