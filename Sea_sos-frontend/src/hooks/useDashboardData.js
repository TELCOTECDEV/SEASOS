import { useState, useEffect, useCallback } from 'react';
import DashboardService from '../services/dashboard.service';
import urgencyService from 'services/urgencyService';

export default function useDashboardData() {
  const [state, setState] = useState({
    loading: true,
    monthly: { months: [], completed: [], inProgress: [] },
    daily: { totals: [], completed: [], days: [] },
    zones: [],
    heatmap: [],
    urgences:[]
  });
  const fetchAll = useCallback(async () => {
    try {
      const [monthlyRes, dailyRes, zoneRes, heatmapRes, urgencesRes] = await Promise.all([
        DashboardService.getMonthlyStats(),
        DashboardService.getDailyStats(),
        DashboardService.getZoneStats(),
        DashboardService.getHeatmap(),
        urgencyService.getAll()
      ]);

      setState(prev => ({
        ...prev,
        loading: false,
        monthly: monthlyRes?.data?.data ?? prev.monthly,
        daily: dailyRes?.data?.data ?? prev.daily,
        zones: zoneRes?.data?.data ?? [],
        heatmap: heatmapRes?.data?.data ?? [],
        urgences: (Array.isArray(urgencesRes)
          ? urgencesRes
          : (urgencesRes?.data ?? [])
        ).filter(u => !u?.isDeleted),
      }));
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setState(prev => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const addUrgence = (urgence) => {
    setState(prev => ({
      ...prev,
      urgences: [urgence, ...prev.urgences]
    }));
  };

  const updateUrgence = (urgence) => {
    if (urgence?.isDeleted) {
      setState(prev => ({
        ...prev,
        urgences: prev.urgences.filter(u => u._id !== urgence._id),
      }));
      return;
    }
    setState(prev => ({
      ...prev,
      urgences: prev.urgences.map(u =>
        u._id === urgence._id ? urgence : u
      )
    }));
  };

  const completeUrgence = (urgenceOrId) => {
    const urgence = typeof urgenceOrId === "object" && urgenceOrId !== null
      ? urgenceOrId
      : { _id: urgenceOrId, status: "COMPLETED" };

    if (!urgence?._id) return;

    if (urgence.isDeleted) {
      setState(prev => ({
        ...prev,
        urgences: prev.urgences.filter(u => u._id !== urgence._id),
      }));
      return;
    }

    setState(prev => ({
      ...prev,
      urgences: prev.urgences.map(u =>
        u._id === urgence._id
          ? { ...u, ...urgence, status: urgence.status || "COMPLETED" }
          : u
      )
    }));
  };

  return {
    ...state,
    refresh: fetchAll, addUrgence, updateUrgence, completeUrgence
  };
}
