import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';

export const fetchOrders = createAsyncThunk('orders/fetchAll', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/api/orders', { params });
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || err.message);
  }
});

function countPending(list) {
  return list.filter((o) => o.status === 'pending').length;
}

const ordersSlice = createSlice({
  name: 'orders',
  initialState: {
    list: [],
    loading: false,
    pendingCount: 0,
  },
  reducers: {
    upsertOrder(state, { payload }) {
      if (!payload?.id) return;
      const idx = state.list.findIndex((o) => o.id === payload.id);
      if (idx >= 0) state.list[idx] = payload;
      else state.list.unshift(payload);
      state.pendingCount = countPending(state.list);
    },
    removeOrder(state, { payload }) {
      const id = typeof payload === 'object' ? payload?.id : payload;
      state.list = state.list.filter((o) => o.id !== id);
      state.pendingCount = countPending(state.list);
    },
    setOrders(state, { payload }) {
      state.list = payload;
      state.pendingCount = countPending(state.list);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchOrders.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.list = payload;
        state.pendingCount = countPending(payload);
      })
      .addCase(fetchOrders.rejected, (state) => {
        state.loading = false;
      });
  },
});

export const { upsertOrder, removeOrder, setOrders } = ordersSlice.actions;
export default ordersSlice.reducer;
