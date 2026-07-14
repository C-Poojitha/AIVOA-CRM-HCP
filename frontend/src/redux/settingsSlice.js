import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  groqKey: localStorage.getItem('crm_groq_key') || '',
  modelName: localStorage.getItem('crm_model_name') || 'gemma2-9b-it',
  apiBaseUrl: localStorage.getItem('crm_api_base_url') || 'http://127.0.0.1:8000/api',
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setSettings: (state, action) => {
      const { groqKey, modelName, apiBaseUrl } = action.payload;
      if (groqKey !== undefined) {
        state.groqKey = groqKey;
        localStorage.setItem('crm_groq_key', groqKey);
      }
      if (modelName !== undefined) {
        state.modelName = modelName;
        localStorage.setItem('crm_model_name', modelName);
      }
      if (apiBaseUrl !== undefined) {
        state.apiBaseUrl = apiBaseUrl;
        localStorage.setItem('crm_api_base_url', apiBaseUrl);
      }
    },
    clearSettings: (state) => {
      state.groqKey = '';
      state.modelName = 'gemma2-9b-it';
      state.apiBaseUrl = 'http://127.0.0.1:8000/api';
      localStorage.removeItem('crm_groq_key');
      localStorage.removeItem('crm_model_name');
      localStorage.removeItem('crm_api_base_url');
    }
  }
});

export const { setSettings, clearSettings } = settingsSlice.actions;
export default settingsSlice.reducer;
