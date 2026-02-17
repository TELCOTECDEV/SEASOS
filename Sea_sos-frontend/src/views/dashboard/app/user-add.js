import React, { useEffect, useState } from 'react';
import { Image, Form, Button, Modal, FormControl } from 'react-bootstrap';
import avatars6 from '../../../assets/images/avatars/avtar_5.webp';
import { submitUser } from '../../../services/user';
import { success } from 'services/alerts';

const INITIAL_FORM = {
  _id: '',
  fullname: '',
  email: '',
  password: '',
  gender: '',
  address: '',
  phone: '',
  role: ''
};

const UserForm = ({ refresh, handleClose, show, mode, userToEdit }) => {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errorMessage, setErrorMessage] = useState("");
  const [errors, setErrors] = useState({});

  // Réinitialisation du formulaire à l'ouverture ou édition
  useEffect(() => {
    if (userToEdit) setFormData(userToEdit);
    else setFormData(INITIAL_FORM);
    setErrorMessage("");
    setErrors({});
  }, [userToEdit, show]);

const handleChange = (e) => {
  const { name, value } = e.target;
  setFormData(prev => ({
    ...prev,
    [name]: value // simple et fonctionne pour fullname, email, role...
  }));
  setErrors(prev => ({
    ...prev,
    [name]: false
  }));
};


const handleCloseModal = () => {
  setErrorMessage("");
  setErrors({});
  handleClose();
};

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation mot de passe / rpass
   if (mode === 'create' && formData.password !== document.getElementById('rpass').value) {
    setErrors(prev => ({ ...prev, rpass: true }));
    setErrorMessage("Les mots de passe ne correspondent pas.");
    return; }

    try {
      const data = await submitUser(formData, mode);
      success(data.message);
      handleCloseModal();
      refresh();
    }catch (err) {
  const data = err.response?.data;
  setErrorMessage(data?.message || "Erreur inconnue");
  const newErrors = {};
  data?.fields?.forEach(f => newErrors[f] = true);
  setErrors(newErrors);
}

  };

  return (
    <Modal show={show} onHide={handleCloseModal} centered backdrop="static" keyboard={false} size="lg">
      <form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{mode === 'create' ? 'Add New User' : 'Edit User'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {errorMessage && (
            <div style={{
              backgroundColor: "#f8d7da",
              color: "#721c24",
              padding: "10px",
              borderRadius: "5px",
              marginBottom: "15px",
              border: "1px solid #f5c6cb"
            }}>
              <strong>Erreur :</strong> {errorMessage}
            </div>
          )}
          <div className="new-user-info">
            <div className="profile-img-edit position-relative col-md-2 mb-4">
              <Image className="lazyload theme-color-yellow-img profile-pic rounded avatar-100" src={avatars6} alt="profile-pic" />
            </div>
            <div className="row">
              <FormControl type="hidden" name="_id" value={formData._id} readOnly />

              {/* Full Name */}
              <Form.Group className="col-md-6 form-group">
                <Form.Label>Full Name:</Form.Label>
                <Form.Control
                  value={formData.fullname}
                  onChange={handleChange}
                  type="text"
                  name="fullname"
                  placeholder="Full Name"
                  required
                  isInvalid={errors.fullname}
                />
                <Form.Control.Feedback type="invalid">{errors.fullname ? errorMessage : null}</Form.Control.Feedback>
              </Form.Group>

              {/* Address */}
              <Form.Group className="col-md-6 form-group">
                <Form.Label>Address:</Form.Label>
                <Form.Control
                  value={formData.address}
                  onChange={handleChange}
                  type="text"
                  name="address"
                  placeholder="Address"
                  required
                  isInvalid={errors.address}
                />
                <Form.Control.Feedback type="invalid">{errors.address ? errorMessage : null}</Form.Control.Feedback>
              </Form.Group>

              {/* Phone */}
              <Form.Group className="col-md-6 form-group">
                <Form.Label>Mobile Number:</Form.Label>
                <Form.Control
                  value={formData.phone}
                  onChange={handleChange}
                  type="tel"
                  name="phone"
                  placeholder="Mobile Number"
                  required
                  isInvalid={errors.phone}
                />
                <Form.Control.Feedback type="invalid">{errors.phone ? errorMessage : null}</Form.Control.Feedback>
              </Form.Group>

              {/* Gender */}
              <Form.Group className="col-md-6 form-group">
                <Form.Label>Gender:</Form.Label>
                <Form.Control
                  as="select"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                  isInvalid={errors.gender}
                >
                  <option value="">Select gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </Form.Control>
                <Form.Control.Feedback type="invalid">{errors.gender ? errorMessage : null}</Form.Control.Feedback>
              </Form.Group>

              {mode === 'create' && (
                <>
                  <hr />
                  <h5 className="mb-3">Security</h5>

                  {/* Role */}
                  <Form.Group className="col-md-6 form-group">
                    <Form.Label>Role:</Form.Label>
                    <Form.Control as="select" name="role" value={formData.role}
                     onChange={handleChange} required isInvalid={errors.role}>
                      <option value="">Select role</option>
                      <option value="ADMIN">Admin</option>
                      <option value="AGENT">Agent</option>
                      <option value="INSPECTOR">Inspecteur</option>
                    </Form.Control>
                    <Form.Control.Feedback type="invalid">{errors.role ? errorMessage : null}</Form.Control.Feedback>
                  </Form.Group>

                  {/* Email */}
                  <Form.Group className="col-md-6 form-group">
                    <Form.Label>Email:</Form.Label>
                    <Form.Control
                      value={formData.email}
                      onChange={handleChange}
                      type="email"
                      name="email"
                      placeholder="Email"
                      required
                      isInvalid={errors.email}
                    />
                    <Form.Control.Feedback type="invalid">{errors.email ? errorMessage : null}</Form.Control.Feedback>
                  </Form.Group>

                  {/* Password */}
                  <Form.Group className="col-md-6 form-group">
                    <Form.Label>Password:</Form.Label>
                    <Form.Control
                      value={formData.password}
                      onChange={handleChange}
                      type="password"
                      name="password"
                      placeholder="Password"
                      required
                      isInvalid={errors.password}
                    />
                    <Form.Control.Feedback type="invalid">{errors.password ? errorMessage : null}</Form.Control.Feedback>
                  </Form.Group>

                  {/* Repeat Password */}
                  <Form.Group className="col-md-6 form-group">
                    <Form.Label>Repeat Password:</Form.Label>
                    <Form.Control
                      type="password"
                      id="rpass"
                      placeholder="Repeat Password"
                      required
                      isInvalid={errors.rpass}
                    />
                    <Form.Control.Feedback type="invalid">{errors.rpass ? errorMessage : null}</Form.Control.Feedback>
                  </Form.Group>
                </>
              )}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button type="submit" variant="primary">{mode === 'create' ? 'Add New User' : 'Edit User'}</Button>
          <Button type="button" onClick={handleCloseModal} variant="secondary">Close</Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

export default UserForm;
