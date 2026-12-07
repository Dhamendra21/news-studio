import { connectToDatabase } from "./src/config/database.js";
import { VideoStudioService } from "./src/modules/video-studio/video-studio.service.js";

await connectToDatabase();
console.log("Starting render for 6afa95ca0bfcee4dec037e8d...");

const job = await VideoStudioService.startRenderJob("6afa95ca0bfcee4dec037e8d", {
  resolution: "1080x1920",
}, "6afa95ca0bfcee4dec037e8e");

console.log("Render job dispatched with id:", job._id);

let done = false;
while (!done) {
  await new Promise((r) => setTimeout(r, 2000));
  const status = await VideoStudioService.getRenderJob(job._id);
  console.log(`[Job ${job._id}] Status: ${status.status}, Progress: ${status.progress}%`);
  if (status.status === "COMPLETED") {
    console.log("Render completed successfully! Output URL:", status.outputUrl);
    done = true;
  } else if (status.status === "FAILED") {
    console.error("Render failed:", status.errorMessage || status.error);
    done = true;
    process.exit(1);
  }
}
process.exit(0);

