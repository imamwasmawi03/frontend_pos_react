import { createApi } from "@reduxjs/toolkit/query/react";
import type { CheckoutDto, CheckoutResponse } from "../../types/dto_checkout";
import { baseQueryWithReauth } from "../refresh/refreshTokenApi";

export const checkoutApi = createApi({
  reducerPath: "checkoutApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Checkout"],
  refetchOnReconnect: true,
  endpoints: (builder) => ({
    // POST /checkout
    checkout: builder.mutation<CheckoutResponse, CheckoutDto>({
      query: (body) => ({
        url: "checkout",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "Checkout", id: "LIST" }],
    }),
  }),
});

export const { useCheckoutMutation } = checkoutApi;