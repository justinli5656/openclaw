const home = process.env.HOME || "~";
const runtimeRoot =
  process.env.LOBSTER_RUNTIME_ROOT || `${home}/services/lobster-runtime`;
const gatewayPort = process.env.LOBSTER_GATEWAY_PORT || "4000";

module.exports = {
  apps: [
    {
      name: process.env.LOBSTER_PM2_APP_NAME || "lobster-runtime-mac",
      cwd: runtimeRoot,
      script: "./scripts/mac/start-lobster-runtime.sh",
      interpreter: "/bin/bash",
      env: {
        LOBSTER_GATEWAY_PORT: gatewayPort,
        LOBSTER_PLATFORM: "mac",
      },
      time: true,
      autorestart: true,
      max_restarts: 10,
      kill_timeout: 15000,
      out_file: `${runtimeRoot}/logs/pm2-out.log`,
      error_file: `${runtimeRoot}/logs/pm2-err.log`,
    },
  ],
};
