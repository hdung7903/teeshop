import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { errorText } from '@/lib/api';
import * as cart from '@/services/cartServices';
import type { AddCartItemRequest, CartItemResponse } from '@/types/cart';

export interface CartItem {
  id: string; // id của dòng trong giỏ
  productVariantId: string;
  productDesignId: string | null;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  size?: string;
  color?: string;
  image?: string;
}

export interface CartState {
  items: CartItem[];
  loading: boolean;
  error: string | null;
}

const initialState: CartState = { items: [], loading: false, error: null };

function toCartItem(row: CartItemResponse): CartItem {
  const option = (name: string) => row.variantOptions.find((o) => o.optionName.toLowerCase() === name)?.optionValue;
  return {
    id: row.cartId,
    productVariantId: row.productVariantId,
    productDesignId: row.productDesignId,
    name: row.productName,
    price: row.unitPrice,
    quantity: row.quantity,
    stock: row.stock,
    size: option('size'),
    color: option('color'),
    image: row.productImageUrl,
  };
}

export const fetchCartItems = createAsyncThunk('cart/fetch', async () => {
  const res = await cart.getCartItems();
  if (!res.success) throw new Error(errorText(res));
  return (res.data ?? []).map(toCartItem);
});

/** Trả về id của dòng trong giỏ, dùng cho nút "mua ngay". */
export const addItemAsync = createAsyncThunk('cart/add', async (item: AddCartItemRequest, { dispatch }) => {
  const id = await cart.addItem(item);
  await dispatch(fetchCartItems());
  return id;
});

export const updateItemQuantityAsync = createAsyncThunk(
  'cart/updateQuantity',
  async ({ cartItemId, quantity }: { cartItemId: string; quantity: number }, { dispatch }) => {
    try {
      await cart.updateQuantity(cartItemId, quantity);
    } finally {
      await dispatch(fetchCartItems());
    }
  },
);

export const deleteItemsAsync = createAsyncThunk('cart/delete', async (cartItemIds: string[]) => {
  await cart.deleteItems(cartItemIds);
  return cartItemIds;
});

const all = [fetchCartItems, addItemAsync, updateItemQuantityAsync, deleteItemsAsync] as const;

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    updateItemQuantity(state, action: PayloadAction<{ cartItemId: string; quantity: number }>) {
      const item = state.items.find((i) => i.id === action.payload.cartItemId);
      if (item) item.quantity = action.payload.quantity;
    },
    clearCart(state) {
      state.items = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCartItems.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(deleteItemsAsync.fulfilled, (state, action) => {
        state.items = state.items.filter((i) => !action.payload.includes(i.id));
      })
      .addMatcher((action) => all.some((t) => t.pending.match(action)), (state) => {
        state.loading = true;
        state.error = null;
      })
      .addMatcher((action) => all.some((t) => t.fulfilled.match(action)), (state) => {
        state.loading = false;
      })
      .addMatcher(
        (action): action is { type: string; error: { message?: string } } => all.some((t) => t.rejected.match(action)),
        (state, action) => {
          state.loading = false;
          state.error = action.error.message ?? null;
        },
      );
  },
});

export const { updateItemQuantity, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
