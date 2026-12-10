
import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { productApi } from "../features/product/productApi";
import { categoryApi } from "../features/category/categoryApi";
import { authApi } from "../features/auth/authApi";
import authReducer, { clearCredentials, setCredentials } from "../features/auth/authSlice";
import { clearSessionHint, markSessionHint } from "../utils/sessionHint";
import { registerApi } from "../features/register/registerApi";
import { passwordResetApi } from "../features/password-reset/passwordResetApi";
import { storeApi } from "../features/store/storeApi";
import { userApi } from "../features/user/userApi"; 
import { employeeApi } from "../features/employee/employeeApi"; 
import { customerApi } from "../features/customer/customerApi"; 
import { debtApi } from "../features/debt/debtApi";
import { stockApi } from "../features/stock/stockApi";
import { posApi } from "../features/pos/posApi";
import { checkoutApi } from "../features/checkout/checkoutApi";
import { orderApi } from "../features/order/oderApi";
import { dashboardApi } from "../features/dashboard/dashboardApi";
import { reportApi } from "../features/report/reportApi";
import { ownerReportApi } from "../features/owner_report/ownerReportApi";
import { subscriptionApi } from "../features/subscribe/subscriptionApi";
import { paymentMethodApi } from "../features/payment_method/paymentMethodApi";
import { storeSettingApi } from "../features/store_setting/storeSettingApi";
import { storeQrisApi } from "../features/store_qris/storeQrisApi";
import { discountApi } from "../features/discount/discountApi";
import { membershipTierApi } from "../features/membership/membershipTierApi";
import { storeExpenseApi } from "../features/expense/storeExpenseApi";
import { attendanceApi } from "../features/attendance/attendanceApi";
import { dailyTaskApi } from "../features/daily_task/dailyTaskApi";
import { stockTransferApi } from "../features/stock_transfer/stockTransferApi";
import { storeProductApi } from "../features/store_product/storeProductApi";
import { cashApi } from "../features/cash/cashApi";
import { returnApi } from "../features/return/returnApi";
import { supplierApi } from "../features/supplier/supplierApi";
import { loyaltyApi } from "../features/loyalty/loyaltyApi";
import { superAdminApi } from "../features/super_admin/superAdminApi";
import { complaintApi } from "../features/complaint/complaintApi";
import { notificationApi } from "../features/notification/notificationApi";
import { landingApi } from "../features/landing/landingApi";
import { whatsappApi } from "../features/whatsapp/whatsappApi";
import { whatsappMessagingApi } from "../features/whatsapp/whatsappMessagingApi";

// Jejak sesi di localStorage disinkronkan dari state auth, sehingga semua
// jalur logout (tombol keluar, token kedaluwarsa, refresh gagal) ikut bersih.
const sessionHintListener = createListenerMiddleware();

sessionHintListener.startListening({
  actionCreator: setCredentials,
  effect: () => markSessionHint(),
});

sessionHintListener.startListening({
  actionCreator: clearCredentials,
  effect: () => clearSessionHint(),
});

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [registerApi.reducerPath]: registerApi.reducer,
    [passwordResetApi.reducerPath]: passwordResetApi.reducer,
    [productApi.reducerPath]: productApi.reducer,
    [categoryApi.reducerPath]: categoryApi.reducer,
    [storeApi.reducerPath]: storeApi.reducer,
    [userApi.reducerPath]: userApi.reducer,
    [employeeApi.reducerPath]: employeeApi.reducer,
    [customerApi.reducerPath]: customerApi.reducer,
    [debtApi.reducerPath]: debtApi.reducer,
    [stockApi.reducerPath]: stockApi.reducer,
    [posApi.reducerPath]: posApi.reducer,
    [checkoutApi.reducerPath]: checkoutApi.reducer,
    [orderApi.reducerPath]: orderApi.reducer,
    [dashboardApi.reducerPath]: dashboardApi.reducer,
    [reportApi.reducerPath]: reportApi.reducer,
  [ownerReportApi.reducerPath]: ownerReportApi.reducer,
    [subscriptionApi.reducerPath]: subscriptionApi.reducer,
    [paymentMethodApi.reducerPath]: paymentMethodApi.reducer,
    [storeSettingApi.reducerPath]: storeSettingApi.reducer,
    [storeQrisApi.reducerPath]: storeQrisApi.reducer,
    [discountApi.reducerPath]: discountApi.reducer,
    [membershipTierApi.reducerPath]: membershipTierApi.reducer,
    [storeExpenseApi.reducerPath]: storeExpenseApi.reducer,
    [attendanceApi.reducerPath]: attendanceApi.reducer,
    [dailyTaskApi.reducerPath]: dailyTaskApi.reducer,
    [stockTransferApi.reducerPath]: stockTransferApi.reducer,
    [storeProductApi.reducerPath]: storeProductApi.reducer,
    [cashApi.reducerPath]: cashApi.reducer,
    [returnApi.reducerPath]: returnApi.reducer,
    [supplierApi.reducerPath]: supplierApi.reducer,
    [loyaltyApi.reducerPath]: loyaltyApi.reducer,
    [superAdminApi.reducerPath]: superAdminApi.reducer,
    [complaintApi.reducerPath]: complaintApi.reducer,
    [notificationApi.reducerPath]: notificationApi.reducer,
    [landingApi.reducerPath]: landingApi.reducer,
    [whatsappApi.reducerPath]: whatsappApi.reducer,
    [whatsappMessagingApi.reducerPath]: whatsappMessagingApi.reducer,
  },

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(sessionHintListener.middleware).concat(
      authApi.middleware,
      registerApi.middleware,
      passwordResetApi.middleware,
      productApi.middleware,
      categoryApi.middleware,
      storeApi.middleware,
      userApi.middleware,
      employeeApi.middleware,
      customerApi.middleware,
      debtApi.middleware,
      stockApi.middleware,
      posApi.middleware,
      checkoutApi.middleware,
      orderApi.middleware,
      dashboardApi.middleware,
      reportApi.middleware,
      ownerReportApi.middleware,
      subscriptionApi.middleware,
      paymentMethodApi.middleware,
      storeSettingApi.middleware,
      storeQrisApi.middleware,
      discountApi.middleware,
      membershipTierApi.middleware,
      storeExpenseApi.middleware,
      attendanceApi.middleware,
      dailyTaskApi.middleware,
      stockTransferApi.middleware,
      storeProductApi.middleware,
      cashApi.middleware,
      returnApi.middleware,
      supplierApi.middleware,
      loyaltyApi.middleware,
      superAdminApi.middleware,
      complaintApi.middleware,
      notificationApi.middleware,
      landingApi.middleware,
      whatsappApi.middleware,
      whatsappMessagingApi.middleware,
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
