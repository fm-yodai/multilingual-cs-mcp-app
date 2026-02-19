import { Vonage } from "@vonage/server-sdk";
import { Auth } from "@vonage/auth";
import dotenv from "dotenv";

dotenv.config();

const auth = new Auth({
  apiKey: process.env.VONAGE_API_KEY!,
  apiSecret: process.env.VONAGE_API_SECRET!,
  applicationId: process.env.VONAGE_APPLICATION_ID!,
  privateKey: process.env.VONAGE_PRIVATE_KEY_PATH!,
});

export const vonage = new Vonage(auth);
