import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  list: [],
  selectedHcp: null,
  loading: false,
  error: null,
};

const hcpSlice = createSlice({
  name: 'hcp',
  initialState,
  reducers: {
    setHcps: (state, action) => {
      state.list = action.payload;
    },
    setSelectedHcp: (state, action) => {
      state.selectedHcp = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    }
  }
});

export const { setHcps, setSelectedHcp, setLoading, setError } = hcpSlice.actions;
export default hcpSlice.reducer;
