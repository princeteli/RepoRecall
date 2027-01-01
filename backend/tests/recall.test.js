import test, { describe, afterEach } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-jwt-secret-key-for-recall-tests";
process.env.LLM_API_KEY = "test-llm-key";

import Repo from "../models/repo.model.js";
import { recallRepos } from "../controllers/recall.controller.js";

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

describe("POST /api/recall Tests", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("recallRepos rejects empty question", async () => {
    const res = createMockRes();
    await recallRepos({ user: { _id: "user_1" }, body: { question: "   " } }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.msg, "Question is required");
  });

  test("recallRepos returns clear message when nothing matches without calling LLM", async () => {
    Repo.find = () => ({
      sort() {
        return this;
      },
      limit() {
        return this;
      },
      lean: async () => [],
    });

    let llmCalled = false;
    globalThis.fetch = async () => {
      llmCalled = true;
      throw new Error("Should not call LLM");
    };

    const res = createMockRes();
    await recallRepos(
      { user: { _id: "user_1" }, body: { question: "blockchain rust" } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.match(res.body.answer, /No matching repositories/i);
    assert.deepEqual(res.body.repos, []);
    assert.equal(llmCalled, false);
  });

  test("recallRepos searches user repos via text search and returns LLM answer with repo links", async () => {
    let capturedFilter = null;
    let capturedProjection = null;

    const matchedRepos = [
      {
        _id: "r1",
        name: "auth-service",
        url: "https://github.com/u/auth-service",
        summary: "Express microservice with JWT auth.",
        notes: "Uses refresh tokens.",
        tags: ["jwt", "auth"],
      },
    ];

    Repo.find = (filter, projection) => {
      capturedFilter = filter;
      capturedProjection = projection;
      return {
        sort(sortObj) {
          assert.deepEqual(sortObj, { score: { $meta: "textScore" } });
          return this;
        },
        limit(n) {
          assert.equal(n, 5);
          return this;
        },
        lean: async () => matchedRepos,
      };
    };

    let llmBody = null;
    globalThis.fetch = async (url, options) => {
      llmBody = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  "You used JWT auth in auth-service (https://github.com/u/auth-service).",
              },
            },
          ],
        }),
        { status: 200 }
      );
    };

    const res = createMockRes();
    await recallRepos(
      {
        user: { _id: "user_1" },
        body: { question: "which project used JWT auth?" },
      },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      user: "user_1",
      $text: { $search: "which project used JWT auth?" },
    });
    assert.deepEqual(capturedProjection, { score: { $meta: "textScore" } });
    assert.match(llmBody.messages[0].content, /untrusted data/i);
    assert.match(res.body.answer, /auth-service/);
    assert.equal(res.body.repos.length, 1);
    assert.equal(res.body.repos[0].url, "https://github.com/u/auth-service");
  });
});
