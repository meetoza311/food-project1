import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';
import { roleNamesOf } from '../utils/userRoles';

export const loginUser = createAsyncThunk('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/api/auth/login', { email, password });
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || err.message);
  }
});

const storedUser = (() => {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null');
    if (!u) return null;
    const names = roleNamesOf(u);
    if (names.length) u.roles = names;
    return u;
  } catch {
    return null;
  }
})();

const initialState = {
  token: localStorage.getItem('token'),
  user: storedUser,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.token = null;
      state.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.token = payload.token;
        const u = { ...payload.user, roles: roleNamesOf(payload.user) };
        state.user = u;
        localStorage.setItem('token', payload.token);
        localStorage.setItem('user', JSON.stringify(u));
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Login failed';
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
