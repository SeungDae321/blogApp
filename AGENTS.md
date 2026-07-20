# AGENTS.md

## Cursor Cloud specific instructions

This is a simple Express + EJS blog app backed by MongoDB (Mongoose).

### Services
- Web app: `node index.js` — serves on http://localhost:3000 (no dev/watch script defined in `package.json`; `main` is `index.js`).
- MongoDB: the app hard-codes `mongodb://127.0.0.1:27017/testBlogApp` in `index.js` and `seeds.js`. A local `mongod` must be running on port 27017 before starting the app or seeding.

### Running
- Start MongoDB (installed via the MongoDB 8.0 apt repo) with a writable data dir, e.g. `mongod --dbpath /var/lib/mongodb --bind_ip 127.0.0.1 --port 27017`. systemd is not available in this container, so start `mongod` directly (e.g. in a tmux session) rather than `systemctl start mongod`.
- Seed sample posts with `node seeds.js`. Note: `seeds.js` does not close the Mongoose connection, so the process does not exit on its own — run it with a timeout (e.g. `timeout 10 node seeds.js`) and re-running it inserts duplicate documents.

### Tests / Lint / Build
- No test suite: `npm test` is a placeholder that intentionally exits 1.
- No linter and no build step; it is a plain Node app.

### Notes
- The home page (`/`) lists posts; `/blog/new` renders the create form which POSTs to `/`. Create/update/delete all go through Mongoose on the `contents` collection.
