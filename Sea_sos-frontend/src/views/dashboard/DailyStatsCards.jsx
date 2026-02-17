import { Card, Col, ProgressBar, Row } from "react-bootstrap";
import "../../layouts/dashboard/default.css";

const getTodayStats = (daily) => {
  if (!daily) return { total: 0, completed: 0, inProgress: 0, completionRate: 0 };

  const today = new Date().getDate();
  const index = daily.days?.indexOf(today);
  if (index === -1 || index === undefined) {
    return { total: 0, completed: 0, inProgress: 0, completionRate: 0 };
  }

  const total = daily.totals?.[index] ?? 0;
  const completed = daily.completed?.[index] ?? 0;
  const inProgress = Math.max(total - completed, 0);
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, inProgress, completionRate };
};

export default function DailyStatsCards({ daily }) {
  if (!daily) return null;

  const { total, completed, inProgress, completionRate } = getTodayStats(daily);

  return (
    <Row className="mt-3 g-3">
      <Col md={3}>
        <Card className="text-center h-100 border-0 shadow-sm">
          <Card.Body>
            <h6 className="text-muted">Aujourd hui</h6>
            <h3 className="text-primary mb-0">{total}</h3>
          </Card.Body>
        </Card>
      </Col>
      <Col md={3}>
        <Card className="text-center h-100 border-0 shadow-sm">
          <Card.Body>
            <h6 className="text-muted">Cloturees</h6>
            <h3 className="text-success mb-0">{completed}</h3>
          </Card.Body>
        </Card>
      </Col>
      <Col md={3}>
        <Card className="text-center h-100 border-0 shadow-sm">
          <Card.Body>
            <h6 className="text-muted">En cours</h6>
            <h3 className="text-warning mb-0">{inProgress}</h3>
          </Card.Body>
        </Card>
      </Col>
      <Col md={3}>
        <Card className="h-100 border-0 shadow-sm">
          <Card.Body>
            <h6 className="text-muted mb-2">Efficacite du jour</h6>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong>{completionRate}%</strong>
              <small className="text-muted">{completed}/{total}</small>
            </div>
            <ProgressBar now={completionRate} />
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
