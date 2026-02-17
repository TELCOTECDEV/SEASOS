jest.mock("../../modules/urgence/urgence", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
}));

jest.mock("../../models/Users/user", () => ({
  findOne: jest.fn(),
}));

jest.mock("../../events/urgence.events", () => ({
  create: jest.fn(),
  update: jest.fn(),
  complete: jest.fn(),
}));

jest.mock("../../modules/notification/notification.service", () => ({
  create: jest.fn(),
  updateType: jest.fn(),
}));

jest.mock("../../services/fileService", () => ({
  saveUrgenceFile: jest.fn(),
}));

jest.mock("../../modules/patrol_tracking/patrolTrackPoint.model", () => ({
  find: jest.fn(),
}));

jest.mock("../../modules/position/position", () => ({
  create: jest.fn(),
}));

jest.mock("../../modules/zone/zoneSchema", () => ({
  find: jest.fn(),
}));

jest.mock("../../modules/trip/tripSchema", () => ({
  findById: jest.fn(),
}));

const Urgence = require("../../modules/urgence/urgence");
const User = require("../../models/Users/user");
const UrgenceEvents = require("../../events/urgence.events");
const NotificationService = require("../../modules/notification/notification.service");
const fileService = require("../../services/fileService");
const urgenceService = require("../../modules/urgence/urgenceService");

function makePopulateChain(initial = {}) {
  const chain = { ...initial };
  chain.populate = jest.fn().mockReturnValue(chain);
  return chain;
}

describe("UrgenceService workflow coherence", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    UrgenceEvents.update.mockResolvedValue();
    NotificationService.updateType.mockResolvedValue();
  });

  it("rejects assignInspector when urgence is SEMI_VALIDATED", async () => {
    User.findOne.mockResolvedValue({ _id: "ins-1", role: "INSPECTOR" });
    Urgence.findById.mockResolvedValue({
      _id: "urg-1",
      status: "SEMI_VALIDATED",
      isDeleted: false,
    });

    await expect(
      urgenceService.assignInspector("urg-1", "ins-1")
    ).rejects.toThrow("Affectation impossible: urgence en attente de validation admin");

    expect(Urgence.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it("rejects transition to SEMI_VALIDATED without note", async () => {
    const urgenceDoc = {
      _id: "urg-2",
      status: "IN_PROGRESS",
      description: null,
      save: jest.fn().mockResolvedValue(),
    };

    Urgence.findOne.mockResolvedValue(urgenceDoc);

    await expect(
      urgenceService.updateAssignedStatus({
        urgenceId: "urg-2",
        inspectorUserId: "ins-2",
        status: "SEMI_VALIDATED",
        reportNote: "   ",
      })
    ).rejects.toThrow("La note inspecteur est obligatoire pour SEMI_VALIDATED");

    expect(urgenceDoc.save).not.toHaveBeenCalled();
  });

  it("accepts transition to SEMI_VALIDATED when note is provided", async () => {
    const urgenceDoc = {
      _id: "urg-3",
      status: "IN_PROGRESS",
      description: null,
      save: jest.fn().mockResolvedValue(),
    };

    const populated = makePopulateChain({ _id: "urg-3", status: "SEMI_VALIDATED" });

    Urgence.findOne.mockResolvedValue(urgenceDoc);
    Urgence.findById.mockReturnValue(populated);

    const result = await urgenceService.updateAssignedStatus({
      urgenceId: "urg-3",
      inspectorUserId: "ins-3",
      status: "SEMI_VALIDATED",
      reportNote: "Intervention terminee, equipage stable.",
    });

    expect(result).toBe(populated);
    expect(urgenceDoc.description).toBe("Intervention terminee, equipage stable.");
    expect(urgenceDoc.status).toBe("SEMI_VALIDATED");
    expect(urgenceDoc.save).toHaveBeenCalledTimes(1);
    expect(UrgenceEvents.update).toHaveBeenCalledWith(populated);
    expect(NotificationService.updateType).toHaveBeenCalledWith("urg-3", "UPDATED");
  });

  it("rejects submitAssignedReport when file count exceeds limit", async () => {
    const urgenceDoc = {
      _id: "urg-4",
      status: "IN_PROGRESS",
      attachments: [],
      save: jest.fn().mockResolvedValue(),
    };

    Urgence.findOne.mockResolvedValue(urgenceDoc);

    const files = new Array(6).fill(0).map((_, i) => ({ originalname: `f-${i}.jpg` }));

    await expect(
      urgenceService.submitAssignedReport({
        urgenceId: "urg-4",
        inspectorUserId: "ins-4",
        reportNote: "ok",
        files,
      })
    ).rejects.toThrow("Maximum 5 fichiers par rapport inspecteur");

    expect(fileService.saveUrgenceFile).not.toHaveBeenCalled();
    expect(urgenceDoc.save).not.toHaveBeenCalled();
  });

  it("stores report media and moves urgence to SEMI_VALIDATED", async () => {
    const urgenceDoc = {
      _id: "urg-5",
      status: "IN_PROGRESS",
      attachments: ["existing-1"],
      completedAt: null,
      save: jest.fn().mockResolvedValue(),
    };

    const populated = makePopulateChain({ _id: "urg-5", status: "SEMI_VALIDATED" });

    Urgence.findOne.mockResolvedValue(urgenceDoc);
    Urgence.findById.mockReturnValue(populated);
    fileService.saveUrgenceFile
      .mockResolvedValueOnce({ _id: "new-file-1" })
      .mockResolvedValueOnce({ _id: "new-file-2" });

    const result = await urgenceService.submitAssignedReport({
      urgenceId: "urg-5",
      inspectorUserId: "ins-5",
      reportNote: "Rapport final inspecteur",
      files: [{ originalname: "a.jpg" }, { originalname: "b.mp4" }],
    });

    expect(result).toBe(populated);
    expect(urgenceDoc.status).toBe("SEMI_VALIDATED");
    expect(urgenceDoc.description).toBe("Rapport final inspecteur");
    expect(urgenceDoc.completedAt).toBeInstanceOf(Date);
    expect(urgenceDoc.attachments).toEqual(
      expect.arrayContaining(["existing-1", "new-file-1", "new-file-2"])
    );
    expect(fileService.saveUrgenceFile).toHaveBeenCalledTimes(2);
    expect(UrgenceEvents.update).toHaveBeenCalledWith(populated);
    expect(NotificationService.updateType).toHaveBeenCalledWith("urg-5", "UPDATED");
  });
});
