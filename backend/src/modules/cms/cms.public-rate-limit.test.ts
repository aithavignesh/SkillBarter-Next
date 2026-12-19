import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createCmsPublicReadLimiter } from "./cms.public-rate-limit";

describe("CMS public read limiter", () => {
  it("allows requests within the configured budget and rejects excess requests", async () => {
    const app = express();
    app.set("trust proxy", 1);
    app.use(createCmsPublicReadLimiter({ windowMs: 60_000, limit: 2 }));
    app.get("/cms/site", (_req, res) => res.status(200).json({ success: true }));

    const first = await request(app).get("/cms/site");
    const second = await request(app).get("/cms/site");
    const third = await request(app).get("/cms/site");

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe("RATE_LIMITED");
  });
});
