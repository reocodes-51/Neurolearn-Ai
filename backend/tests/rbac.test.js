process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret";

const { describe, it, mock } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const request = require("supertest");

const Student = require("../models/Student");
const app = require("../server");

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });

describe("Backend Auth & RBAC Enforcement", () => {
  it("GET /health returns 200 ok", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
  });

  it("GET /api/students without token returns 401", async () => {
    const res = await request(app).get("/api/students");
    assert.equal(res.status, 401);
  });

  it("GET /api/students as student returns 403", async () => {
    const token = signToken({ id: "stu1", email: "s@test.com", role: "student" });
    const res = await request(app)
      .get("/api/students")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 403);
  });

  it("GET /api/assessments as student returns 403", async () => {
    const token = signToken({ id: "stu1", email: "s@test.com", role: "student" });
    const res = await request(app)
      .get("/api/assessments")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 403);
  });

  it("GET /api/assessments/:studentId for another student returns 403", async () => {
    const token = signToken({ id: "stu1", email: "s@test.com", role: "student" });
    const res = await request(app)
      .get("/api/assessments/other-student-id")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 403);
  });

  it("GET /api/assessments/parent/child as student returns 403", async () => {
    const token = signToken({ id: "stu1", email: "s@test.com", role: "student" });
    const res = await request(app)
      .get("/api/assessments/parent/child")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 403);
  });

  it("GET /api/students as teacher returns 200", async () => {
    const token = signToken({ id: "tch1", email: "t@test.com", role: "teacher" });
    const chain = {
      select: () => ({
        sort: async () => [{ _id: "stu1", name: "Aarav", role: "student" }],
      }),
    };
    const restore = mock.method(Student, "find", () => chain);
    try {
      const res = await request(app)
        .get("/api/students")
        .set("Authorization", `Bearer ${token}`);
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.count, 1);
    } finally {
      restore.mock.restore();
    }
  });
});
