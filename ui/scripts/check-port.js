#!/usr/bin/env node

import { execSync } from 'child_process';
import http from 'http';

const PORT = 3000;

function checkPort(port) {
  return new Promise((resolve) => {
    const server = http.createServer();

    server.listen(port, () => {
      server.close(() => {
        resolve(false); // Port is free
      });
    });

    server.on('error', () => {
      resolve(true); // Port is occupied
    });
  });
}

async function getProcessUsingPort(port) {
  try {
    const result = execSync(`lsof -ti:${port}`, { encoding: 'utf8' }).trim();
    return result ? result.split('\n') : [];
  } catch (error) {
    return [];
  }
}

async function getProcessDetails(pid) {
  try {
    const result = execSync(`ps -p ${pid} -o pid,ppid,comm`, { encoding: 'utf8' }).trim();
    return result;
  } catch (error) {
    return `Process ${pid} not found`;
  }
}

async function main() {
  console.log(`🔍 Checking port ${PORT}...`);

  const isOccupied = await checkPort(PORT);

  if (!isOccupied) {
    console.log(`✅ Port ${PORT} is available. Starting development server...`);
    process.exit(0);
  }

  console.log(`❌ Port ${PORT} is already in use!`);

  const pids = await getProcessUsingPort(PORT);

  if (pids.length === 0) {
    console.log(`⚠️  Could not identify the process using port ${PORT}`);
    console.log(`💡 You can try: npm run dev:force`);
    process.exit(1);
  }

  console.log(`\n📋 Processes using port ${PORT}:`);

  for (const pid of pids) {
    const details = await getProcessDetails(pid);
    console.log(`   PID: ${pid} - ${details}`);
  }

  console.log(`\n🔧 To free up port ${PORT}, run:`);
  console.log(`   kill -9 ${pids.join(' ')}`);
  console.log(`\n💡 Or use: npm run dev:force (this will attempt to start anyway)`);

  process.exit(1);
}

main().catch(error => {
  console.error('❌ Error checking port:', error.message);
  process.exit(1);
});