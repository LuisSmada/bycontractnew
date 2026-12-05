import { apiSlice } from "./apiSlice";
import {
  ICalendarFeedCreated,
  ICalendarFeedStatus,
  IDeadlineResponse,
  IDeadlineSummaryResponse,
  IDeadlinesQuery,
  IUpdateDeadlineRequest,
} from "@/src/types/deadlineLetterTypes";

export const deadlinesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Échéances ouvertes par défaut; les ouvertes d'abord par date, puis les clôturées
    getDeadlines: builder.query<IDeadlineResponse[], IDeadlinesQuery | void>({
      query: (params) => ({ url: "/deadlines", params: params ?? undefined }),
      providesTags: ["Deadline"],
    }),
    // Clôture (DONE / DISMISSED avec un résultat), réouverture (OPEN) ou correction
    updateDeadline: builder.mutation<
      IDeadlineResponse,
      { id: string; request: IUpdateDeadlineRequest }
    >({
      query: ({ id, request }) => ({
        url: `/deadlines/${id}`,
        method: "PATCH",
        body: request,
      }),
      invalidatesTags: ["Deadline"],
    }),
    getDeadlineSummary: builder.query<IDeadlineSummaryResponse, void>({
      query: () => "/deadlines/summary",
      providesTags: ["Deadline"],
    }),
    getCalendarFeed: builder.query<ICalendarFeedStatus, void>({
      query: () => "/users/me/calendar-feed",
      providesTags: ["CalendarFeed"],
    }),
    // Crée (ou régénère) le flux: l'ancienne URL cesse de fonctionner.
    // Pas de cache: l'URL n'est renvoyée qu'une fois et ne doit pas être stockée.
    enableCalendarFeed: builder.mutation<ICalendarFeedCreated, void>({
      query: () => ({ url: "/users/me/calendar-feed", method: "POST" }),
      invalidatesTags: ["CalendarFeed"],
    }),
    disableCalendarFeed: builder.mutation<void, void>({
      query: () => ({ url: "/users/me/calendar-feed", method: "DELETE" }),
      invalidatesTags: ["CalendarFeed"],
    }),
  }),
  overrideExisting: true,
});

export const {
  useGetDeadlinesQuery,
  useUpdateDeadlineMutation,
  useGetDeadlineSummaryQuery,
  useGetCalendarFeedQuery,
  useEnableCalendarFeedMutation,
  useDisableCalendarFeedMutation,
} = deadlinesApiSlice;
