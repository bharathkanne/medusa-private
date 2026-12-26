const path = require("path")
const { loadEnv } = require("@medusajs/utils")

// Load environment variables from the repository root.
const envDir = path.resolve(__dirname, "../..")
loadEnv("test", envDir)

// Jest runs on the host, so use the published Redis port.
if (process.env.REDIS_URL) {
  const redisUrl = new URL(process.env.REDIS_URL)

  if (redisUrl.hostname === "redis") {
    redisUrl.hostname = "localhost"
  }

  process.env.REDIS_URL = redisUrl.toString()
}

// Jest runs on the host, so use the published PostgreSQL port.
if (process.env.DATABASE_URL) {
  const databaseUrl = new URL(process.env.DATABASE_URL)

  if (databaseUrl.hostname === "postgres") {
    databaseUrl.hostname = "localhost"
  }

  process.env.DATABASE_URL = databaseUrl.toString()
// jest
  // Medusa integration-test utilities require separate DB credentials.
  process.env.DB_HOST = databaseUrl.hostname
  process.env.DB_PORT = databaseUrl.port || "5432"
  process.env.DB_USERNAME = decodeURIComponent(databaseUrl.username)
  process.env.DB_PASSWORD = decodeURIComponent(databaseUrl.password)

  // Maintenance database used to create and drop temporary test databases.
  process.env.DB_WAITINGROOM_DATABASE = "postgres"
}
module.exports = {
  transform: {
    "^.+\\.[jt]s$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", decorators: true },
        },
      },
    ],
  },
  testEnvironment: "node",
  moduleFileExtensions: ["js", "ts", "json"],
  modulePathIgnorePatterns: ["dist/", "<rootDir>/.medusa/"],
  setupFiles: ["./integration-tests/setup.js"],
}

if (process.env.TEST_TYPE === "integration:http") {
  module.exports.testMatch = ["**/integration-tests/http/*.spec.[jt]s"]
} else if (process.env.TEST_TYPE === "integration:modules") {
  module.exports.testMatch = ["**/src/modules/*/__tests__/**/*.[jt]s"]
} else if (process.env.TEST_TYPE === "unit") {
  module.exports.testMatch = ["**/src/**/__tests__/**/*.unit.spec.[jt]s"]
}
