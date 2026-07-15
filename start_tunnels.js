const localtunnel = require('localtunnel');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

(async () => {
  try {
    console.log('Starting backend tunnel...');
    const backendTunnel = await localtunnel({ port: 3000, local_host: '127.0.0.1' });
    console.log(`Backend is publicly available at: ${backendTunnel.url}`);

    // Update frontend .env
    const envPath = path.join(__dirname, 'frontend', '.env');
    let envContent = fs.readFileSync(envPath, 'utf8');
    
    // Replace VITE_API_URL and VITE_WS_URL
    envContent = envContent.replace(/VITE_API_URL=.*/g, `VITE_API_URL=${backendTunnel.url}`);
    
    // For WS, we use the same URL (Socket.IO client works with HTTP URLs)
    envContent = envContent.replace(/VITE_WS_URL=.*/g, `VITE_WS_URL=${backendTunnel.url}`);
    
    fs.writeFileSync(envPath, envContent);
    console.log('Updated frontend .env with public backend URL.');

    console.log('Starting frontend development server...');
    const frontendDev = spawn('npm', ['run', 'dev', '--', '--host'], {
      cwd: path.join(__dirname, 'frontend'),
      stdio: 'inherit',
      shell: true
    });

    // Wait a few seconds for Vite to start before tunneling
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('Starting frontend tunnel...');
    const frontendTunnel = await localtunnel({ port: 5173, local_host: '127.0.0.1' });
    console.log('\n======================================================');
    console.log(`✅ SafeStreet is fully online!`);
    console.log(`🌍 Share this URL with your friends: ${frontendTunnel.url}`);
    console.log('======================================================\n');

    // Handle closing
    backendTunnel.on('close', () => console.log('Backend tunnel closed'));
    frontendTunnel.on('close', () => console.log('Frontend tunnel closed'));

  } catch (err) {
    console.error('Error setting up tunnels:', err);
  }
})();
