export const errorMiddleware = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;

    const response = {
        success: false,
        message:
            process.env.NODE_ENV === "production"
                ? statusCode >= 500
                    ? "Internal server error"
                    : err.message
                : err.message || "Internal server error"
    };

    if (process.env.NODE_ENV !== "production") {
        response.stack = err.stack;
    }

    console.error(err);

    return res.status(statusCode).json(response);
};