import axios from "axios";
import globalConfig from "./config";

const API = `${globalConfig.BACKEND_URL}/api/dashboard`;

export const DashboardService = {
  getMonthlyStats: () => axios.get(`${API}/monthly`),
  getDailyStats: () => axios.get(`${API}/daily`),
  getZoneStats: () => axios.get(`${API}/zones`),
  getHeatmap: () => axios.get(`${API}/heatmap`)
};
export default DashboardService;