REVOKE EXECUTE ON FUNCTION public.verify_api_token(text) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_api_token(text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.get_current_shift(uuid, date) FROM PUBLIC, authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_shift(uuid, date) TO service_role;