import { useState, useEffect } from "react";
import { Modal, Form, Button } from "react-bootstrap";
import { createBoat, updateBoat } from "services/boatServices";

const BoatForm = ({ refresh, handleClose, show, mode, boatToEdit }) => {
  const [formData, setFormData] = useState({
    serialNumber: "",
    name: "",
    owner: {
      name: "",
      email: "",
      cinPassport: "",
      cinNumber: "",
      phoneNumber: ""
    },
    passengerNumber: 1,
    departurePort: "",
    destination: "",
    departureDay: ""
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (boatToEdit) {
      setFormData({
        serialNumber: boatToEdit.serialNumber || "",
        name: boatToEdit.name || "",
        owner: {
          name: boatToEdit.owner?.name || "",
          email: boatToEdit.owner?.email || "",
          cinPassport: boatToEdit.owner?.cinPassport || "",
          cinNumber: boatToEdit.owner?.cinNumber || "",
          phoneNumber: boatToEdit.owner?.phoneNumber || ""
        },
        passengerNumber: boatToEdit.passengerNumber || 0,
        departurePort: boatToEdit.departurePort || "",
        destination: boatToEdit.destination || "",
        departureDay: boatToEdit.departureDay
          ? boatToEdit.departureDay.slice(0, 10)
          : ""
      });
    }
  }, [boatToEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name.startsWith("owner.")) {
      const key = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        owner: { ...prev.owner, [key]: value }
      }));
      setErrors((prev) => ({ ...prev, [key]: false }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: false }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setErrors({});

    try {
      const payload = { ...formData, passengerNumber: Number(formData.passengerNumber) };
      if (mode === "create") {
        console.log("Creating boat with payload:", payload);
        await createBoat(payload);
      } else {
        console.log("Updating boat with payload:", payload);
        await updateBoat(boatToEdit._id, payload);
      }
      handleClose();
      refresh();
    } catch (err) {
      const msg = err.response?.data?.message || "Erreur inconnue";
      setErrorMessage(msg);

      const newErrors = {};

      if (err.response?.data?.fields) {
        // Si le backend renvoie les champs concernés
        err.response.data.fields.forEach(field => {
          newErrors[field] = true;
        });
      } else {
        // Sinon on détecte depuis le message texte
        const possibleFields = [
          "serialNumber", "name",
          "email", "cinPassport", "cinNumber", "phoneNumber",
          "passengerNumber", "departurePort", "destination", "departureDay"
        ];

        possibleFields.forEach(field => {
          if (msg.includes(field)) newErrors[field] = true;
        });
      }

      setErrors(newErrors);
    }
  };

  // Fonction pour afficher le message d'erreur sous le champ
  const getFieldError = (field) => {
    if (!errors[field]) return null;
    return (
      <Form.Control.Feedback type="invalid">
        {errorMessage && errorMessage.includes(field)
          ? errorMessage
          : "Champ invalide"}
      </Form.Control.Feedback>
    );
  };

  return (
    <Modal show={show} onHide={handleClose} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>{mode === "create" ? "Add New Boat" : "Edit Boat"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {/* Bannière rouge */}
        {errorMessage && (
          <div
            style={{
              backgroundColor: "#f8d7da",
              color: "#721c24",
              padding: "10px",
              borderRadius: "5px",
              marginBottom: "15px",
              border: "1px solid #f5c6cb"
            }}
          >
            <strong>Erreur :</strong> {errorMessage}
          </div>
        )}

        <Form onSubmit={handleSubmit}>
          <Form.Group className="mb-3">
            <Form.Label htmlFor="serialNumber">Serial Number</Form.Label>
            <Form.Control
              title="serialNumber must be alphanumeric and 8 characters long"
              type="text"
              name="serialNumber"
              value={formData.serialNumber}
              onChange={handleChange}
              required
              isInvalid={errors.serialNumber}
            />
            {getFieldError("serialNumber")}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label htmlFor="name">Boat Name</Form.Label>
            <Form.Control
              title="name must be 3-50 characters long and contain only letters and spaces"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              isInvalid={errors.name}
            />
            {getFieldError("name")}
          </Form.Group>

          {/* Owner Fields */}
          {["name", "email", "cinPassport", "cinNumber", "phoneNumber"].map((field) => (
            <Form.Group className="mb-3" key={field}>
              <Form.Label>Owner {field.charAt(0).toUpperCase() + field.slice(1)}</Form.Label>
              <Form.Control
                type={field === "email" ? "email" : "text"}
                name={`owner.${field}`}
                value={formData.owner[field]}
                onChange={handleChange}
                required
                isInvalid={errors[field]}
              />
              {getFieldError(field)}
            </Form.Group>
          ))}

          <Form.Group className="mb-3">
            <Form.Label  htmlFor="passengerNumber">Passenger Number</Form.Label>
            <Form.Control
              type="number"
              name="passengerNumber"
              value={formData.passengerNumber}
              onChange={handleChange}
              required
              isInvalid={errors.passengerNumber}
            />
            {getFieldError("passengerNumber")}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label htmlFor="departurePort">Departure Port</Form.Label>
            <Form.Control
              type="text"
              name="departurePort"
              value={formData.departurePort}
              onChange={handleChange}
              required
              isInvalid={errors.departurePort}
            />
            {getFieldError("departurePort")}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label htmlFor="destination">Destination</Form.Label>
            <Form.Control
              type="text"
              name="destination"
              value={formData.destination}
              onChange={handleChange}
              required
              isInvalid={errors.destination}
            />
            {getFieldError("destination")}
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label htmlFor="departureDay">Departure Day</Form.Label>
            <Form.Control
              type="date"
              name="departureDay"
              value={formData.departureDay}
              onChange={handleChange}
              required
              isInvalid={errors.departureDay}
            />
            {getFieldError("departureDay")}
          </Form.Group>

          <Button variant="primary" type="submit">
            {mode === "create" ? "Create" : "Update"}
          </Button>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default BoatForm;

