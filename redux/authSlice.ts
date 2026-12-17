import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { api, errorText } from '@/lib/api';
import * as auth from '@/services/authServices';
import { getProfile } from '@/services/userServices';
import type { ApiEnvelope } from '@/types/shared';
import type { UserProfile } from '@/types/user';

type ApiErrors = NonNullable<Awaited<ReturnType<typeof api>>['errors']>;

export interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isBootstrapping: boolean; // true cho tới khi biết người dùng đã đăng nhập hay chưa
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isBootstrapping: true,
  error: null,
};

/** Tạo thunk từ một hàm service; lỗi trả về là danh sách lỗi theo mã của server. */
const thunk = <TArg, TData>(name: string, call: (arg: TArg) => Promise<ApiEnvelope<TData>>) =>
  createAsyncThunk<TData, TArg, { rejectValue: ApiErrors }>(`auth/${name}`, async (arg, { rejectWithValue }) => {
    const res = await call(arg);
    return res.success ? (res.data as TData) : rejectWithValue(res.errors ?? {});
  });

export const fetchUserProfile = thunk<void, UserProfile | null>('fetchUserProfile', getProfile);
export const loginUser = thunk('loginUser', auth.login);
export const registerUser = thunk('registerUser', auth.register);
export const logoutUser = thunk<void, null>('logoutUser', auth.logOut);
export const requestEmailVerificationAction = thunk('requestEmailVerification', auth.requestEmailVerification);
export const verifyEmailAction = thunk('verifyEmail', auth.verifyEmail);
export const requestPasswordResetAction = thunk('requestPasswordReset', auth.requestPasswordReset);
export const resetPasswordAction = thunk('resetPassword', auth.resetPassword);

const all = [
  fetchUserProfile, loginUser, registerUser, logoutUser, requestEmailVerificationAction, verifyEmailAction,
  requestPasswordResetAction, resetPasswordAction,
] as const;

const signIn = (state: AuthState, user: UserProfile | null) => {
  state.user = user;
  state.isAuthenticated = !!user;
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setUser: (state, action: PayloadAction<UserProfile | null>) => signIn(state, action.payload),
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        signIn(state, action.payload);
        state.isBootstrapping = false;
      })
      .addCase(fetchUserProfile.rejected, (state) => {
        state.isBootstrapping = false;
      })
      .addCase(loginUser.fulfilled, (state, action) => signIn(state, action.payload))
      .addCase(registerUser.fulfilled, (state, action) => signIn(state, action.payload.user))
      .addCase(logoutUser.fulfilled, (state) => signIn(state, null))
      .addMatcher((action) => all.some((t) => t.pending.match(action)), (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addMatcher((action) => all.some((t) => t.fulfilled.match(action)), (state) => {
        state.isLoading = false;
      })
      .addMatcher(
        (action): action is PayloadAction<ApiErrors | undefined> => all.some((t) => t.rejected.match(action)),
        (state, action) => {
          state.isLoading = false;
          state.error = errorText({ errors: action.payload });
        },
      );
  },
});

export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;
