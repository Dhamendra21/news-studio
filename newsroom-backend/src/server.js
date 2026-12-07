import app from './app.js'
import { env } from './config/env.js'
import { connectToDatabase } from './config/database.js'
import { startSchedular } from './modules/scheduler/schedular.service.js';
import {
  startGrowthReportScheduler,
} from "./modules/youtube/youtube-growth-report.scheduler.js";
import {
  startYouTubeDataSyncScheduler,
} from "./modules/youtube/youtube-data-sync.scheduler.js";

let server;

const startServer = async () => {
    try {
        await connectToDatabase()

        server = app.listen(env.PORT, () => {
            console.log("--------------------------------");
            console.log("Newsroom Backend Started");
            console.log(`Environment: ${env.NODE_ENV}`);
            console.log(`Port: ${env.PORT}`);
            console.log(`URL: http://localhost:${env.PORT}`);
            console.log("--------------------------------");

            startSchedular()
            startGrowthReportScheduler();
            startYouTubeDataSyncScheduler();
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down...`);

  if (!server) {
    process.exit(0);
  }

  server.close(async () => {
    const mongoose = await import("mongoose");

    await mongoose.default.disconnect();

    console.log("Server and database disconnected.");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();