# Personal Todo - Mobile Web App

This is the Mobile-friendly Web Frontend for the **Personal Knowledge System**. It is a lightweight Single Page Application (SPA) built using React, Vite, and React Native Web. It automatically syncs your data with the Oracle Sync Server in the background using your browser's `localStorage` as a fast, offline-first cache.

## Local Development

To run the application locally on your machine for testing or development:

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Development Server**
   ```bash
   npm run dev
   ```
   This will start a local Vite server (usually on `http://localhost:5173`).

## Building for Production

When you are ready to deploy the application to your live server:

1. **Build the SPA**
   ```bash
   npm run build
   ```
   This will compile and bundle the application into a highly optimized set of static files located in the newly created `dist/` folder.

## Deployment

Because this is a static SPA, deploying it is as simple as serving the `dist/` folder via a web server like Nginx.

1. **Upload to Server**
   Copy the entire contents of the `dist/` directory to your Oracle VM (e.g., `/home/ubuntu/todo/dist`).

2. **Nginx Configuration**
   Add a location block to your Nginx server configuration to serve the static files. Because it is an SPA, you must use `try_files` to redirect all routing back to `index.html`.

   ```nginx
   server {
       # ... your existing config ...

       # Serve the React App on a subpath (e.g., /todo)
       location /todo {
           alias /home/ubuntu/todo/dist;
           try_files $uri $uri/ /todo/index.html;
       }
   }
   ```

3. **Restart Nginx**
   ```bash
   sudo systemctl restart nginx
   ```

## Configuration Notes

- **Sync URL**: The background sync URL is hardcoded in `src/storage.ts`. Ensure `SYNC_URL` is pointed to your live server (e.g., `https://sagarserver.duckdns.org/api/sync`) before running `npm run build`.
