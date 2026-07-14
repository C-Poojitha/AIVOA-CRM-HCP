import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  history: [],
  allInteractions: [], // Stores all interactions across all HCPs
  tasks: [],
  loading: false,
  error: null,
  formDraft: {
    hcp_id: '',
    type: 'In-person',
    date: new Date().toISOString().split('T')[0],
    topics: '',
    detail: '',
    summary: '',
    sentiment: 'Neutral',
    followup_notes: ''
  }
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    setHistory: (state, action) => {
      state.history = action.payload;
    },
    setAllInteractions: (state, action) => {
      state.allInteractions = action.payload;
    },
    addInteraction: (state, action) => {
      state.history.unshift(action.payload);
      state.allInteractions.unshift(action.payload);
    },
    updateInteraction: (state, action) => {
      const index = state.history.findIndex(item => item.id === action.payload.id);
      if (index !== -1) {
        state.history[index] = action.payload;
      }
      const allIndex = state.allInteractions.findIndex(item => item.id === action.payload.id);
      if (allIndex !== -1) {
        state.allInteractions[allIndex] = action.payload;
      }
    },
    deleteInteraction: (state, action) => {
      state.history = state.history.filter(item => item.id !== action.payload);
      state.allInteractions = state.allInteractions.filter(item => item.id !== action.payload);
    },
    setFormDraft: (state, action) => {
      state.formDraft = { ...state.formDraft, ...action.payload };
    },
    clearFormDraft: (state) => {
      state.formDraft = {
        hcp_id: '',
        type: 'In-person',
        date: new Date().toISOString().split('T')[0],
        topics: '',
        detail: '',
        summary: '',
        sentiment: 'Neutral',
        followup_notes: ''
      };
    },
    setTasks: (state, action) => {
      state.tasks = action.payload;
    },
    addTask: (state, action) => {
      state.tasks.push(action.payload);
    },
    updateTask: (state, action) => {
      const index = state.tasks.findIndex(t => t.id === action.payload.id);
      if (index !== -1) {
        state.tasks[index] = action.payload;
      }
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    }
  }
});

export const { 
  setHistory, 
  setAllInteractions,
  addInteraction, 
  updateInteraction, 
  deleteInteraction,
  setFormDraft,
  clearFormDraft,
  setTasks, 
  addTask, 
  updateTask, 
  setLoading, 
  setError 
} = interactionSlice.actions;
export default interactionSlice.reducer;
