/*
# Protect profile role and account fields

## Overview
Prevents browser clients from inserting or changing profile records directly.
The signup trigger remains the only creation path, and future privileged role
changes must be performed by a server-side administrator workflow.

## Security Changes
- Revoke INSERT, UPDATE, and DELETE privileges on `profiles` from anon and authenticated clients.
- Keep the existing owner-only SELECT policy so each signed-in user can read their own role.
- The `handle_new_user` SECURITY DEFINER trigger continues to create profiles safely.

## Important Notes
1. A user's role can no longer be changed by a crafted browser request.
2. Admin access must be granted through a trusted database/operator action.
*/

REVOKE INSERT, UPDATE, DELETE ON profiles FROM anon, authenticated;