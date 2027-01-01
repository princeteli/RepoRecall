import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-jwt-secret-key-for-repo-tests";
process.env.GITHUB_CLIENT_ID = "test-client-id";
process.env.GITHUB_CLIENT_SECRET = "test-client-secret";
process.env.LLM_API_KEY = "test-llm-key";

import User from "../models/user.model.js";
import Repo from "../models/repo.model.js";
import { encryptToken, decryptToken } from "../utils/crypto.js";
import {
  syncRepos,
  getRepos,
  getRepoById,
  summarizeRepo,
  updateRepo,
} from "../controllers/repo.controller.js";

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

describe("Repo Sync & Token Encryption Tests", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test("encryptToken and decryptToken round-trip", () => {
    const plain = "gho_superSecretAccessToken123";
    const encrypted = encryptToken(plain);

    assert.notEqual(encrypted, plain);
    assert.equal(encrypted.split(":").length, 3);
    assert.equal(decryptToken(encrypted), plain);
  });

  test("syncRepos rejects users without GitHub login", async () => {
    User.findById = () => ({
      select: async () => ({ _id: "u1", email: "a@b.com" }),
    });

    const res = createMockRes();
    await syncRepos({ user: { _id: "u1" } }, res);

    assert.equal(res.statusCode, 400);
    assert.match(res.body.msg, /GitHub account not linked/);
  });

  test("syncRepos paginates, refreshes expired token on 401, and upserts repos", async () => {
    const userDoc = {
      _id: "u1",
      githubId: "gh-123",
      githubAccessToken: encryptToken("expired-token"),
      githubRefreshToken: encryptToken("valid-refresh-token"),
      saveCalled: false,
      async save() {
        this.saveCalled = true;
      },
    };

    User.findById = () => ({
      select: async () => userDoc,
    });

    let bulkOps = null;
    Repo.bulkWrite = async (ops) => {
      bulkOps = ops;
      return { upsertedCount: ops.length, modifiedCount: 0 };
    };

    const page1 = Array.from({ length: 100 }, (_, i) => ({
      id: i + 1,
      name: `repo-${i + 1}`,
      description: `desc-${i + 1}`,
      html_url: `https://github.com/u/repo-${i + 1}`,
      language: "JavaScript",
      topics: ["node"],
      stargazers_count: i,
      pushed_at: "2026-01-01T00:00:00Z",
    }));

    const page2 = [
      {
        id: 101,
        name: "repo-101",
        description: null,
        html_url: "https://github.com/u/repo-101",
        language: null,
        topics: [],
        stargazers_count: 5,
        pushed_at: "2026-01-02T00:00:00Z",
      },
    ];

    globalThis.fetch = async (url, options) => {
      if (url === "https://github.com/login/oauth/access_token") {
        return new Response(
          JSON.stringify({
            access_token: "fresh-token",
            refresh_token: "fresh-refresh",
          }),
          { status: 200 }
        );
      }

      if (options.headers.Authorization === "Bearer expired-token") {
        return new Response(JSON.stringify({ message: "Bad credentials" }), {
          status: 401,
        });
      }

      const pageParam = new URL(url).searchParams.get("page");
      if (pageParam === "1") {
        return new Response(JSON.stringify(page1), { status: 200 });
      }
      if (pageParam === "2") {
        return new Response(JSON.stringify(page2), { status: 200 });
      }
      return new Response(JSON.stringify([]), { status: 200 });
    };

    const res = createMockRes();
    await syncRepos({ user: { _id: "u1" } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.syncedCount, 101);
    assert.equal(res.body.upsertedCount, 101);
    assert.equal(userDoc.saveCalled, true);
    assert.equal(decryptToken(userDoc.githubAccessToken), "fresh-token");
    assert.equal(decryptToken(userDoc.githubRefreshToken), "fresh-refresh");
    assert.equal(bulkOps.length, 101);
    assert.equal(bulkOps[0].updateOne.upsert, true);
    assert.deepEqual(bulkOps[0].updateOne.filter, {
      user: "u1",
      githubRepoId: 1,
    });
    assert.equal("notes" in bulkOps[0].updateOne.update.$set, false);
    assert.equal("tags" in bulkOps[0].updateOne.update.$set, false);
  });

  test("syncRepos handles GitHub rate limit (403 with remaining 0)", async () => {
    User.findById = () => ({
      select: async () => ({
        _id: "u1",
        githubId: "gh-123",
        githubAccessToken: encryptToken("valid-token"),
      }),
    });

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1767225600",
        },
      });

    const res = createMockRes();
    await syncRepos({ user: { _id: "u1" } }, res);

    assert.equal(res.statusCode, 429);
    assert.match(res.body.msg, /rate limit exceeded/i);
  });

  test("getRepos filters by user, escapes regex search, filters language, sorts and paginates", async () => {
    let capturedFilter = null;
    let capturedSort = null;
    let capturedSkip = null;
    let capturedLimit = null;

    const sampleRepos = [
      { _id: "65f000000000000000000001", name: "c++(utils)", stars: 10 },
    ];

    Repo.find = (filter) => {
      capturedFilter = filter;
      return {
        sort(sortObj) {
          capturedSort = sortObj;
          return this;
        },
        skip(n) {
          capturedSkip = n;
          return this;
        },
        limit(n) {
          capturedLimit = n;
          return this;
        },
        lean: async () => sampleRepos,
      };
    };

    Repo.countDocuments = async (filter) => {
      assert.deepEqual(filter, capturedFilter);
      return 15;
    };

    const req = {
      user: { _id: "user_1" },
      query: {
        search: "c++(utils)",
        language: "JavaScript",
        sort: "-stars",
        page: "2",
        limit: "5",
      },
    };
    const res = createMockRes();

    await getRepos(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(capturedFilter.user, "user_1");
    assert.equal(capturedFilter.$or.length, 3);
    // Regex special characters (+, (, )) must be escaped
    assert.equal(capturedFilter.$or[0].name.test("c++(utils)"), true);
    assert.equal(capturedFilter.$or[0].name.source, "c\\+\\+\\(utils\\)");
    assert.equal(capturedFilter.language.test("javascript"), true);
    assert.deepEqual(capturedSort, { stars: -1 });
    assert.equal(capturedSkip, 5);
    assert.equal(capturedLimit, 5);
    assert.deepEqual(res.body.pagination, {
      total: 15,
      page: 2,
      limit: 5,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  test("getRepoById validates ObjectId and enforces user ownership", async () => {
    const badIdRes = createMockRes();
    await getRepoById(
      { user: { _id: "user_1" }, params: { id: "not-valid-id" } },
      badIdRes
    );
    assert.equal(badIdRes.statusCode, 400);
    assert.equal(badIdRes.body.msg, "Invalid repository ID");

    let queriedFilter = null;
    Repo.findOne = (filter) => {
      queriedFilter = filter;
      return { lean: async () => null };
    };

    const notOwnedRes = createMockRes();
    await getRepoById(
      {
        user: { _id: "user_1" },
        params: { id: "65f000000000000000000099" },
      },
      notOwnedRes
    );
    assert.deepEqual(queriedFilter, {
      _id: "65f000000000000000000099",
      user: "user_1",
    });
    assert.equal(notOwnedRes.statusCode, 404);

    const ownedRepo = {
      _id: "65f000000000000000000001",
      user: "user_1",
      name: "my-repo",
    };
    Repo.findOne = () => ({ lean: async () => ownedRepo });

    const okRes = createMockRes();
    await getRepoById(
      {
        user: { _id: "user_1" },
        params: { id: "65f000000000000000000001" },
      },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    assert.deepEqual(okRes.body.repo, ownedRepo);
  });

  test("summarizeRepo reuses cached summary when repo has not changed", async () => {
    const pushedDate = new Date("2026-02-01T00:00:00Z");
    Repo.findOne = async () => ({
      _id: "65f000000000000000000001",
      user: "user_1",
      name: "reporecall",
      pushedAt: pushedDate,
      summarizedPushedAt: pushedDate,
      summary: "Cached summary",
      techStack: ["Node.js"],
      mainFeatures: ["Sync"],
    });

    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      throw new Error("Should not call fetch when cached");
    };

    const res = createMockRes();
    await summarizeRepo(
      { user: { _id: "user_1" }, params: { id: "65f000000000000000000001" } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.cached, true);
    assert.equal(res.body.summary, "Cached summary");
    assert.equal(fetchCalled, false);
  });

  test("summarizeRepo handles missing README, limits README size, and saves summary", async () => {
    const repoDoc = {
      _id: "65f000000000000000000002",
      user: "user_1",
      githubRepoId: 999,
      name: "awesome-app",
      description: "An app",
      language: "TypeScript",
      topics: ["api"],
      stars: 12,
      pushedAt: new Date("2026-03-01T00:00:00Z"),
      summarizedPushedAt: null,
      summary: "",
      techStack: [],
      mainFeatures: [],
      saved: false,
      async save() {
        this.saved = true;
      },
    };

    Repo.findOne = async () => repoDoc;
    User.findById = () => ({
      select: async () => ({
        _id: "user_1",
        githubId: "gh-123",
        githubAccessToken: encryptToken("valid-token"),
      }),
    });

    let llmPayload = null;
    globalThis.fetch = async (url, options) => {
      if (url.includes("/readme")) {
        // Simulate missing README (404)
        return new Response(JSON.stringify({ message: "Not Found" }), {
          status: 404,
        });
      }
      llmPayload = JSON.parse(options.body);
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "A TypeScript API project.",
                  techStack: ["TypeScript", "Node.js"],
                  mainFeatures: ["REST API"],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );
    };

    const res = createMockRes();
    await summarizeRepo(
      { user: { _id: "user_1" }, params: { id: "65f000000000000000000002" } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.cached, false);
    assert.equal(res.body.summary, "A TypeScript API project.");
    assert.deepEqual(res.body.techStack, ["TypeScript", "Node.js"]);
    assert.deepEqual(res.body.mainFeatures, ["REST API"]);
    assert.equal(repoDoc.saved, true);
    assert.equal(
      repoDoc.summarizedPushedAt.getTime(),
      repoDoc.pushedAt.getTime()
    );
    assert.match(llmPayload.messages[0].content, /untrusted data/i);
    assert.match(llmPayload.messages[1].content, /No README available/);
  });

  test("summarizeRepo truncates oversized README to 8000 chars", async () => {
    const repoDoc = {
      _id: "65f000000000000000000003",
      user: "user_1",
      githubRepoId: 1000,
      name: "big-readme-repo",
      pushedAt: new Date("2026-03-02T00:00:00Z"),
      summarizedPushedAt: null,
      summary: "",
      async save() {},
    };

    Repo.findOne = async () => repoDoc;
    User.findById = () => ({
      select: async () => ({
        _id: "user_1",
        githubId: "gh-123",
        githubAccessToken: encryptToken("valid-token"),
      }),
    });

    const hugeReadme = "A".repeat(15000);
    let llmUserContent = "";

    globalThis.fetch = async (url, options) => {
      if (url.includes("/readme")) {
        return new Response(
          JSON.stringify({
            encoding: "base64",
            content: Buffer.from(hugeReadme, "utf8").toString("base64"),
          }),
          { status: 200 }
        );
      }
      const body = JSON.parse(options.body);
      llmUserContent = body.messages[1].content;
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: "Summarized.",
                  techStack: [],
                  mainFeatures: [],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );
    };

    const res = createMockRes();
    await summarizeRepo(
      { user: { _id: "user_1" }, params: { id: "65f000000000000000000003" } },
      res
    );

    assert.equal(res.statusCode, 200);
    const match = llmUserContent.match(/<README_DATA>\n([\s\S]*)\n<\/README_DATA>/);
    assert.ok(match);
    assert.equal(match[1].length, 8000);
  });

  test("updateRepo updates only notes and tags and enforces ownership", async () => {
    const emptyRes = createMockRes();
    await updateRepo(
      {
        user: { _id: "user_1" },
        params: { id: "65f000000000000000000001" },
        body: { stars: 9999, name: "hacked" },
      },
      emptyRes
    );
    assert.equal(emptyRes.statusCode, 400);
    assert.equal(emptyRes.body.msg, "Provide notes or tags to update");

    const badTagsRes = createMockRes();
    await updateRepo(
      {
        user: { _id: "user_1" },
        params: { id: "65f000000000000000000001" },
        body: { tags: "not-an-array" },
      },
      badTagsRes
    );
    assert.equal(badTagsRes.statusCode, 400);

    let capturedFilter = null;
    let capturedUpdate = null;
    Repo.findOneAndUpdate = async (filter, update) => {
      capturedFilter = filter;
      capturedUpdate = update;
      return {
        _id: filter._id,
        user: filter.user,
        notes: update.$set.notes,
        tags: update.$set.tags,
      };
    };

    const okRes = createMockRes();
    await updateRepo(
      {
        user: { _id: "user_1" },
        params: { id: "65f000000000000000000001" },
        body: {
          notes: "  Great reference repo  ",
          tags: [" backend ", "auth", "backend", ""],
          stars: 99999,
          user: "other_user",
        },
      },
      okRes
    );

    assert.equal(okRes.statusCode, 200);
    assert.deepEqual(capturedFilter, {
      _id: "65f000000000000000000001",
      user: "user_1",
    });
    assert.deepEqual(capturedUpdate.$set, {
      notes: "Great reference repo",
      tags: ["backend", "auth"],
    });
    assert.equal("stars" in capturedUpdate.$set, false);
    assert.equal("user" in capturedUpdate.$set, false);
  });
});
