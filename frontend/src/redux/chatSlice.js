import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  messages: [
    {
      role: 'assistant',
      content: 'Hello! I am your AI-First CRM Sales Assistant. Select an HCP from the sidebar and describe our interaction. For example: "Met with Dr. Sarah Jenkins today at her hospital. She was very positive about Cardiox and wants to receive patient starter packages by next Monday."'
    }
  ],
  loading: false,
  sentimentDetected: 'Neutral',
  suggestedTask: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setSentiment: (state, action) => {
      state.sentimentDetected = action.payload;
    },
    setSuggestedTask: (state, action) => {
      state.suggestedTask = action.payload;
    },
    clearChat: (state) => {
      state.messages = [
        {
          role: 'assistant',
          content: 'Chat history cleared. How can I help you log or search today?'
        }
      ];
      state.sentimentDetected = 'Neutral';
      state.suggestedTask = null;
    }
  }
});

export const { 
  setMessages, 
  addMessage, 
  setLoading, 
  setSentiment, 
  setSuggestedTask, 
  clearChat 
} = chatSlice.actions;
export default chatSlice.reducer;
