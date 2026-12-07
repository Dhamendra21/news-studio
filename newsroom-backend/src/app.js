import express from "express"
import cors from "cors"
import helmet from "helmet"
import cookieParser from "cookie-parser"
import pinoHttp from "pino-http"
import rateLimit from "express-rate-limit"
import { env } from "./config/env.js"
import healthRoutes from "./routes/health.routes.js"
import { notFoundMiddleware } from "./middleware/not-found.middleware.js"
import { errorMiddleware } from "./middleware/error.middleware.js"
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import auditRoutes from "./modules/audit/audit.routes.js";
import sourceRoutes  from "./modules/sources/source.route.js"
import articleRoutes from "./modules/articles/article.route.js"
import collectorRoutes from "./modules/collector/collector.routes.js"
import schedulerRoutes from "./modules/scheduler/scedular.routes.js"
import aiRoutes from "./modules/ai/ai.routes.js"
import youtubeRoutes from "./modules/youtube/youtube.routes.js"
import researchRoutes from "./modules/research/research.routes.js"
import contentBriefRoutes from "./modules/content-briefs/content-brief.routes.js"
import contentPackageRoutes from "./modules/content-packages/content-package.routes.js"
import editorialApprovalRoutes from "./modules/editorial-approvals/editorial-approval.routes.js"
import contentExportRoutes from "./modules/content-export/content-export.routes.js"
import voiceRoutes from "./modules/voice/voice.routes.js"
import videoStudioRoutes from "./modules/video-studio/video-studio.routes.js"
import newspaperRoutes from "./modules/newspaper/newspaper.routes.js"
import path from "node:path"

const app = express()

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(pinoHttp())

app.use(
    cors({
        origin: env.CLIENT_URL,
        credentials: true
    })
)

app.use(express.json({
    limit: '1mb'
},
))

app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.use(cookieParser())

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
})



app.use("/api/v1/audit-logs", auditRoutes);

app.use("/api/v1/sources", sourceRoutes);

app.use('/api/v1/articles', articleRoutes)

app.use('/api/v1/collector', collectorRoutes)

app.use("/api/v1/scheduler", schedulerRoutes);

app.use("/api/v1/ai", aiRoutes);

app.use("/api/v1/youtube", youtubeRoutes);

app.use("/api/v1/research", researchRoutes);
app.use("/api/v1/content-briefs", contentBriefRoutes);
app.use("/api/v1/content-packages", contentPackageRoutes);
app.use("/api/v1/editorial-approvals", editorialApprovalRoutes);
app.use("/api/v1/content-export", contentExportRoutes);
app.use("/api/v1/voice", voiceRoutes);
app.use("/api/v1/voice/audio", express.static(path.resolve(process.cwd(), env.AUDIO_STORAGE_PATH || "storage/audio")));
app.use("/api/v1/video-projects/exports", express.static(path.resolve(process.cwd(), env.VIDEO_STORAGE_PATH || "storage/videos")));
app.use("/api/v1/video-projects/music", express.static(path.resolve(process.cwd(), "storage/music")));
app.use("/api/v1/video-projects/uploads", express.static(path.resolve(process.cwd(), "storage/media")));
app.use("/api/v1/video-projects/banners", express.static(path.resolve(process.cwd(), "storage/banners")));
app.use("/api/v1/video-projects/logos", express.static(path.resolve(process.cwd(), "storage/logos")));
app.use("/api/v1/video-projects", videoStudioRoutes);
app.use("/api/v1/newspaper", newspaperRoutes);

app.use('/api', apiLimiter)
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);

app.use('/api/v1/health', healthRoutes)

app.use(notFoundMiddleware)
app.use(errorMiddleware)

export default app;