-- El switch pasa a la iglesia que recibe: "Recibir el cancionero de El Palomar" (la iglesia master).
-- Solo renombra la columna de la migración church_share_songs; todas siguen apagadas.
ALTER TABLE "Church" RENAME COLUMN "shareSongs" TO "receiveSongs";
