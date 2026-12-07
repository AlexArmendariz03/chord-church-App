-- Último acceso de cada cuenta (al iniciar sesión y al usar la app web), para ver en Usuarios
-- quién entra y quién no. Solo agrega una columna; las cuentas existentes quedan sin fecha.
ALTER TABLE "User" ADD COLUMN "lastSeenAt" TIMESTAMP(3);
