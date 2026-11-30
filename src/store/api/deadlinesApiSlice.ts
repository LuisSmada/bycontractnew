import { apiSlice } from "./apiSlice";
import {
  ICalendarFeedCreated,
  ICalendarFeedStatus,
  IDeadlineResponse,
  IDeadlineSummaryResponse,
} from "@/src/types/deadlineLetterTypes";

export const deadlinesApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Échéances ouvertes par défaut, triées par date
    getDeadlines: builder.query<IDeadlineResponse[], void>({
      query: () => "/deadlines",
      providesTags: ["Deadline"],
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
  useGetDeadlineSummaryQuery,
  useGetCalendarFeedQuery,
  useEnableCalendarFeedMutation,
  useDisableCalendarFeedMutation,
} = deadlinesApiSlice;
