UPDATE auth.users
SET encrypted_password = crypt('QATester2024!', gen_salt('bf')),
    email_confirmed_at = COALESCE(email_confirmed_at, now()),
    updated_at = now()
WHERE email = 'teste.qa@empresa.com';