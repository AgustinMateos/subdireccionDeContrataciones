-- Control de módulos de las custodias (solapa Policía): contrato anual con
-- el valor del módulo de cada mes. Correr en producción ANTES de subir el
-- código que la usa a master. Se puede correr más de una vez.
CREATE TABLE IF NOT EXISTS "ContratoCustodia" (
    "id" TEXT NOT NULL,
    "fuerza" TEXT NOT NULL DEFAULT 'PNA',
    "anio" INTEGER NOT NULL,
    "desde" TEXT NOT NULL,
    "hasta" TEXT NOT NULL,
    "expediente" TEXT,
    "valoresPorMes" JSONB NOT NULL,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContratoCustodia_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ContratoCustodia_fuerza_anio_key" ON "ContratoCustodia"("fuerza", "anio");
