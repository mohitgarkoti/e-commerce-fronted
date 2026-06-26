import { createSlice } from '@reduxjs/toolkit';

const token = localStorage.getItem('garkoti_token') || null;
const user = localStorage.getItem('garkoti_user')
  ? JSON.parse(localStorage.getItem('garkoti_user'))
  : null;

const initialState = {
  user,
  token,
  isAuthenticated: !!token,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    authSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.token = action.payload.token;
      state.user = action.payload.user;
      localStorage.setItem('garkoti_token', action.payload.token);
      localStorage.setItem('garkoti_user', JSON.stringify(action.payload.user));
    },
    authFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateUserProfile: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem('garkoti_user', JSON.stringify(state.user));
    },
    logoutUser: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;
      localStorage.removeItem('garkoti_token');
      localStorage.removeItem('garkoti_user');
    },
  },
});

export const { authStart, authSuccess, authFailure, updateUserProfile, logoutUser } = authSlice.actions;
export default authSlice.reducer;
