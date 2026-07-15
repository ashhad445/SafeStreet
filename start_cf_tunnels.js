const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  try {
    console.log('Starting Cloudflare tunnels...');

    const startTunnel = (port) => {
      return new Promise((resolve) => {
        const tunnel = spawn('npx', ['cloudflared', 'tunnel', '--url', `http://127.0.0.1:${port}`], { shell: true });
        
        tunnel.stderr.on('data', (data) => {
          const str = data.toString();
          const match = str.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);
          if (match) {
            resolve({ url: match[0], process: tunnel });
          }
        });
      });
    };

    const backend = await startTunnel(3000);
    console.log(`Backend is publicly available at: ${backend.url}`);

    // Update frontend .env
    const envPath = path.join(__dirname, 'frontend', '.env');
    let envContent = fs.readFileSync(envPath, 'utf8');
    envContent = envContent.replace(/VITE_API_URL=.*/g, `VITE_API_URL=${backend.url}`);
    envContent = envContent.replace(/VITE_WS_URL=.*/g, `VITE_WS_URL=${backend.url}`);
    fs.writeFileSync(envPath, envContent);
    console.log('Updated frontend .env with public backend URL.');

    console.log('Starting frontend development server...');
    const frontendDev = spawn('npm', ['run', 'dev', '--', '--host'], {
      cwd: path.join(__dirname, 'frontend'),
      stdio: 'inherit',
      shell: true
    });

    await new Promise(resolve => setTimeout(resolve, 3000));

    const frontend = await startTunnel(5173);
    console.log('\n======================================================');
    console.log(`✅ SafeStreet is fully online!`);
    console.log(`🌍 Share this URL with your friends: ${frontend.url}`);
    console.log('======================================================\n');

  } catch (err) {
    console.error('Error setting up tunnels:', err);
  }
})();
