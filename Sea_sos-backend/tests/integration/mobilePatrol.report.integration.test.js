jest.mock("../../middlewares/AuthMiddleware", () => ({
  authenticate: (req, _res, next) => {
    req.user = {
      _id: req.headers["x-test-user-id"] || "inspector-1",
      role: req.headers["x-test-role"] || "INSPECTOR",
    };
    next();
  },
}));

jest.mock("../../modules/patrol_tracking/patrolTracking.controller", () => ({
  pushPosition: jest.fn((req, res) => res.status(201).json({ ok: true })),
  getMyTrack: jest.fn((req, res) => res.status(200).json({ points: [] })),
  getAuditTrack: jest.fn((req, res) => res.status(200).json({ points: [] })),
}));

jest.mock("../../modules/urgence/urgenceService", () => ({
  submitAssignedReport: jest.fn(),
  updateAssignedStatus: jest.fn(),
  declineAssignedUrgence: jest.fn(),
  getActiveAssignedForInspector: jest.fn(),
}));

process.env.ENABLE_URGENCES_DEDUP_JOB = "false";

const express = require("express");
const request = require("supertest");
const mobilePatrolRouter = require("../../routes/mobilePatrol.routes");
const urgenceService = require("../../modules/urgence/urgenceService");

describe("Mobile patrol report endpoint integration", () => {
  const app = express();
  app.use(express.json());
  app.use("/api/mobile", mobilePatrolRouter);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("accepts inspector report with media and forwards payload", async () => {
    urgenceService.submitAssignedReport.mockResolvedValue({
      _id: "urgence-1",
      status: "SEMI_VALIDATED",
      description: "Rapport ok",
    });

    const response = await request(app)
      .patch("/api/mobile/emergencies/urgence-1/report")
      .set("x-test-role", "INSPECTOR")
      .field("reportNote", "Rapport inspecteur avec preuve media")
      .attach("media", Buffer.from("fake-jpg"), {
        filename: "evidence.jpg",
        contentType: "image/jpeg",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Rapport inspecteur enregistre");
    expect(response.body.emergency?._id).toBe("urgence-1");

    expect(urgenceService.submitAssignedReport).toHaveBeenCalledTimes(1);
    const payload = urgenceService.submitAssignedReport.mock.calls[0][0];
    expect(payload.urgenceId).toBe("urgence-1");
    expect(payload.inspectorUserId).toBe("inspector-1");
    expect(payload.reportNote).toBe("Rapport inspecteur avec preuve media");
    expect(Array.isArray(payload.files)).toBe(true);
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0].originalname).toBe("evidence.jpg");
  });

  it("rejects report submission when role is not INSPECTOR", async () => {
    const response = await request(app)
      .patch("/api/mobile/emergencies/urgence-2/report")
      .set("x-test-role", "ADMIN")
      .field("reportNote", "Tentative admin");

    expect(response.status).toBe(403);
    expect(response.body.message).toBe("Acces reserve aux inspecteurs");
    expect(urgenceService.submitAssignedReport).not.toHaveBeenCalled();
  });

  it("returns 400 when service validation fails", async () => {
    urgenceService.submitAssignedReport.mockRejectedValue(
      new Error("La note de validation inspecteur est obligatoire")
    );

    const response = await request(app)
      .patch("/api/mobile/emergencies/urgence-3/report")
      .set("x-test-role", "INSPECTOR")
      .field("reportNote", "");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("La note de validation inspecteur est obligatoire");
  });
});
