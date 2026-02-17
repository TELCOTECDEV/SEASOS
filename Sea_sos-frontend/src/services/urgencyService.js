import apiClient from "../axios";

class UrgencyService
{
  async getAll() {
    const res = await apiClient.get("/api/urgences/all");
    return res.data;
  }

  async assignToInspector(urgenceId, inspectorId) {
    const res = await apiClient.patch(
      `/api/urgences/${urgenceId}/assign-inspector`,
      { inspectorId }
    );
    return res.data;
  }

  async getInspectors() {
    const res = await apiClient.get("/api/users?role=INSPECTOR");
    return res.data;
  }

  async validateAndArchive(urgenceId, adminValidationNote) {
    const res = await apiClient.patch(
      `/api/urgences/${urgenceId}/validate-archive`,
      { adminValidationNote }
    );
    return res.data;
  }

  async runDedupNow() {
    const res = await apiClient.post("/api/urgences/dedup/run-now");
    return res.data;
  }

  async getSocketHealth() {
    const res = await apiClient.get("/api/socket/health");
    return res.data;
  }

  async getPatrolTrack(urgenceId) {
    const res = await apiClient.get(`/api/urgences/${urgenceId}/patrol-track`);
    return res.data;
  }

  async getPendingOwnerApplications() {
    const res = await apiClient.get("/api/auth/owners/pending");
    return res.data;
  }

  async reviewOwnerApplication(userId, decision, note = "") {
    const res = await apiClient.patch(`/api/auth/owners/${userId}/review`, {
      decision,
      note,
    });
    return res.data;
  }

  async getSeaAccessRequests(status = "PENDING") {
    const res = await apiClient.get("/api/boats/sea-access/pending", {
      params: { status },
    });
    return res.data;
  }

  async reviewSeaAccessRequest(boatId, decision, note = "") {
    const res = await apiClient.patch(`/api/boats/sea-access/${boatId}/review`, {
      decision,
      note,
    });
    return res.data;
  }

  async downloadSeaAccessPermitPdf(boatId) {
    const res = await apiClient.get(`/api/boats/owner/${boatId}/sea-access-permit-pdf`, {
      responseType: "blob",
    });
    return res;
  }

  async getOwnerBoatAudit(filters = {}) {
    const { ownerUserId = "", ownerName = "", ownerCin = "" } = filters || {};
    const params = {};
    if (ownerUserId && String(ownerUserId).trim()) {
      params.ownerUserId = String(ownerUserId).trim();
    }
    if (ownerName && String(ownerName).trim()) {
      params.ownerName = String(ownerName).trim();
    }
    if (ownerCin && String(ownerCin).trim()) {
      params.ownerCin = String(ownerCin).trim();
    }
    const res = await apiClient.get("/api/boats/owner/audit", { params });
    return res.data;
  }

  async downloadOwnerBoatAuditPdf(filters = {}) {
    const { ownerUserId = "", ownerName = "", ownerCin = "" } = filters || {};
    const params = {};
    if (ownerUserId && String(ownerUserId).trim()) {
      params.ownerUserId = String(ownerUserId).trim();
    }
    if (ownerName && String(ownerName).trim()) {
      params.ownerName = String(ownerName).trim();
    }
    if (ownerCin && String(ownerCin).trim()) {
      params.ownerCin = String(ownerCin).trim();
    }
    const res = await apiClient.get("/api/boats/owner/audit/pdf", {
      params,
      responseType: "blob",
    });
    return res;
  }

}
const urgencyService = new UrgencyService();
export default urgencyService;
