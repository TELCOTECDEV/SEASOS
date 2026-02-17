import React, { useCallback, useEffect, useState } from "react";
import { Row, Col, Button, Form, InputGroup, Alert, Badge } from "react-bootstrap";
import Card from "../../../components/Card";
import {
  getUsers,
  deleteUserAccount,
  deactivateUserAccount,
  reactivateUserAccount,
} from "../../../services/user";
import { errorAlert } from "../../../services/alerts";

const UserForm = React.lazy(() => import("./user-add"));

const initialUser = {
  _id: "",
  fullname: "",
  email: "",
  password: "",
  gender: "",
  address: "",
  phone: 0,
  role: "",
};

const UserList = () => {
  const [show, setShow] = useState(false);
  const [mode, setMode] = useState("create");
  const [userToEdit, setUserToEdit] = useState(initialUser);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  const [filters, setFilters] = useState({
    search: "",
    role: "",
    status: "",
  });

  const [message, setMessage] = useState("");
  const [variant, setVariant] = useState("success");

  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getUsers({
        page,
        size,
        search: filters.search,
        role: filters.role,
        status: filters.status,
      });
      setRows(data?.data || []);
      setTotalPages(data?.totalPages || 1);
    } catch (error) {
      console.error("Error fetching users:", error);
      setRows([]);
      setMessage(error?.response?.data?.message || "Erreur chargement utilisateurs");
      setVariant("danger");
    } finally {
      setLoading(false);
    }
  }, [page, size, filters]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleEdit = (user) => {
    setMode("edit");
    setUserToEdit(user);
    handleShow();
  };

  const handleCreate = () => {
    setMode("create");
    setUserToEdit(initialUser);
    handleShow();
  };

  const handleDelete = async (user) => {
    if (!user?._id) return;
    const ok = window.confirm(`Supprimer le compte ${user.fullname || user.email} ?`);
    if (!ok) return;

    setLoadingAction(true);
    try {
      const res = await deleteUserAccount(user._id);
      setMessage(res?.message || "Utilisateur supprime");
      setVariant("success");
      await refresh();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Suppression impossible");
    } finally {
      setLoadingAction(false);
    }
  };
  const handleDeactivate = async (user) => {
    if (!user?._id) return;
    const reason = window.prompt("Motif de desactivation (obligatoire):", "");
    if (!reason || !reason.trim()) {
      errorAlert("Motif obligatoire");
      return;
    }

    setLoadingAction(true);
    try {
      const res = await deactivateUserAccount(user._id, reason.trim());
      setMessage(res?.message || "Compte desactive");
      setVariant("warning");
      await refresh();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Desactivation impossible");
    } finally {
      setLoadingAction(false);
    }
  };

  const handleReactivate = async (user) => {
    if (!user?._id) return;
    setLoadingAction(true);
    try {
      const res = await reactivateUserAccount(user._id);
      setMessage(res?.message || "Compte reactive");
      setVariant("success");
      await refresh();
    } catch (err) {
      errorAlert(err?.response?.data?.message || "Reactivation impossible");
    } finally {
      setLoadingAction(false);
    }
  };

  const resetFilters = () => {
    setFilters({ search: "", role: "", status: "" });
    setPage(0);
  };

  return (
    <>
      {message && (
        <Alert variant={variant} dismissible onClose={() => setMessage("")} className="mt-2">
          {message}
        </Alert>
      )}

      <Row>
        <Col sm="12">
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h4 className="card-title mb-0">Gestion Utilisateurs</h4>
              <Button variant="primary" onClick={handleCreate} className="btn-icon">
                <span>New User</span>
              </Button>
              <UserForm
                refresh={refresh}
                show={show}
                handleClose={handleClose}
                userToEdit={userToEdit}
                mode={mode}
              />
            </Card.Header>

            <Card.Body className="px-3">
              <Row className="g-2 mb-3">
                <Col md={4}>
                  <InputGroup>
                    <Form.Control
                      type="text"
                      placeholder="Recherche nom/email/CIN"
                      value={filters.search}
                      onChange={(e) => {
                        setPage(0);
                        setFilters((prev) => ({ ...prev, search: e.target.value }));
                      }}
                    />
                  </InputGroup>
                </Col>
                <Col md={3}>
                  <Form.Select
                    value={filters.role}
                    onChange={(e) => {
                      setPage(0);
                      setFilters((prev) => ({ ...prev, role: e.target.value }));
                    }}
                  >
                    <option value="">Tous roles</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="AGENT">AGENT</option>
                    <option value="INSPECTOR">INSPECTOR</option>
                    <option value="OWNER">OWNER</option>
                  </Form.Select>
                </Col>
                <Col md={3}>
                  <Form.Select
                    value={filters.status}
                    onChange={(e) => {
                      setPage(0);
                      setFilters((prev) => ({ ...prev, status: e.target.value }));
                    }}
                  >
                    <option value="">Tous statuts</option>
                    <option value="ACTIVE">Actif</option>
                    <option value="INACTIVE">Inactif</option>
                  </Form.Select>
                </Col>
                <Col md={2}>
                  <Button variant="outline-secondary" className="w-100" onClick={resetFilters}>
                    Reset
                  </Button>
                </Col>
              </Row>

              <div className="table-responsive">
                <table id="user-list-table" className="table table-striped" role="grid">
                  <thead>
                    <tr>
                      <th>Fullname</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Statut</th>
                      <th>Motif</th>
                      <th style={{ minWidth: "270px" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((user, idx) => (
                      <tr key={user._id || idx}>
                        <td>{user.fullname || "-"}</td>
                        <td>{user.email || "-"}</td>
                        <td>{user.phone || "-"}</td>
                        <td>{user.role || "-"}</td>
                        <td>
                          <Badge bg={user.isActive === false ? "danger" : "success"}>
                            {user.isActive === false ? "INACTIVE" : "ACTIVE"}
                          </Badge>
                        </td>
                        <td>{user.disabledReason || "-"}</td>
                        <td>
                          <div className="d-flex gap-2 flex-wrap">
                            <Button size="sm" variant="warning" onClick={() => handleEdit(user)}>
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleDelete(user)}
                              disabled={loadingAction}
                            >
                              Delete
                            </Button>

                            {user.isActive === false ? (
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => handleReactivate(user)}
                                disabled={loadingAction}
                              >
                                Reactiver
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => handleDeactivate(user)}
                                disabled={loadingAction}
                              >
                                Desactiver
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {rows.length === 0 && !loading && (
                      <tr>
                        <td colSpan="7" className="text-center">
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2">
                <Button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                  Precedent
                </Button>
                <span>
                  Page {page + 1} / {totalPages} {loading ? "(chargement...)" : ""}
                </span>
                <div className="d-flex align-items-center gap-2">
                  <Form.Select
                    value={size}
                    onChange={(e) => {
                      setSize(parseInt(e.target.value, 10));
                      setPage(0);
                    }}
                    style={{ width: 120 }}
                  >
                    <option value={5}>5 / page</option>
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                  </Form.Select>
                  <Button
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );
};

export default UserList;



