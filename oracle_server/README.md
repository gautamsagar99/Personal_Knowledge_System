# Oracle Sync Server

This is the lightweight Node.js syncing bridge for the **Personal Knowledge System**. It acts as a central hub, receiving JSON note files from your Desktop and Mobile apps, comparing their timestamps, and safely saving the newest versions to the server's filesystem.

## Prerequisites

- Node.js (v18+)
- PM2 (for running the server in the background)
- Nginx (for reverse proxy and SSL)

## Setup & Running

1. **Upload to Server**
   Copy this entire `oracle_server` folder to your Oracle VM (e.g., `/home/ubuntu/oracle_server`).

2. **Install Dependencies**
   Navigate into the folder and install the required npm packages:
   ```bash
   cd /home/ubuntu/oracle_server
   npm install
   ```

3. **Configure Vault Location**
   By default, `sync.js` saves your files to `/home/ubuntu/todo/files`. If you wish to change this, edit the `VAULT_DIR` constant at the top of `sync.js`. Ensure the parent directory exists and is writable by the user running the script.

4. **Start the Server with PM2**
   To keep the sync server running 24/7 in the background, use PM2:
   ```bash
   sudo npm install -g pm2
   pm2 start sync.js --name "brain-sync"
   pm2 save
   pm2 startup
   ```
   *(Note: Run the command provided by `pm2 startup` to ensure it boots on system restart).*

## Nginx Configuration

To allow your web and desktop apps to securely communicate with the sync server via HTTPS, add the following reverse proxy block to your Nginx configuration file:

```nginx
server {
    # ... your existing config ...

    # /api subpath proxies to the Node.js Sync Server
    location /api/ {
        proxy_pass http://127.0.0.1:48201/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

After modifying the configuration, restart Nginx:
```bash
sudo systemctl restart nginx
```
