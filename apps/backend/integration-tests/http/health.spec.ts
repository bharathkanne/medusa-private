import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { Modules } from "@medusajs/framework/utils"
import { createUserAccountWorkflow } from "@medusajs/core-flows"

jest.setTimeout(60 * 1000)

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe("HTTP integration tests", () => {
      it("GET /health returns 200", async () => {
        const res = await api.get("/health")
        expect(res.status).toBe(200)
      })

      it("GET /admin/custom rejects unauthenticated requests", async () => {
        const res = await api.get("/admin/custom", {
          validateStatus: () => true,
        })

        expect(res.status).toBe(401)
      })

      it("GET /admin/custom returns 200 with an authenticated user", async () => {
        const email = `http-integration-${Date.now()}@example.com`
        const password = "Test-password-123!"

        const authService = getContainer().resolve(Modules.AUTH)

        // Register an email/password auth identity.
        const registration = await authService.register("emailpass", {
          url: "/auth/user/emailpass/register",
          headers: {},
          query: {},
          protocol: "http",
          body: { email, password },
        })

        expect(registration.success).toBe(true)
        expect(registration.authIdentity).toBeTruthy()

        // Create the Medusa user and associate it with the auth identity.
        await createUserAccountWorkflow(getContainer()).run({
          input: {
            authIdentityId: registration.authIdentity!.id,
            userData: {
              email,
              first_name: "HTTP",
              last_name: "Integration Test",
            },
          },
        })

        // Authenticate through the actual HTTP endpoint.
        const login = await api.post("/auth/user/emailpass", {
          email,
          password,
        })

        expect(login.status).toBe(200)
        expect(login.data.token).toBeTruthy()

        const res = await api.get("/admin/custom", {
          headers: {
            Authorization: `Bearer ${login.data.token}`,
          },
        })

        expect(res.status).toBe(200)
      })

      it("GET /store/custom returns 200 with a publishable API key", async () => {
        const apiKeyService = getContainer().resolve(Modules.API_KEY)

        const publishableKey = await apiKeyService.createApiKeys({
          title: "HTTP Integration Test",
          type: "publishable",
          created_by: "integration_test",
        })

        expect(publishableKey.token).toBeTruthy()

        const res = await api.get("/store/custom", {
          headers: {
            "x-publishable-api-key": publishableKey.token,
          },
        })

        expect(res.status).toBe(200)
      })
    })
  },
})
