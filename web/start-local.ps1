$ErrorActionPreference = "Stop"

# Ensure minimal .env files exist so local setup works out of the box
if (-not (Test-Path "server/.env")) {
  "PORT=3001`nCLIENT_ORIGIN=http://localhost:3000`nSERVER_URL=http://localhost:3001" | Set-Content "server/.env"
}
if (-not (Test-Path "client/.env")) {
  "VITE_API_URL=http://localhost:3001" | Set-Content "client/.env"
}

if (-not (Test-Path "server/node_modules")) {
  npm install --prefix server
}
if (-not (Test-Path "client/node_modules")) {
  npm install --prefix client
}

Write-Host "Starting Tandem server (http://localhost:3001) and client (http://localhost:3000)..." -ForegroundColor Green
npx concurrently -k -n SERVER,CLIENT -c green,cyan "npm start --prefix server" "npm run dev --prefix client -- --port 3000"