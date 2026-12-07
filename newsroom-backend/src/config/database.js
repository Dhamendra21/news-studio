import mongoose from "mongoose"
import { env } from "./env.js"
// import dns from "dns"

// dns.setServers(["8.8.8.8", '8.8.4.4'])

export const connectToDatabase = async()=>{
    try {
        const connection = await mongoose.connect(env.MONGODB_URI)

        console.log("mdb connected successfully");     

        return connection
    } catch (err) {
        console.error("mongoDB connection failed",err)
        throw err
    }
}

export const getDatabaseStatus = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting"
  };

  return {
    status:
      states[mongoose.connection.readyState] || "unknown",
    connected: mongoose.connection.readyState === 1
  };
};