import axios from '../axios';
import { errorAlert, success } from "./alerts";
import globalConfig from './config';


export const signIn = async (email, password) => {
  try {
    const response = await axios.post(`${globalConfig.BACKEND_URL}/api/auth/login`, 
      { email, password },{withCredentials:true});

    const { role, message, fullname, token } = response.data;
    if (token) {
      localStorage.setItem("token", token);
      sessionStorage.setItem("token", token);
    }
     
    return { fullname, role , message };
  } catch (err) {
   
    const message = err.response?.data?.message || 'Erreur inconnue';
    const fields = err.response?.data?.fields || [];
    const error = new Error(message);
    error.fields = fields;
    throw error; // On lance un vrai objet Error
  }
};

export const submitUser = async (data, operationMode) => {
  const json = {
    fullname: data.fullname,
    email: data.email,
    password: data.password,
    gender: data.gender,
    phone: data.phone,
    address: data.address,
    role: data.role
  };

  try {
      console.log("Payload envoyé :", json);
     const response   =   operationMode === 'create'
        ? await axios.post('/api/users/create', json).then(res => res.data)
        : await axios.patch(`/api/users/update/${data._id}`, json).then(res => res.data);
    return response; // Retourne { message, user } pour le frontend
  } catch (err) {
    // Récupération du message et des champs invalides
    const message = err.response?.data?.message || 'Erreur inconnue';
    const fields = err.response?.data?.fields || [];
    const error = new Error(message);
    error.fields = fields;
    throw error; // On lance un vrai objet Error
  }
};

export const getUsers = async ({
  page = 0,
  size = 10,
  search = "",
  role = "",
  status = "",
} = {}) => {
  const res = await axios.get("/api/users/find-all", {
    params: { page, size, search, role, status },
  });
  return res.data;
};

export const deleteUserAccount = async (userId) => {
  const res = await axios.delete(`/api/users/delete/${userId}`);
  return res.data;
};

export const deactivateUserAccount = async (userId, reason) => {
  const res = await axios.patch(`/api/users/${userId}/deactivate-account`, { reason });
  return res.data;
};

export const reactivateUserAccount = async (userId) => {
  const res = await axios.patch(`/api/users/${userId}/reactivate-account`);
  return res.data;
};

export const resetpwd = (e) => {
  axios.post(globalConfig.BACKEND_URL + '/api/resetpwd/send', {
    email: e.target.email.value
  })
    .then(response => success("We've sent an email, please open your inbox."))
    .catch(err => errorAlert(err.response.data.message))
};

export const changepwd = async (e, token) => {
  const response = await axios.post(globalConfig.BACKEND_URL + '/api/resetpwd', {
    newPassword: e.target.password.value,
    token: token
  });
  return response.data;
};

export const verifyUser = async () => {
  try {
    const response = await axios.post(
      `${globalConfig.BACKEND_URL}/api/auth/verify`,
      {},
      {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem('token')}`,
          
        }
        
      },
      
    );
    
    return response.data;
  } catch (error) {
    
    console.error('Error verifying user:', error);
    throw error;
  }
};
