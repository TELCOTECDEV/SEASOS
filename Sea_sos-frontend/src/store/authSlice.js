import { createSlice } from '@reduxjs/toolkit';
import axios from 'axios';
import  globalConfig  from '../services/config'; 

const initialState = {
  isAuthenticated: false,
  fullname: '',
  role: '',
  authChecked: false, 
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthState(state, action) {
      state.isAuthenticated = action.payload.isAuthenticated;
      state.fullname = action.payload.fullname || '';
      state.role = action.payload.role || '';
      state.authChecked = true;
    },
    clearAuthState(state) {
      state.isAuthenticated = false;
      state.fullname = '';
      state.role = '';
      state.authChecked = true;
    },
  },
});

export const { setAuthState, clearAuthState } = authSlice.actions;

// Action asynchrone pour initialiser l'auth au démarrage
export const initializeAuth = () => async (dispatch) => {
  try {
    // Appel au backend pour vérifier si l'utilisateur est connecté via HTTP-only cookie
    const response = await axios.get(`${globalConfig.BACKEND_URL}/api/auth/check`, 
      {withCredentials: true});

    dispatch(setAuthState({
      isAuthenticated: response.data.isAuthenticated,
      fullname: response.data.fullname,
      role: response.data.role,
      authChecked:response.data.authChecked,
    }));
  } catch (err) {
    dispatch(clearAuthState());
  }
};

export default authSlice.reducer;
