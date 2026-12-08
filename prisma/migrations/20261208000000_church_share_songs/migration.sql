-- Compartir el cancionero: encendido, las alabanzas de la iglesia se copian a las demás (y a las
-- que se creen después). Las copias son de cada iglesia. Solo agrega una columna, apagada.
ALTER TABLE "Church" ADD COLUMN "shareSongs" BOOLEAN NOT NULL DEFAULT false;
