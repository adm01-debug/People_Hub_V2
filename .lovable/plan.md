
Need to audit all hooks using `supabase.channel()` for unique naming. From current-code I can see useNotifications already uses `useId()`. usePDIList uses `pdi-list-rt-${user.id}` — static, vulnerable to collision. Let me check the others.
