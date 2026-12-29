-- Notifications now become transactions directly (POST /api/notifications),
-- and emails only update them: the raw copy isn't needed. Deletes the
-- notifications stored so far.
drop table public.notifications;
