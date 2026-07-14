import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  theme: localStorage.getItem('crm_theme') || 'dark',
  activeTab: 'chat', // 'chat' or 'form'
  settingsModalOpen: false,
  currentView: 'log-interaction', // 'dashboard', 'hcp-management', 'log-interaction', 'interactions', 'tasks', 'analytics'
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('crm_theme', state.theme);
    },
    setActiveTab: (state, action) => {
      state.activeTab = action.payload;
    },
    setSettingsModalOpen: (state, action) => {
      state.settingsModalOpen = action.payload;
    },
    setCurrentView: (state, action) => {
      state.currentView = action.payload;
    }
  }
});

export const { toggleTheme, setActiveTab, setSettingsModalOpen, setCurrentView } = uiSlice.actions;
export default uiSlice.reducer;
