import { Card, Col, Form, Row, Spinner } from "react-bootstrap";
import ReactApexChart from "react-apexcharts";
import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";

import useHeatmapPoints from "./hooks/useHeatMapPoints";
import useMapCenter from "./hooks/useMapCenter";
import DashboardMap from "./maps/DashboardMap";
import DailyStatsCards from "./DailyStatsCards";
import urgencyService from "../../services/urgencyService";
import { success, errorAlert } from "../../services/alerts";
import "../../layouts/dashboard/default.css";

const MONTH_LABELS = ["Jan", "Fev", "Mar", "Avr", "Mai", "Jun", "Jul", "Aou", "Sep", "Oct", "Nov", "Dec"];
const HEAT_STATUS_OPTIONS = ["ALL", "NEW", "IN_PROGRESS", "SEMI_VALIDATED", "COMPLETED"];
const HEAT_STATUS_COLORS = {
  NEW: "#ef4444",
  IN_PROGRESS: "#3b82f6",
  SEMI_VALIDATED: "#f59e0b",
  COMPLETED: "#22c55e",
};

export default function Dashboard() {
  const dashboard = useOutletContext();
  const { loading, monthly, daily, zones, heatmap } = dashboard;
  const heatPoints = useHeatmapPoints(heatmap);
  const [runningDedup, setRunningDedup] = useState(false);
  const [lastDedupStats, setLastDedupStats] = useState(null);
  const [socketHealth, setSocketHealth] = useState(null);
  const [socketHealthError, setSocketHealthError] = useState(null);
  const [loadingSocketHealth, setLoadingSocketHealth] = useState(false);
  const [heatStatusFilter, setHeatStatusFilter] = useState("ALL");
  const [showHeatLayer, setShowHeatLayer] = useState(true);
  const [showZoneLayer, setShowZoneLayer] = useState(true);
  const [heatRadius, setHeatRadius] = useState(22);
  const [heatMax, setHeatMax] = useState(12);

  const heatStatusStats = useMemo(() => {
    const base = {
      ALL: heatPoints.length,
      NEW: 0,
      IN_PROGRESS: 0,
      SEMI_VALIDATED: 0,
      COMPLETED: 0,
    };
    heatPoints.forEach((point) => {
      const key = String(point?.status || "").toUpperCase();
      if (base[key] !== undefined) base[key] += 1;
    });
    return base;
  }, [heatPoints]);

  const filteredHeatPoints = useMemo(() => {
    if (heatStatusFilter === "ALL") return heatPoints;
    return heatPoints.filter(
      (point) => String(point?.status || "").toUpperCase() === heatStatusFilter
    );
  }, [heatPoints, heatStatusFilter]);
  const mapCenter = useMapCenter(
    filteredHeatPoints.length > 0 ? filteredHeatPoints : heatPoints
  );

  const suggestedHeatMax = useMemo(() => {
    const highest = filteredHeatPoints.reduce((acc, point) => {
      return Math.max(acc, Number(point?.value) || 1);
    }, 1);
    return Math.max(3, Math.ceil(highest));
  }, [filteredHeatPoints]);

  const effectiveHeatMax = Math.max(heatMax, suggestedHeatMax);

  const analytics = useMemo(() => {
    const monthlyTotals = monthly?.months || [];
    const monthlyCompleted = monthly?.completed || [];
    const monthlyInProgress = monthly?.inProgress || [];
    const totalYear = monthlyTotals.reduce((a, b) => a + (b || 0), 0);
    const completedYear = monthlyCompleted.reduce((a, b) => a + (b || 0), 0);
    const inProgressYear = monthlyInProgress.reduce((a, b) => a + (b || 0), 0);
    const completionRate = totalYear > 0 ? Math.round((completedYear / totalYear) * 100) : 0;
    const avgMonthly = Math.round(totalYear / 12);
    const topZone = (zones || []).slice().sort((a, b) => (b.count || 0) - (a.count || 0))[0];

    return {
      totalYear,
      completedYear,
      inProgressYear,
      completionRate,
      avgMonthly,
      topZoneName: topZone?.name || "N/A",
      topZoneCount: topZone?.count || 0,
      heatPointsCount: heatPoints?.length || 0,
      filteredHeatPointsCount: filteredHeatPoints?.length || 0,
    };
  }, [monthly, zones, heatPoints, filteredHeatPoints]);

  const zoneDonutOptions = useMemo(
    () => ({
      labels: (zones || []).map((z) => z.name),
      legend: { position: "bottom" },
      colors: ["#0d6efd", "#20c997", "#ffc107", "#fd7e14", "#dc3545", "#6610f2", "#6f42c1"],
      dataLabels: { enabled: true },
      plotOptions: { pie: { donut: { size: "55%" } } },
      tooltip: { y: { formatter: (v) => `${v} urgences` } },
    }),
    [zones]
  );

  const monthlyBarOptions = useMemo(
    () => ({
      chart: { stacked: true, toolbar: { show: false } },
      xaxis: { categories: MONTH_LABELS },
      legend: { position: "top" },
      colors: ["#0d6efd", "#198754", "#ffc107"],
      plotOptions: { bar: { borderRadius: 4, columnWidth: "55%" } },
      stroke: { width: 1, colors: ["#fff"] },
      tooltip: { shared: true, intersect: false },
    }),
    []
  );

  const dailyLineOptions = useMemo(
    () => ({
      chart: { toolbar: { show: false } },
      stroke: { curve: "smooth", width: 3 },
      markers: { size: 3 },
      xaxis: { categories: daily?.days || [] },
      colors: ["#0d6efd", "#198754"],
      tooltip: { shared: true, intersect: false },
      grid: { borderColor: "#e9ecef" },
    }),
    [daily]
  );

  const zoneBarOptions = useMemo(
    () => ({
      chart: { toolbar: { show: false } },
      plotOptions: { bar: { horizontal: true, borderRadius: 4 } },
      xaxis: { categories: (zones || []).map((z) => z.name) },
      colors: ["#0d6efd"],
      dataLabels: { enabled: false },
    }),
    [zones]
  );

  const runDedupNow = async () => {
    if (!window.confirm("Executer la deduplication maintenant ?")) return;
    setRunningDedup(true);
    try {
      const result = await urgencyService.runDedupNow();
      setLastDedupStats(result?.stats || null);
      success(result?.message || "Deduplication executee.");
      dashboard?.refresh?.();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Echec deduplication.");
    } finally {
      setRunningDedup(false);
    }
  };

  const fetchSocketHealth = async () => {
    setLoadingSocketHealth(true);
    setSocketHealthError(null);
    try {
      const data = await urgencyService.getSocketHealth();
      setSocketHealth(data);
    } catch (err) {
      setSocketHealthError(err?.response?.data?.message || "Socket health indisponible");
    } finally {
      setLoadingSocketHealth(false);
    }
  };

  useEffect(() => {
    fetchSocketHealth();
  }, []);

  return (
    <>
      <Row className="mt-2">
        <Col md={12}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="d-flex justify-content-between align-items-center py-2">
              <div>
                <strong>Maintenance Data</strong>
                <div className="text-muted" style={{ fontSize: 12 }}>
                  Deduplication des urgences par position
                </div>
                <div className="text-muted" style={{ fontSize: 12 }}>
                  Socket health:{" "}
                  {loadingSocketHealth
                    ? "chargement..."
                    : socketHealthError
                    ? socketHealthError
                    : `clients=${socketHealth?.connectedClients ?? 0}, engine=${socketHealth?.engineClients ?? 0}`}
                </div>
              </div>
              <div className="d-flex align-items-center gap-2">
                {lastDedupStats && (
                  <small className="text-muted">
                    scanned={lastDedupStats.scanned}, merged={lastDedupStats.mergedCount}, archived={lastDedupStats.archivedCount}
                  </small>
                )}
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={loadingSocketHealth}
                  onClick={fetchSocketHealth}
                >
                  Refresh Socket
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={runningDedup}
                  onClick={runDedupNow}
                >
                  {runningDedup ? "Dedup en cours..." : "Run Dedup Now"}
                </button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mt-3 g-3">
        <Col md={3}>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body>
              <small className="text-muted">Urgences (annee)</small>
              <h3 className="mb-0">{analytics.totalYear}</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body>
              <small className="text-muted">Taux de cloture</small>
              <h3 className="mb-0 text-success">{analytics.completionRate}%</h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body>
              <small className="text-muted">Zone la plus chargee</small>
              <h5 className="mb-0">{analytics.topZoneName}</h5>
              <small className="text-muted">{analytics.topZoneCount} urgences</small>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body>
              <small className="text-muted">Moyenne mensuelle</small>
              <h3 className="mb-0">{analytics.avgMonthly}</h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mt-3 g-3">
        <Col md={7}>
          <Card className="h-100">
            <Card.Header className="heatmap-header-shell">
              <div className="heatmap-header-top">
                <div>
                  <h4 className="card-title mb-0">Carte thermique des urgences</h4>
                  <small className="text-muted">
                    Filtrez par statut pour un audit visuel plus rapide
                  </small>
                </div>
                <div className="heatmap-controls">
                  <Form.Select
                    size="sm"
                    value={heatStatusFilter}
                    onChange={(e) => setHeatStatusFilter(e.target.value)}
                  >
                    {HEAT_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status} ({heatStatusStats[status]})
                      </option>
                    ))}
                  </Form.Select>
                  <div className="heatmap-range-control">
                    <label htmlFor="heat-radius">Rayon {heatRadius}px</label>
                    <Form.Range
                      id="heat-radius"
                      min={12}
                      max={40}
                      step={1}
                      value={heatRadius}
                      onChange={(e) => setHeatRadius(Number(e.target.value))}
                    />
                  </div>
                  <div className="heatmap-range-control">
                    <label htmlFor="heat-max">
                      Intensite cap {heatMax} (auto min {suggestedHeatMax})
                    </label>
                    <Form.Range
                      id="heat-max"
                      min={3}
                      max={30}
                      step={1}
                      value={heatMax}
                      onChange={(e) => setHeatMax(Number(e.target.value))}
                    />
                  </div>
                </div>
              </div>

              <div className="heatmap-meta-row">
                <Form.Check
                  id="toggle-heat-layer"
                  type="switch"
                  label="Layer Heatmap"
                  checked={showHeatLayer}
                  onChange={(e) => setShowHeatLayer(e.target.checked)}
                />
                <Form.Check
                  id="toggle-zone-layer"
                  type="switch"
                  label="Layer Zones"
                  checked={showZoneLayer}
                  onChange={(e) => setShowZoneLayer(e.target.checked)}
                />
                <span className="heatmap-count-chip">
                  Points visibles: {analytics.filteredHeatPointsCount}/{analytics.heatPointsCount}
                </span>
                <div className="heatmap-status-legend">
                  {Object.entries(HEAT_STATUS_COLORS).map(([status, color]) => (
                    <span key={status} className="heatmap-legend-item">
                      <i style={{ backgroundColor: color }} />
                      {status}
                    </span>
                  ))}
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <Spinner />
              ) : (
                <div className="dashboard-map-wrapper">
                  <DashboardMap
                    zones={zones}
                    heatPoints={filteredHeatPoints}
                    center={mapCenter}
                    showHeat={showHeatLayer}
                    showZones={showZoneLayer}
                    heatRadius={heatRadius}
                    heatBlur={Math.max(8, Math.round(heatRadius * 0.55))}
                    heatMax={effectiveHeatMax}
                  />
                </div>
              )}
              {!loading && filteredHeatPoints.length === 0 && (
                <div className="text-muted small mt-2">
                  Aucun point ne correspond au filtre choisi.
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={5}>
          <Card className="h-100">
            <Card.Header>
              <h4 className="card-title mb-0">Repartition par zone</h4>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <Spinner />
              ) : (
                <ReactApexChart
                  height={420}
                  type="donut"
                  series={(zones || []).map((z) => z.count || 0)}
                  options={zoneDonutOptions}
                />
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <DailyStatsCards daily={daily} />

      <Row className="mt-3 g-3">
        <Col md={7}>
          <Card>
            <Card.Header>
              <h4 className="card-title mb-0">Tendance mensuelle (volume et etat)</h4>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <Spinner />
              ) : (
                <ReactApexChart
                  type="bar"
                  height={320}
                  series={[
                    { name: "Urgences", data: monthly?.months || [] },
                    { name: "Cloturees", data: monthly?.completed || [] },
                    { name: "En cours", data: monthly?.inProgress || [] },
                  ]}
                  options={monthlyBarOptions}
                />
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col md={5}>
          <Card>
            <Card.Header>
              <h4 className="card-title mb-0">Classement des zones</h4>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <Spinner />
              ) : (
                <ReactApexChart
                  type="bar"
                  height={320}
                  series={[{ name: "Urgences", data: (zones || []).map((z) => z.count || 0) }]}
                  options={zoneBarOptions}
                />
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mt-3 g-3">
        <Col md={12}>
          <Card>
            <Card.Header>
              <h4 className="card-title mb-0">Evolution journaliere</h4>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <Spinner />
              ) : (
                <ReactApexChart
                  type="line"
                  height={320}
                  series={[
                    { name: "Total", data: daily?.totals || [] },
                    { name: "Cloturees", data: daily?.completed || [] },
                  ]}
                  options={dailyLineOptions}
                />
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );
}
