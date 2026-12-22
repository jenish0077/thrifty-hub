import { configureStore } from '@reduxjs/toolkit';
import productReducer from './slices/productSlice';
import chatReducer from './slices/chatSlice';

export const store = configureStore({
  reducer: {
    products: productReducer,
    chat: chatReducer,
  },
});

export default store;

