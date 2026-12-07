import corn from "node-cron"
import { collectAllActiveSources } from '../collector/collector.service.js'
import {
    cleanupExpiredMemories,
} from "../memory/article-memory.service.js";


let schedularTask = null
let isCollectionRunning = false

let memoryCleanupTask = null;
let isMemoryCleanupRunning = false;

export const startSchedular = () => {
    if (schedularTask) {
        console.log("scheular task already running");
        return
    }
    schedularTask = corn.schedule(
        "*/15 * * * *",
        async () => {
            if (isCollectionRunning) {
                console.log("previsous rss collection is still running. skipping");
                return ;
            }

            isCollectionRunning = true;
            console.log("scheduled rss collection started ", new Date().toISOString());

            try {
                const result = await collectAllActiveSources()
                console.log("scheduled rss collection completed:", result);

            } catch (error) {
                console.log("scheduled rss collection failed :", error.message);

            } finally {
                isCollectionRunning = false
            }
        },
        {
            timezone: "Asia/Kolkata"
        }
    )
    console.log("rss schedular started : interval every 15 minutes");

    memoryCleanupTask = corn.schedule(
        "*/15 * * * *",
        async () => {
            if (isMemoryCleanupRunning) {
                console.log("Memory cleanup already running. Skipping.");
                return;
            }

            isMemoryCleanupRunning = true;

            try {
                const result = await cleanupExpiredMemories();

                console.log(
                    "Article memory cleanup completed:",
                    result
                );
            } catch (error) {
                console.error(
                    "Article memory cleanup failed:",
                    error.message
                );
            } finally {
                isMemoryCleanupRunning = false;
            }
        },
        {
            timezone: "Asia/Kolkata",
        }
    );

    console.log("Article memory cleanup scheduler started.");

}

export const stopSchedular = () => {
    if (schedularTask) {
        schedularTask.stop(),
            schedularTask = null
        console.log("rss schedular stopped");
    }
    if (memoryCleanupTask) {
        memoryCleanupTask.stop();
        memoryCleanupTask = null;
    }
}

export const getSchedulerStatus = () => ({
    running: Boolean(schedularTask),
    collectionInProgress: isCollectionRunning,
    interval: "Every 15 minutes",
    timezone: "Asia/Kolkata",
    memoryCleanupRunning: isMemoryCleanupRunning,
    memoryCleanupScheduled: Boolean(memoryCleanupTask),
    memoryCleanupInterval: "Every 15 minutes",

});