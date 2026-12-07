import { Router } from "express"
import { getDatabaseStatus } from "../config/database.js"

const router = Router()

router.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Server is running",
        data: {
            status: "healthy",

        }
    })
})

router.get('/db', (req, res) => {
    const database = getDatabaseStatus()
    res.status(database.status ? 200 : 503).json({
        success: database.connected,
        message: database.connected ? "database connection is hea" : "database connection is downthy ",
        data: {
            database
        }
    })

})

// Application readiness
router.get("/ready", (req, res) => {
  const database = getDatabaseStatus();

  const ready = database.connected;

  return res.status(ready ? 200 : 503).json({
    success: ready,
    message: ready
      ? "Application is ready"
      : "Application is not ready",
    data: {
      api: "running",
      database: database.status,
      ready
    }
  });
});

export default router;