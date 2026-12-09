import corn from "node-cron"
import { env } from "../../config/env.js";
import { collectAllActiveSources } from '../collector/collector.service.js'
import { cleanupOldArticles } from "../articles/article.service.js";
import {
    cleanupExpiredMemories,
} from "../memory/article-memory.service.js";


let schedularTask = null
let isCollectionRunning = false

let memoryCleanupTask = null;
let isMemoryCleanupRunning = false;

let articleCleanupTask = null;
let isArticleCleanupRunning = false;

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

    articleCleanupTask = corn.schedule(
        "*/30 * * * *",
        async () => {
            if (isArticleCleanupRunning) {
                console.log("Old article cleanup already running. Skipping.");
                return;
            }

            isArticleCleanupRunning = true;

            try {
                const result = await cleanupOldArticles();
                if (result.deletedCount > 0) {
                    console.log("Old article cleanup completed:", result);
                }
            } catch (error) {
                console.error(
                    "Old article cleanup failed:",
                    error.message
                );
            } finally {
                isArticleCleanupRunning = false;
            }
        },
        {
            timezone: "Asia/Kolkata",
        }
    );

    console.log(
        `Old article cleanup scheduler started (retention: ${env.ARTICLE_RETENTION_HOURS}h, interval: every 30 minutes).`
    );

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
    if (articleCleanupTask) {
        articleCleanupTask.stop();
        articleCleanupTask = null;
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
    articleCleanupRunning: isArticleCleanupRunning,
    articleCleanupScheduled: Boolean(articleCleanupTask),
    articleCleanupInterval: "Every 30 minutes",
    articleRetentionHours: env.ARTICLE_RETENTION_HOURS,

});