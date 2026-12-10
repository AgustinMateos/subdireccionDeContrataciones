-- Custodias de Policía (Prefectura Naval Argentina): tabla y carga inicial
-- desde la planilla "Custodias_Organizado (33).xlsx" (14 servicios).
-- Correr en producción ANTES de subir el código que la usa a master.
-- Se puede correr más de una vez: la tabla y las filas iniciales no se duplican.
CREATE TABLE IF NOT EXISTS "CustodiaPolicia" (
    "id" TEXT NOT NULL,
    "fuerza" TEXT NOT NULL DEFAULT 'PNA',
    "orden" INTEGER NOT NULL DEFAULT 0,
    "beneficiario" TEXT NOT NULL,
    "domicilio" TEXT,
    "responsable" TEXT,
    "franjas" JSONB NOT NULL,
    "personal" TEXT,
    "notas" TEXT,
    "fojas" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustodiaPolicia_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CustodiaPolicia_fuerza_idx" ON "CustodiaPolicia"("fuerza");

INSERT INTO "CustodiaPolicia" ("id", "fuerza", "orden", "beneficiario", "domicilio", "responsable", "franjas", "personal", "notas", "fojas") VALUES
    ('custodia-pna-01', 'PNA', 1, 'Juzgado Nacional Criminal y Correccional Federal N° 2', 'Comodoro Py 2002, CABA - Piso 2°', 'Dr. Sebastián R. Ramos', '[{"horario":"Lunes a viernes: 13:30 a 21:30","modalidad":"Custodia de edificio"},{"horario":"Sábados, domingos y feriados: 08:00 a 20:00","modalidad":"Custodia de persona"}]'::jsonb, 'Juan Leocadio Corales
Guillermo Omar Fernandes', 'Confirmar si es hábiles o corridos', 'fs 11'),
    ('custodia-pna-02', 'PNA', 2, 'Juzgado Federal Criminal y Correccional de Morón N° 1', 'Valentín Gómez 577, Haedo, Prov. Buenos Aires
Tel: 5627-1901', 'Dr. Martín A. Ramos', '[{"horario":"Lunes a domingos: 13:30 a 21:30","modalidad":"Custodia de edificio y persona"}]'::jsonb, 'Cabo 1° Marcelo Nicolás Sosa', NULL, '13'),
    ('custodia-pna-03', 'PNA', 3, 'Cámara Nacional de Apelaciones en lo Criminal y Correccional Federal de la Capital Federal', 'Comodoro Py 2002, CABA
Tel: 4032-7511/7512', 'Dr. Mariano Llorens', '[{"horario":"Lunes a viernes: 13:30 a 21:30 (3 suboficiales de civil)","modalidad":"Custodia de edificio"},{"horario":"Sábados, domingos y feriados: 08:00 a 20:00","modalidad":"Custodia de persona"}]'::jsonb, 'Sergio Alejandro Román
Carlos Alberto Flores
Ayudante de Primera Gustavo Alfredo Adorno', NULL, '15'),
    ('custodia-pna-04', 'PNA', 4, 'Tribunal Oral en lo Criminal Federal N° 2', 'Comodoro Py 2002, Piso 1°, CABA
Tel: 4032-7254/5581', 'Dr. Rodrigo Giménez Uriburu', '[{"horario":"Lunes a viernes: 13:30 a 21:30","modalidad":"Custodia de edificio y persona"},{"horario":"Sábados, domingos y feriados: 08:00 a 20:00","modalidad":""}]'::jsonb, 'Walter Carlos Daniel Castro', 'Hábiles + fin de semana', '17'),
    ('custodia-pna-05', 'PNA', 5, 'Juzgado Nacional en lo Criminal y Correccional Federal N° 4', 'Comodoro Py 2002, Piso 3°, CABA
Tel: 4032-7126', 'Dr. Ariel Oscar Lijo', '[{"horario":"1 Suboficial civil - Lunes a viernes hábiles: 14:00 a 18:00","modalidad":"Custodia de persona y traslado de valores"},{"horario":"1 Suboficial uniformado - Lunes a viernes hábiles (2 módulos) horario discontinuo","modalidad":"Custodia de personas"}]'::jsonb, 'José Antonio Facundo Gamarra
Ayudante de Primera Barrientos Gerardo', NULL, '19'),
    ('custodia-pna-06', 'PNA', 6, 'Tribunal Oral en lo Criminal Federal N° 3', 'Comodoro Py 2002, Piso 7°, CABA
Tel: 4032-7465
Relator Dr. Luciano: 15-2656-4073', 'Dr. Fernando M. Machado Pelloni', '[{"horario":"Lunes a domingo: 13:30 a 01:30 (3 módulos diarios)","modalidad":"Custodia de edificio y persona"}]'::jsonb, 'Paul Omar Faloni', NULL, '21'),
    ('custodia-pna-07', 'PNA', 7, 'Juzgado Nacional en lo Criminal y Correccional Federal N° 5', 'Comodoro Py 2002, 3° Piso, CABA', 'Dra. María Eugenia Capuchetti', '[{"horario":"Lunes a domingo: 13:30 a 01:30 (3 módulos diarios)","modalidad":"Custodia de personas"}]'::jsonb, 'Ayudante de Tercera Maximiliano Bender
Ayudante de Tercera Luis Alejandro Maciel', NULL, '23'),
    ('custodia-pna-08', 'PNA', 8, 'Tribunal Oral en lo Criminal Federal N° 8', 'Comodoro Py 2002, 6° Piso, CABA', 'Dra. Sabrina Namer', '[{"horario":"Lunes a domingo: 08:00 a 20:00 (3 módulos)","modalidad":"Custodia de edificio y persona"}]'::jsonb, 'Cabo 1° Kevin Elías González
Ayudante de Segunda Yanina Yanela Sabalza', NULL, '26'),
    ('custodia-pna-09', 'PNA', 9, 'Tribunal Oral en lo Penal Económico N° 3', 'Comodoro Py 2002, 7° Piso, CABA', 'Dra. Karina Rosario Perili', '[{"horario":"Lunes a domingo: 08:00 a 20:00 (3 módulos por día cada uno) - 2 suboficiales","modalidad":"Custodia de edificio y persona"}]'::jsonb, 'Mario Andrés Zapata
Jorge Mario Parra
José Manuel Rodríguez
Matías Valentín Assali', NULL, '29'),
    ('custodia-pna-10', 'PNA', 10, 'Tribunal Oral en lo Criminal Federal de Mar del Plata', 'Av. Pedro Luro 2455, Mar del Plata', 'Dr. Roberto Fernando Minguillón', '[{"horario":"Lunes a domingo: 08:00 a 20:00 (3 módulos por día)","modalidad":"Custodia personal y traslado de valores"}]'::jsonb, 'Ayudante de Segunda Gustavo Corales
Ayudante de Tercera Cristian Esquivel', NULL, '31'),
    ('custodia-pna-11', 'PNA', 11, 'Tribunal Oral en lo Criminal Federal N° 8', 'Comodoro Py 2002, 6° Piso, CABA', 'Dr. Nicolás Toselli', '[{"horario":"Lunes a domingo: 08:00 a 20:00 (3 módulos)","modalidad":"Custodia de edificio y persona"}]'::jsonb, 'Ayudante de Tercera José Gonzalo Cuellat
Cabo Primero Alberto Campodoni', NULL, '26'),
    ('custodia-pna-12', 'PNA', 12, 'Cámara Nacional de Apelaciones del Trabajo', 'Av. Diagonal Roque Sáenz Peña 760, CABA', 'Seguridad y Prevención', '[{"horario":"Lunes a viernes hábiles: 07:00 a 19:00\n3 suboficiales uniformados (1 fijo ingreso + 2 rondines)","modalidad":"Custodia de edificio"}]'::jsonb, NULL, NULL, '34'),
    ('custodia-pna-13', 'PNA', 13, 'Cámara Nacional de Apelaciones del Trabajo', 'Perón 990, CABA', 'Seguridad y Prevención', '[{"horario":"Lunes a viernes hábiles: 07:00 a 19:00\n3 suboficiales uniformados (1 fijo ingreso + 1 cocheras + 1 rondín)","modalidad":"Custodia de edificio"}]'::jsonb, NULL, NULL, '34'),
    ('custodia-pna-14', 'PNA', 14, 'Cámara Nacional de Apelaciones en lo Criminal y Correccional - Sala I', 'Av. Comodoro Py 2002, 2°, CABA', 'Dr. Pablo Yadarola', '[{"horario":"Lunes a viernes corridos: 13:30 a 21:30","modalidad":"Custodia de personas"},{"horario":"Sábados, domingos y feriados: 08:00 a 20:00","modalidad":""}]'::jsonb, NULL, NULL, '36')
ON CONFLICT ("id") DO NOTHING;
