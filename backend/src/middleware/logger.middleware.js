const COLORS = {
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    red: "\x1b[31m",
    reset: "\x1b[0m",
};

const useColors = process.stdout.isTTY;

const paint = (color, text) =>
    useColors ? `${COLORS[color]}${text}${COLORS.reset}` : text;

export const requestLogger = (req, res, next) => {

    const start = process.hrtime.bigint();

    const sendJson = res.json.bind(res);

    res.json = (body) => {
        res.locals.logBody = body;
        return sendJson(body);
    };

    res.on("finish", () => {

        const ms = Number(process.hrtime.bigint() - start) / 1e6;

        const status = res.statusCode;

        const time = new Date().toLocaleTimeString("en-GB");

        const color = status >= 500 ? "red" : status >= 400 ? "yellow" : "green";

        let line = `${time} ${req.method} ${req.originalUrl} ${paint(color, status)} ${Math.round(ms)} ms`;

        const body = res.locals.logBody;

        if (status >= 400 && body?.message) {
            line += ` - ${body.message}`;
        }

        if (status >= 400 && Array.isArray(body?.errors)) {
            line += ` (${body.errors
                .map((error) => `${error.field}: ${error.message}`)
                .join(", ")})`;
        }

        console.log(line);

    });

    next();
};

export const logError = (label, error) => {

    if (process.env.NODE_ENV === "production") {
        console.error(`${label}:`, error?.code || error?.name);
        return;
    }

    console.error(paint("red", `${label}:`), error);
};
