import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import session from 'express-session';
import routes from './src/controllers/routes.js';
import { notFoundHandler, errorHandler } from './src/middleware/errorHandler.js';
import { securityHeaders, sameOriginPosts } from './src/middleware/security.js';
import { PgSessionStore } from './src/models/sessionStore.js';
import { setupDatabase, testConnection } from './src/models/setup.js';

if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET is not set. Add it to your .env file or your host\'s environment variables.');
}

const isProduction = process.env.NODE_ENV === 'production';

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.disable('x-powered-by');

// On Render the site is behind a proxy that handles https. Without this,
// Express thinks every request is plain http and will not send a secure cookie.
if (isProduction) {
    app.set('trust proxy', 1);
}

app.use(securityHeaders);
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "src/views"));

app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(sameOriginPosts);

app.use(session({
    name: 'dealership.sid',
    store: new PgSessionStore(),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 2,
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
    }
}));

app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
})

app.use('/', routes);

app.use(notFoundHandler);
app.use(errorHandler);

// The tables must exist before the first request arrives (sessions are
// stored in the database), so setup finishes before the server starts.
await setupDatabase();
await testConnection();

app.listen(PORT, () => {
    console.log(`Server is running at http://127.0.0.1:${PORT}`);
});
