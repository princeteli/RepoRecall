import test, { describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

process.env.JWT_SECRET = "test-jwt-secret-key-for-auth-tests";
process.env.JWT_EXPIRES_IN = "1h";

import User from "../models/user.model.js";
import {
  userRegister,
  userLogin,
  userLogout,
  getMe,
  changePassword,
} from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { verifyCsrf } from "../middleware/csrf.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    headers: {},
    cookies: {},
    clearedCookies: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    set(key, value) {
      this.headers[key] = value;
      return this;
    },
    cookie(name, value, options) {
      this.cookies[name] = { value, options };
      return this;
    },
    clearCookie(name) {
      this.clearedCookies.push(name);
      return this;
    },
  };
  return res;
};

describe("Auth Controller & Middleware Tests", () => {
  let store;

  beforeEach(() => {
    store = [];

    User.findOne = (query) => {
      const match = store.find((u) => {
        if (query.email && u.email !== query.email) return false;
        if (query.githubId && u.githubId !== query.githubId) return false;
        return true;
      });
      const result = match ? { ...match } : null;
      return {
        select(fields) {
          if (!result) return Promise.resolve(null);
          if (fields === "-password") {
            const copy = { ...result };
            delete copy.password;
            return Promise.resolve(copy);
          }
          return Promise.resolve(result);
        },
        then(resolve, reject) {
          return Promise.resolve(result).then(resolve, reject);
        },
      };
    };

    User.findById = (id) => {
      const match = store.find((u) => u._id === id);
      return {
        select(fields) {
          if (!match) return Promise.resolve(null);
          if (fields === "-password") {
            const copy = { ...match };
            delete copy.password;
            return Promise.resolve(copy);
          }
          if (fields === "+password") {
            return Promise.resolve({
              ...match,
              async save() {
                const idx = store.findIndex((u) => u._id === this._id);
                if (idx !== -1) store[idx] = { ...this };
              },
            });
          }
          return Promise.resolve({ ...match });
        },
      };
    };

    User.create = async (data) => {
      const newUser = {
        _id: `user_${store.length + 1}`,
        avatar: "",
        createdAt: new Date().toISOString(),
        ...data,
      };
      store.push(newUser);
      return { ...newUser };
    };
  });

  test("userRegister rejects missing fields", async () => {
    const req = { body: { email: "test@example.com" } };
    const res = createMockRes();

    await userRegister(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.msg, "All fields are required");
  });

  test("userRegister rejects invalid email and short password", async () => {
    const resBadEmail = createMockRes();
    await userRegister(
      { body: { name: "Ali", email: "not-an-email", password: "secret123" } },
      resBadEmail
    );
    assert.equal(resBadEmail.statusCode, 400);
    assert.equal(resBadEmail.body.msg, "Please provide a valid email");

    const resShortPass = createMockRes();
    await userRegister(
      { body: { name: "Ali", email: "ali@example.com", password: "123" } },
      resShortPass
    );
    assert.equal(resShortPass.statusCode, 400);
    assert.match(resShortPass.body.msg, /at least 6 characters/);
  });

  test("userRegister creates user, normalizes email, hashes password, and returns JWT", async () => {
    const req = {
      body: {
        name: "  Raza Khan  ",
        email: "  RAZA@Example.COM ",
        password: "password123",
      },
    };
    const res = createMockRes();

    await userRegister(req, res);

    assert.equal(res.statusCode, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.name, "Raza Khan");
    assert.equal(res.body.user.email, "raza@example.com");
    assert.equal(res.body.user.password, undefined);

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    assert.equal(decoded.id, "user_1");

    const saved = store[0];
    assert.notEqual(saved.password, "password123");
    assert.equal(await bcrypt.compare("password123", saved.password), true);
  });

  test("userRegister rejects duplicate email with 409", async () => {
    await userRegister(
      { body: { name: "Raza", email: "raza@example.com", password: "password123" } },
      createMockRes()
    );

    const res = createMockRes();
    await userRegister(
      { body: { name: "Raza 2", email: "RAZA@example.com", password: "password123" } },
      res
    );

    assert.equal(res.statusCode, 409);
    assert.equal(res.body.msg, "User already exists");
  });

  test("userLogin succeeds with valid credentials and fails with wrong password", async () => {
    await userRegister(
      { body: { name: "Raza", email: "raza@example.com", password: "password123" } },
      createMockRes()
    );

    const badRes = createMockRes();
    await userLogin(
      { body: { email: "raza@example.com", password: "wrongpass" } },
      badRes
    );
    assert.equal(badRes.statusCode, 401);
    assert.equal(badRes.body.msg, "Invalid credentials");

    const okRes = createMockRes();
    await userLogin(
      { body: { email: " RAZA@example.com ", password: "password123" } },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    assert.ok(okRes.body.token);
    assert.equal(okRes.body.user.email, "raza@example.com");
  });

  test("protect middleware validates Bearer token and populates req.user", async () => {
    const regRes = createMockRes();
    await userRegister(
      { body: { name: "Raza", email: "raza@example.com", password: "password123" } },
      regRes
    );

    const noTokenRes = createMockRes();
    let nextCalled = false;
    await protect({ headers: {} }, noTokenRes, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, false);
    assert.equal(noTokenRes.statusCode, 401);

    const expiredToken = jwt.sign({ id: "user_1" }, process.env.JWT_SECRET, {
      expiresIn: "-1s",
    });
    const expRes = createMockRes();
    await protect(
      { headers: { authorization: `Bearer ${expiredToken}` } },
      expRes,
      () => {
        nextCalled = true;
      }
    );
    assert.equal(nextCalled, false);
    assert.equal(expRes.statusCode, 401);
    assert.equal(expRes.body.msg, "Token expired");

    const req = { headers: { authorization: `Bearer ${regRes.body.token}` } };
    const okRes = createMockRes();
    await protect(req, okRes, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(req.user.email, "raza@example.com");
    assert.equal(req.user.password, undefined);

    const meRes = createMockRes();
    getMe(req, meRes);
    assert.equal(meRes.statusCode, 200);
    assert.equal(meRes.body.user.email, "raza@example.com");
  });

  test("changePassword verifies currentPassword and updates hash", async () => {
    await userRegister(
      { body: { name: "Raza", email: "raza@example.com", password: "oldpassword" } },
      createMockRes()
    );

    const wrongRes = createMockRes();
    await changePassword(
      {
        user: { _id: "user_1" },
        body: { currentPassword: "nope", newPassword: "newpassword1" },
      },
      wrongRes
    );
    assert.equal(wrongRes.statusCode, 401);

    const okRes = createMockRes();
    await changePassword(
      {
        user: { _id: "user_1" },
        body: { currentPassword: "oldpassword", newPassword: "newpassword1" },
      },
      okRes
    );
    assert.equal(okRes.statusCode, 200);

    const loginRes = createMockRes();
    await userLogin(
      { body: { email: "raza@example.com", password: "newpassword1" } },
      loginRes
    );
    assert.equal(loginRes.statusCode, 200);
    assert.ok(loginRes.body.token);
  });

  test("createRateLimiter blocks requests exceeding max within window", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
    let nextCount = 0;

    limiter({ ip: "127.0.0.1" }, createMockRes(), () => {
      nextCount += 1;
    });
    limiter({ ip: "127.0.0.1" }, createMockRes(), () => {
      nextCount += 1;
    });

    const blockedRes = createMockRes();
    limiter({ ip: "127.0.0.1" }, blockedRes, () => {
      nextCount += 1;
    });

    assert.equal(nextCount, 2);
    assert.equal(blockedRes.statusCode, 429);
    assert.ok(blockedRes.headers["Retry-After"]);
  });

  test("protect reads httpOnly cookie token, userLogout clears cookies, and verifyCsrf validates header", async () => {
    const regRes = createMockRes();
    await userRegister(
      { body: { name: "Raza", email: "raza@example.com", password: "password123" } },
      regRes
    );

    const cookieToken = regRes.cookies.token?.value;
    assert.ok(cookieToken);
    assert.equal(regRes.cookies.token.options.httpOnly, true);
    assert.ok(regRes.cookies.csrf_token?.value);

    const reqWithCookie = { cookies: { token: cookieToken }, headers: {} };
    let nextCalled = false;
    await protect(reqWithCookie, createMockRes(), () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(reqWithCookie.user.email, "raza@example.com");

    const csrfFailRes = createMockRes();
    let csrfNext = false;
    verifyCsrf(
      {
        method: "POST",
        originalUrl: "/api/repos/sync",
        cookies: { token: cookieToken, csrf_token: "abc" },
        headers: { "x-csrf-token": "wrong" },
      },
      csrfFailRes,
      () => {
        csrfNext = true;
      }
    );
    assert.equal(csrfNext, false);
    assert.equal(csrfFailRes.statusCode, 403);

    verifyCsrf(
      {
        method: "POST",
        originalUrl: "/api/repos/sync",
        cookies: { token: cookieToken, csrf_token: "abc" },
        headers: { "x-csrf-token": "abc" },
      },
      createMockRes(),
      () => {
        csrfNext = true;
      }
    );
    assert.equal(csrfNext, true);

    const logoutRes = createMockRes();
    userLogout({}, logoutRes);
    assert.equal(logoutRes.statusCode, 200);
    assert.deepEqual(logoutRes.clearedCookies, ["token", "csrf_token"]);
  });
});
