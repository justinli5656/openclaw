const userProfile = process.env.USERPROFILE || "C:\\Users\\Public";
const runtimeRoot =
  process.env.LOBSTER_RUNTIME_ROOT ||
  `${userProfile}\\services\\lobster-runtime`;
const gatewayPort = process.env.LOBSTER_GATEWAY_PORT || "4000";

module.exports = {
  apps: [
    {
      name: process.env.LOBSTER_PM2_APP_NAME || "lobster-runtime-windows",
      cwd: runtimeRoot,
      script: ".\\scripts\\windows\\start-lobster-runtime.ps1",
      interpreter: "powershell.exe",
      interpreter_args: "-NoLogo -NoProfile -ExecutionPolicy Bypass -File",
      env: {
        LOBSTER_GATEWAY_PORT: gatewayPort,
        LOBSTER_PLATFORM: "windows",
      },
      time: true,
      autorestart: true,
      max_restarts: 10,
      kill_timeout: 15000,
      out_file: `${runtimeRoot}\\logs\\pm2-out.log`,
      error_file: `${runtimeRoot}\\logs\\pm2-err.log`,
    },
  ],
};
