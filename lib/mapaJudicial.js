// Mapa judicial: relevamiento de edificios del Poder Judicial de la Nación
// por cámara (DGIJ, revisión mayo 2019), transcripto del PDF "Mapa
// Judicial". Cada cámara tiene sus localidades y, en cada una, los
// edificios como [N° del mapa, dependencias, dirección].

export const FUENTE_MAPA_JUDICIAL = "Relevamiento de edificios pertenecientes al Poder Judicial de la Nación · Dirección General de Infraestructura Judicial · revisión mayo 2019";

export const MAPA_JUDICIAL = [
  { n: "1", camara: "Cámara Federal de Apelaciones de Posadas", localidades: [
    { nombre: "Eldorado - Misiones", edificios: [
      [1, "Archivo del Juzgado Federal de El dorado", "América 227"],
      [2, "Juzgado Federal de El dorado", "América 234"],
      [3, "Archivo y guarda de efectos secuestrados - Secretaría de Ejecuciones Fiscales del Juzgado Federal de Eldorado", "San Juan 1791 (PB y Piso 1º)"],
      [4, "Sala de Juicio Oral del Tribunal Oral en lo Criminal Federal de Posadas", "San Juan 1794 (Piso 1º)"],
    ] },
    { nombre: "Posadas - Misiones", edificios: [
      [5, "Terreno destinado para futura sede de la Justicia Federal de Posadas (Obra paralizada)", "Av. Centenario S/N° (esq. Av. Sta. Catalina)"],
      [6, "Cámara Federal de Posadas - Juzgados Federales Nº 1 y 2 de Posadas", "Av. Mitre 2358"],
      [7, "Secretaría Electoral de Posadas", "Colón 2516/20/26"],
      [8, "Terreno", "Félix de Azara 2037/67"],
      [9, "Archivo y Secretaría de Ejecución del Tribunal Oral en lo Criminal Federal de Posadas", "Félix de Azara 2080"],
      [10, "Tribunal Oral en lo Criminal Federal de Posadas", "Félix de Azara 2170/4"],
      [11, "Secretaría de DDHH del Tribunal Oral en lo Criminal Federal de Posadas", "Félix de Azara 2180"],
    ] },
    { nombre: "Oberá - Misiones", edificios: [
      [12, "Juzgado Federal de Oberá", "Larrea 974/984"],
    ] },
  ] },
  { n: "2", camara: "Cámara Federal de Apelaciones de Corrientes", localidades: [
    { nombre: "Corrientes - Corrientes", edificios: [
      [1, "Juzgado Federal N° 1 de Corrientes - Secretaría Electoral - Fiscalía y Defensoría ante Juzgado", "25 de Mayo 970/72"],
      [2, "Juzgado Federal Nº 2 de Corrientes", "Belgrano 1326"],
      [3, "Cámara Federal de Corrientes - Tribunal Oral en lo Criminal Federal - Fiscalías y Defensorías ante Tribunal Oral y Cámara", "Carlos Pellegrini 971/99"],
    ] },
    { nombre: "Goya - Corrientes", edificios: [
      [4, "Juzgado Federal de Goya", "Belgrano 942"],
    ] },
    { nombre: "Paso de los Libres - Corrientes", edificios: [
      [5, "Juzgado Federal de Paso de los Libres", "Los 108 837"],
    ] },
  ] },
  { n: "3", camara: "Cámara Federal de Apelaciones de Paraná", localidades: [
    { nombre: "Paraná - Entre Ríos", edificios: [
      [1, "Futura sede Juzgados Federales N° 1 y 2 y Tribunal Oral en lo Criminal Federal de Paraná", "25 de Mayo 233"],
      [2, "Cámara Federal de Paraná - Juzgados Federales N° 1 y 2 de Paraná - Fiscalías y Defensoría ante Juzgados N° 1 y 2 y Cámara", "25 de Mayo 256"],
      [3, "Secretaría Electoral de Paraná - Centro de Cómputos", "Urquiza 840"],
      [4, "Tribunal Oral en lo Criminal Federal de Paraná - Fiscalía ante Tribunal Oral", "Urquiza 868/72"],
    ] },
    { nombre: "Concordia - Entre Ríos", edificios: [
      [5, "Futura sede Juzgado Federal de Concordia", "Roque Sáenz Peña 225"],
    ] },
    { nombre: "Concepción del Uruguay - Entre Ríos", edificios: [
      [6, "Archivo Juzgados Federales de Concepción del Uruguay - Fiscalía y Defensoría ante Juzgados - Futura sede del Juzgado Federal Nº 2 de Concepción del Uruguay", "9 de Julio 810"],
      [7, "Juzgados Federales N° 1 y 2 de Concepción del Uruguay - Tribunal Oral en lo Criminal Federal de Concepción del Uruguay", "Galarza 614"],
    ] },
    { nombre: "Victoria - Entre Ríos", edificios: [
      [8, "Terreno destinado para futura sede del Juzgado Federal de Victoria", "Av. Centenario S/N° (e/ Bv. M. Moreno y M. Román)"],
      [9, "Futura sede del Juzgado Federal de Victoria, sin habilitar", "Sarmiento 631"],
    ] },
  ] },
  { n: "4", camara: "Cámara Federal de Apelaciones de Resistencia", localidades: [
    { nombre: "Formosa - Formosa", edificios: [
      [1, "Juzgados Federales Nº 1 y 2 de Formosa - Secretaría Electoral - Fiscalía ante Juzgado Nº 1 - Defensorías ante Juzgados Nº 1 y 2 y Tribunal Oral", "Bartolomé Mitre 839"],
      [2, "Archivo de los Juzgados Federales Nº 1 y 2 de Formosa y del Tribunal Oral en lo Criminal Federal de Formosa", "Corrientes 834/838"],
      [3, "Tribunal Oral en lo Criminal Federal de Formosa", "Maipú 262"],
    ] },
    { nombre: "Presidencia Roque Sáenz Peña - Chaco", edificios: [
      [1, "Juzgado Federal de Presidencia Roque Sáenz Peña", "Mitre 369"],
    ] },
    { nombre: "Resistencia - Chaco", edificios: [
      [2, "Cámara Federal de Resistencia", "25 de Mayo 454"],
      [3, "Juzgado Federal Nº 1 de Resistencia - Secretaría Electoral", "Cangallo 165"],
      [4, "Tribunal Oral en lo Criminal Federal de Resistencia", "Hipólito Yrigoyen 33 (Pisos 1º y 2º)"],
      [5, "Juzgado Federal N° 2 de Resistencia", "Hipólito Yrigoyen 49"],
      [6, "Futura sede de la Cámara Federal y del Juzgado Federal N° 1 de Resistencia", "Hipólito Yrigoyen 55"],
      [7, "Secretaría de Derechos Humanos (Penal III) del Juzgado Federal de Resistencia", "J. D. Perón 636"],
      [8, "Archivo del Juzgado Federal de Resistencia", "Sargento Cabral 846"],
    ] },
    { nombre: "Reconquista - Santa Fe", edificios: [
      [1, "Juzgado Federal de Reconquista", "Belgrano 1170"],
    ] },
  ] },
  { n: "5", camara: "Cámara Federal de Apelaciones de Rosario", localidades: [
    { nombre: "Rafaela - Santa Fe", edificios: [
      [1, "Juzgado Federal de Rafaela", "Dr. Mariano Moreno 104"],
    ] },
    { nombre: "Santa Fe - Santa Fe", edificios: [
      [2, "Juzgados Federales Nº 1 y 2 de Santa Fe", "9 de Julio 1671/93"],
      [3, "Secretaría Electoral de Santa Fe", "Av. Urquiza 3044/48"],
      [4, "Tribunal Oral en lo Criminal Federal de Santa Fe - Fiscalía y Defensoría ante Tribunal Oral", "Primera Junta 2687"],
      [5, "Secretaría de Ejecuciones Fiscales - Secretaría Electoral de Santa Fe", "San Gerónimo 2024"],
    ] },
    { nombre: "Rosario - Santa Fe", edificios: [
      [6, "Tribunales Orales en lo Criminal Federal Nº 1 y 2 de Rosario (cedieron espacio para el funcionamiento transitorio del TOCF Nº 3) - Juzgados Federales Nº 3 y 4 de Rosario - Unidad de asistencia p/Violación de Derechos Humanos - Fiscalía ante Juzgados Nº 2 y 3 y Tribunal Oral N° 1 - Defensoría ante Juzgados Nº 1 y 2 y Tribunales Orales Nº 1 y 2", "Boulevard Oroño 940"],
      [7, "Destinado a la construcción del edificio sede de la Justicia Federal de Rosario", "Canning S/N° (esq. Av. Alberdi)"],
      [8, "Cámara Federal de Rosario - Fiscalía ante la Cámara - Intendencia", "Entre Ríos 435"],
      [9, "Juzgados Federales Nº 1 y 2 de Rosario", "Entre Ríos 730/36"],
      [10, "Archivo y Oficina Obra Social - Oficina Electoral - Futura sede TOCF Nº 3", "Santa Fe 1020"],
    ] },
    { nombre: "Venado Tuerto - Santa Fe", edificios: [
      [11, "Juzgado Federal de Venado Tuerto", "Chacabuco 743"],
    ] },
    { nombre: "San Nicolás - Buenos Aires", edificios: [
      [1, "Juzgado Federal Nº 2 de San Nicolás", "Ameghino 383"],
      [2, "Juzgado Federal Nº 1 de San Nicolás - Fiscalía y Defensoría ante Juzgados Nº 1 y 2", "Garibaldi 208"],
      [3, "Futura sede del Juzgado Federal Nº 2 de San Nicolás", "Garibaldi 216"],
    ] },
  ] },
  { n: "6", camara: "Cámara Federal de Apelaciones de Córdoba", localidades: [
    { nombre: "La Rioja - La Rioja", edificios: [
      [1, "Tribunal Oral en lo Criminal Federal de La Rioja - Fiscalía y Defensoría ante Tribunal Oral", "Av. Perón 258"],
      [2, "Archivo de la Secretaría Electoral", "Corrientes 324"],
      [3, "Juzgado Federal de La Rioja - Secretaría Electoral - Fiscalía y Defensoría ante Juzgado", "J. V. González 85"],
    ] },
    { nombre: "Córdoba - Córdoba", edificios: [
      [1, "Depósito de vehículos secuestrados y Archivo de la Cámara Federal de Córdoba", "Antonio Sáenz 4836/38"],
      [2, "Tribunal Oral en lo Criminal Federal Nº 2 de Córdoba - Fiscalía y Defensoría ante Tribunal Oral Nº 2", "Av. Hipólito Yrigoyen 670"],
      [3, "Cámara Federal de Córdoba - Tribunal Oral en lo Criminal Federal Nº 1 de Córdoba - Secretaría Electoral - Juzgados Federales Nº 1 a 3 de Córdoba - Fiscalías y Defensorías ante Juzgados Nº 1 a 3, Tribunal Oral Nº 1 y Cámara - Asociación de Magistrados - Escuela Judicial - Alcaidía - Intendencia", "Concepción Arenal 690"],
      [4, "Playa de estacionamiento", "Wenceslao Paunero S/Nº"],
    ] },
    { nombre: "San Francisco - Córdoba", edificios: [
      [5, "Terreno destinado a la construcción de la sede del Juzgado Federal de San Francisco", "Esperanza S/N° (e/ Gob. San Martín y Suipacha)"],
      [6, "Juzgado Federal de San Francisco", "Pasaje Ciudad de Neuquén 2333/45"],
    ] },
    { nombre: "Bell Ville - Córdoba", edificios: [
      [7, "Juzgado Federal de Bell Ville", "Córdoba 246"],
      [8, "Depósito de vehículos secuestrados del Juzgado Federal de Bell Ville", "Rodríguez Peña 251"],
    ] },
    { nombre: "Villa María - Córdoba", edificios: [
      [9, "Juzgado Federal de Villa María", "9 de Julio 39/43"],
    ] },
    { nombre: "Río Cuarto - Córdoba", edificios: [
      [10, "Secretarías Especial y de Ejecuciones Fiscales del Juzgado Federal de Río IV", "Deán Funes 661/63"],
      [11, "Juzgado Federal de Río IV - Defensoría ante Juzgado", "Sobremonte 972"],
      [12, "Terreno destinado a la construcción de la sede del Juzgado Federal de Río IV", "Lote 101 de la Manzana 270"],
    ] },
  ] },
  { n: "7.1", camara: "Cámara Federal de la Seguridad Social", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Cámara de la Seguridad Social: Salas I, II y III - Fiscalías Nº 1 y 2 ante la Cámara - Juzgados del Trabajo Nº 22 y 46 al 67 - Fiscalías del Trabajo Nº 3 y 8 - Intendencia", "Lavalle 1268"],
      [2, "Archivo de la Cámara Federal de la Seguridad Social", "Lavalle 1441 (1º y 2º subsuelo)"],
    ] },
  ] },
  { n: "7.2", camara: "Cámara Federal de Casación Penal", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Juzgados de Ejecución Penal Nº 1 al 5 - Dirección de Control y Asistencia de Ejecución Penal", "Alsina 1418 (planta baja y pisos 1º al 7º)"],
      [2, "Cámara de Casación Penal: Salas I, II, III y IV - Fiscalías de Cámara CCP Nº 1, 2, 3 y 4 - Defensoría de Cámara CCP y Defensoría adjunta - Cámara en lo Criminal y Correccional Fed.: Salas I y II - Fiscalía de Cámara en lo CCF - Juzgados en lo Criminal y Correccional Federal Nº 1 a 12 - Fiscalías en lo CCF Nº 1 a 12 - Defensorías en lo CCF Nº 1 a 3 - Juzgados en lo Criminal y Correccional N° 43 y 44 - Tribunales Orales de Menores Nº 1 a 3 - Asesorías ante los TOM Nº 1 a 3 - Fiscalías ante los TOM Nº 1 a 3 - Defensoría ante los TOM - Tribunales Orales en lo Penal Económico Nº 1, 2 y 3 (TOPE Nº 4 sin habilitar) - Fiscalías ante los TOPE Nº 1, 2 y 3 - Defensorías ante los TOPE Nº 1 y 2 - Tribunales Orales en lo Criminal Federal Nº 1 a 6 y 8 (ex TOC y C Nº 23 CF) - Fiscalías ante los TOCF Nº 1 a 6 - Tribunal Oral en lo Criminal y Correccional Nº 22 de la Capital Federal - Fiscalía ante los TOC Nº 22 - Centro de Cómputos - Comunicaciones Policía Federal - Intendencia - Alcaidía", "Comodoro Py 2002"],
      [3, "Estructura del ex Hospital aeronáutico - Futura sede de dependencias Justicia Penal Ordinaria", "Av. de los Inmigrantes 1905"],
    ] },
  ] },
  { n: "7.3", camara: "Cámara Nacional de Apelaciones en lo Criminal y Correccional", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Juzgados en lo Criminal y Correccional N° 53 y 58 - Alcaidía", "Juncal 941"],
      [2, "Tribunales Orales en lo Criminal y Correccional Nº 11 a 21 de la Capital Federal - Fiscalías ante los TOC Nº 3, 7 a 20 - Fiscalías en lo Correc. Nº 1 a 6, 8 y 11 - Defensorías en lo Correc. Nº 1, 2, 5 y 6 - Juzgados en lo Criminal y Correccional N° 32, 39, 45, 48 y 49 - Alcaidía", "Lavalle 1165/71"],
      [3, "Juzgados en lo Criminal y Correccional Nº 50, 51, 52, 54, 55, 56, 57 y 59 - Fiscalía del B° Saavedra y La Boca - Alcaidía Correccional Lavalle", "Lavalle 1638/40"],
      [4, "Fiscalías en lo Criminal de Instrucción Nº 2 a 5, 7, 8, 10 a 14, 16 a 20, y 25 - Fiscalía de Cámara en lo Criminal y Correccional Nº 1 - Fiscalías ante los TOC Nº 23 a 30 - Tribunales Orales en lo Criminal y Correccional Nº 24 al 30 de la Capital Federal - Archivo General PJN - Alcaidía Penal", "Paraguay 1536"],
      [5, "Cámara Nacional de Casación en lo Criminal y Correccional de la Capital Federal: Salas I, II y III", "Talcahuano 612/624"],
      [6, "Cámara en lo Criminal y Correccional: Salas I, Sala AMIA (integración Sala I - Cámara Federal), IV, V, VI y VII - Fiscalías de Cámara N° 2 y 3 - Fiscalía de Menores Nº 3 - Prosecretaría de Comunicaciones - Intendencia", "Viamonte 1147/55"],
    ] },
  ] },
  { n: "7.4", camara: "Cámara Nacional de Apelaciones en lo Contencioso Administrativo Federal", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Juzgados en lo Contencioso Administrativo Federal Nº 7 y 11 - Fiscalía en lo Contencioso Administrativo Federal Nº 7", "Carlos Pellegrini 675/81/85 - 17 cocheras y Pisos 3°, 4°, 5° y 6°"],
      [2, "Juzgados en lo Contencioso Administrativo Federal Nº 4, 8, 9, 10 y 12 - Juzgados de Ejecuciones Fiscales Tributarias Nº 1 a 6 - Habilitación - Intendencia", "Paraguay 925"],
      [3, "Juzgados en lo Contencioso Administrativo Federal Nº 1, 2, 3, 5 y 6 - Oficinas de Compras y Contrataciones y Auditoría de Farmacia de la OSPJN - Mesa de entradas de Juzgados de Ejecuciones Fiscales Tributarias", "Tucumán 1381"],
    ] },
  ] },
  { n: "7.5", camara: "Cámara Nacional de Apelaciones en lo Civil", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Casa de medio camino, para externados psiquiátricos", "Hidalgo 436"],
      [2, "Juzgados en lo Civil Nº 4, 12, 25, 56, 76, 77, 85, 87, 92, 102 y 106", "Lavalle 1212"],
      [3, "Cámara en lo Civil: Salas A, B, C, D, E, F, G, H, I, J, K, L y M - Fiscalía ante la Cámara - Defensoría de Menores ante la Cámara - Juzgados en lo Civil Nº 8, 9, 10, 23, 26, 82, 83, 84, 86 y 88 - Cocheras CSJN - Intendencia", "Lavalle 1220/36"],
      [4, "Juzgados en lo Civil Nº 2, 5, 7, 21, 28, 29, 38, 81, 93, 104, 108 y 109 - Fiscalías en lo Civil y Comercial Federal Nº 5 y 6", "Talcahuano 482/90"],
      [5, "Juzgados en lo Civil Nº 31, 33, 34, 36, 37, 40, 41, 42, 43, 48, 49, 50, 51, 64, 67, 68, 71 y 72 - Fiscalía en lo Civil y Comercial Nº 4 - Oficina de Prensa del Ministerio Público", "Uruguay 714"],
    ] },
  ] },
  { n: "7.6", camara: "Cámara Nacional de Apelaciones en lo Comercial", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Juzgados en lo Comercial Nº 3, 10, 11, 14, 15, 16, 25 y 26", "Av. Callao 635"],
      [2, "Cámara en lo Comercial: Salas A, B, C, D, E y F - Fiscalía ante la Cámara - Juzgados en lo Comercial Nº 1, 4 a 8 - Intendencia", "Av. Roque Sáenz Peña 1211"],
      [3, "Juzgados en lo Comercial N° 27 a 31", "Montevideo 546/48"],
    ] },
  ] },
  { n: "7.7", camara: "Cámara Nacional de Apelaciones en lo Penal Económico", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Cámara en lo Penal Económico: Salas A y B - Defensorías ante la Cámara Nº 1 y 2 - Juzgados en lo Penal Económico Nº 1 a 8 - Fiscalías en lo Penal Económico Nº 1, 2, 3, 4, 5, 6, 7 y 8 - Juzgados Civiles Nº 1, 6, 13, 15, 16, 17, 18, 27, 30, 32, 35, 39, 44, 45, 46, 47, 52, 53, 54, 55, 57, 58, 59, 60, 61, 62, 63, 65, 66, 69, 70, 73, 74, 75, 78, 79, 80, 90, 91, 94, 96, 97, 98, 99, 100, 101, 103, 107 y 110 - Juzgados en lo Criminal y Correccional Nº 60, 61, 62 y 63 - Fiscalías en lo Correccional Nº 12 y 13 - Archivo General del Poder Judicial de la Nación - Centro de Cómputos - Departamento de Medicina Preventiva y Laboral - Intendencia", "Av. de los Inmigrantes 1950"],
    ] },
  ] },
  { n: "7.8", camara: "Cámara Nacional de Apelaciones del Trabajo", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Juzgados del Trabajo Nº 1 al 13, 15, 16, 17, 19, 20, 21, 24, 25, 28, 29, 32, 33, 36, 37 y 40 - Fiscalías del Trabajo Nº 2, 5 a 7 - Archivo General del PJN", "Av. Roque Sáenz Peña 760"],
      [2, "Cámara del Trabajo: Salas I a VIII - Fiscalía ante la Cámara - Intendencia", "Lavalle 1554"],
      [3, "Juzgados del Trabajo Nº 68, 70, 71, 75, 78, 79 y 80 - Futura sede de 14 Juzgados del Trabajo", "Paraná 520"],
      [4, "Juzgados en lo Penal Económico N° 9, 10 y 11 - Juzgados del Trabajo Nº 18, 41 al 45 - Fiscalías de Instrucción N° 6 y 22 - Fiscalías en lo Correccional Nº 7, 9 y 10", "Sarmiento 1118 (entrepiso, pisos 3, 6, 7 y 8) - Cerrito 268 (Pisos 5, 6 y 7; y 9 cocheras)"],
      [5, "Juzgados del Trabajo Nº 14, 23, 26, 27, 30, 31, 34, 35, 38, 39, 69, 72 a 74, 76 y 77 - Fiscalía del Trabajo N° 4", "Tte. Gral. J. D. Perón 974/90"],
    ] },
  ] },
  { n: "7.9", camara: "Cámara Nacional Electoral", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Cámara Electoral: Sala única - Intendencia", "25 de Mayo 245"],
    ] },
  ] },
  { n: "7.10", camara: "Edificios de la Corte Suprema de Justicia de la Nación", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Cuerpos Peritos Calígrafos, Contadores y Tasadores", "Bartolomé Mitre 718/20"],
      [2, "Terreno", "Combate de los Pozos S/Nº (e/ Av. Garay y Av. Brasil)"],
      [3, "Archivo General del PJN", "Hipólito Yrigoyen 2041/61"],
      [4, "Morgue Judicial - Laboratorio de Análisis Clínicos - Anatomohistocitopatología - Obducciones - Toxicología - Fotografía", "Junín 760"],
      [5, "Oficina de Violencia Doméstica (O.V.D.)", "Lavalle 1250"],
      [6, "Cuerpo Médico Forense - Delegación de la Policía Federal - Dirección General Pericial", "Lavalle 1429"],
      [7, "Obra Social del Poder Judicial de la Nación", "Lavalle 1653"],
      [8, "Archivo de la Obra Social del PJN (primer subsuelo) - Desocupado (2do. Subsuelo, primer y segundo piso)", "Rivadavia 765/67"],
      [9, "Delegación de la D.G.I. ante el PJN - Archivo OSPJN", "Talcahuano 450/52"],
      [10, "Farmacia de la Obra Social del PJN - Fiscalías de Menores N° 4 y 5 - Fiscalía en lo Civil y Comercial N° 1 a 3 - Fiscalía en lo Criminal de Instrucción Nº 41, 42 y 43", "Tucumán 1393/99"],
      [11, "Futura sede de la Obra Social del PJN y de la Farmacia de la O.S.", "Tucumán 1511/23"],
      [12, "Archivos del Archivo General del PJN y de otras dependencias CSJN y CM - Depósito de autos CSJN", "Villarino 2010"],
      [13, "Corte Suprema de Justicia de la Nación - Dirección de Recursos Humanos - Cámara en lo Civil y Comercial Federal: Salas I, II y III - Fiscalía ante las Cámaras Civil y Comercial Federal y Contencioso Administrativo Federal - Cámara en lo Contencioso Administrativo Federal: Salas I, II, III, IV y V - Juzgados en lo Civil Nº 3, 11, 14, 19, 20, 22, 24, 89, 95 y 105 - Tribunales Orales en lo Criminal y Correccional Nº 1 a 5 y 7 a 9 de la Capital Federal - Juzgados en lo Criminal y Correccional Nº 1 a 31, 33 a 38, 40 a 42, 46 y 47 - Juzgado en lo Criminal de Rogatorias - Juzgados de Menores Nº 1 a 7 - Tribunales Orales en lo Criminal Federal Nº 7 y 9 - Secretaría Electoral de la Capital Federal - Archivo General del PJN", "Palacio de Justicia: Talcahuano 550"],
    ] },
  ] },
  { n: "7.11", camara: "Edificios del Consejo de la Magistratura", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Departamento Operativo de la Dirección General de Infraestructura Judicial - Subdirección de Notificaciones y Oficinas de Subastas", "Corrientes 3099"],
      [2, "Defensorías en lo Criminal de Instrucción Nº 1 a 16 - Defensorías de Menores N° 1 a 6 - Defensorías en lo Correccional N° 3, 4 y 7 - Asociación de Magistrados en retiro - Depósito y Oficinas de la Dirección General de Tecnología", "Cerrito 536/44"],
      [3, "Dirección de Seguridad Informática - Centro de Datos del PJN", "Lavalle 1240"],
      [4, "Consejo de la Magistratura: Presidencia del Consejo - Secretaría General, Comisiones, Plenario - Dirección General de Tecnología - Dirección de Mandamientos y Notificaciones - Subdirección de Mandamientos - Juzgados en lo Civil y Comercial Federal N° 1 al 11 - Habilitación del Fuero Civil y Comercial Federal - Secretaría de Auditores Judiciales - Unidad de Consejo Abierto y Participación Ciudadana - Unidad de Derechos Humanos, Género, Trata de personas y Narcotráfico - Unidad de Análisis de Indicadores Económicos y Financieros - Cocheras de la CSJN y CM", "Libertad 731"],
      [5, "Juzgados Fed. de la Seguridad Social Nº 1 al 10 - Juzgados en lo Comercial Nº 2, 9, 12, 13, 17 a 24 - Fiscalías de la Seguridad Social Nº 1 y 2 - Escuela de la Unión de Empleados Judiciales - Intendencia edificio M. T. de Alvear 1840", "Marcelo T. de Alvear 1840"],
      [6, "Consejo de la Magistratura: oficinas Consejeros, Escuela Judicial, Comisión de Reglamentación - Delegación de la Policía Federal - Depósito Dirección General de Tecnología", "Paraná 380/86"],
      [7, "Cámara del Trabajo: Salas IX y X - Fiscalías ante los Tribunales Orales en lo Criminal Nº 1, 2, 4, 5 y 6 - Defensoría de Menores N° 7 - Defensorías ante Tribunales Orales en lo Criminal Nº 2, 4 a 6 y 8 a 10 - Defensorías Adjuntas ante Tribunales Orales en lo Criminal Nº 11 a 19 - Secretaría de Auditores Judiciales de la CSJN - Dirección General de Infraestructura Judicial - Dirección de Control de Asistencia de Ejecución Penal (DCAEP) - Vocalía Consejero Tonelli - Oficina de Matrículas de la CSJN - Intendencia edificios CSJN", "Roque Sáenz Peña 1184/90"],
      [8, "Administración General del PJN - Dirección General de Administración Financiera - Comisión de Preadjudicaciones - Dirección de Recursos Humanos - Secretaría de Asuntos Jurídicos - Dirección de Planificación - Subdirección de despacho - Mesa de entradas de la Administración General - Archivo - Digitalización - Organización y Sistemas - Subintendencia CSJN", "Sarmiento 875/77"],
      [9, "Terreno", "Uruguay 722/28"],
    ] },
  ] },
  { n: "7.12", camara: "Otros", localidades: [
    { nombre: "Capital Federal - Buenos Aires", edificios: [
      [1, "Edificio perteneciente al PJN ocupado por el Ministerio Público Fiscal", "Guido 1577"],
      [2, "Edificio perteneciente al PJN ocupado por la Asociación de Magistrados y Funcionarios", "Lavalle 1332/36"],
      [3, "Edificio perteneciente al PJN ocupado por el Ministerio Público Fiscal", "Tte. Gral. Perón 2455"],
    ] },
  ] },
  { n: "8", camara: "Cámara Federal de Apelaciones de La Plata", localidades: [
    { nombre: "La Plata - Buenos Aires", edificios: [
      [1, "Secretaría Especial ante Juzgado N° 1 de La Plata - Fiscalía Unidad DDHH de La Plata", "Av. 7 943"],
      [2, "Fiscalía y Defensoría ante Juzgado N° 2 de La Plata - Secretaría Electoral (Padrones Partidos Políticos) - Obra Social", "Calle 6 822/24"],
      [3, "Cámara Federal de La Plata - Fiscalía ante la Cámara - Tribunal Oral en lo Criminal y Correccional Federal N° 2 de La Plata - Fiscalías ante los TOCCF N° 1 y 2 - Defensoría ante el TOCCF N° 1 - Juzgado Federal Civil y Comercial y Contencioso Administrativo N° 4 de La Plata - Juzgados Federales en lo Criminal y Correccional N° 1 y 3 de La Plata - Secretaría Electoral - Delegación Regional La Plata de la Escuela Judicial - Alcaidía - Intendencia", "Calle 8 925"],
      [4, "Futura sede de la Secretaría Electoral del Juzgado Federal N° 1 de La Plata - Actual depósito y archivo", "Calle 10 1215"],
      [5, "Secretaría Electoral de La Plata (División Femenina)", "Calle 40 431"],
      [6, "Tribunal Oral en lo Criminal Federal N° 1 de La Plata", "Calle 47 793"],
      [7, "Archivo parcial del Juzgado Federal de La Plata N° 1", "Calle 49 1270"],
      [8, "Juzgado Federal Civil y Comercial y Contencioso Administrativo N° 2 de La Plata", "Calle 54 564/66"],
      [9, "Archivo parcial del Juzgado Federal N° 1 de La Plata", "Calle 71 S/Nº"],
    ] },
    { nombre: "Quilmes - Buenos Aires", edificios: [
      [10, "Juzgado Federal de Quilmes", "Calle 36 3300"],
    ] },
    { nombre: "Lomas de Zamora - Buenos Aires", edificios: [
      [11, "Juzgado Federal Civil y Comercial y Contencioso Administrativo N° 3 de Lomas de Zamora", "Alem 168"],
      [12, "Juzgado Federal Criminal y Correccional N° 1 de Lomas de Zamora - Fiscalía N° 1 ante Juzgados Federales y Defensoría N° 1 ante Juzgados Federales (sector desocupado y cerrado) - Alcaidía", "Alem 180/194"],
      [13, "Juzgado Federal Criminal y Correccional N° 2 de Lomas de Zamora - Alcaidía", "Laprida 662"],
    ] },
    { nombre: "Junín - Buenos Aires", edificios: [
      [14, "Secretaría Penal del Juzgado Federal de Junín", "Bartolomé Mitre 180"],
      [15, "Juzgado Federal de Junín", "Cabrera 222"],
    ] },
  ] },
  { n: "9", camara: "Cámara Federal de Apelaciones de San Martín", localidades: [
    { nombre: "Campana - Buenos Aires", edificios: [
      [1, "Juzgado Federal de Campana", "25 de Mayo 483/97"],
      [2, "Estructura edificio para futura sede del Juzgado Federal de Campana", "San Martín 177"],
    ] },
    { nombre: "Olivos - Buenos Aires", edificios: [
      [3, "Tribunal Oral en lo Criminal Federal N° 2 de San Martín", "Av. Gdor. Marcelino Ugarte 1735"],
      [4, "Archivo Tribunal Oral en lo Criminal Federal N° 2 de San Martín", "Av. Gdor. Marcelino Ugarte 1792"],
      [5, "Secretaría de Ejecución y Archivo del Tribunal Oral en lo Criminal Federal N° 1 de San Martín", "Carlos Villate 2119"],
      [6, "Tribunal Oral en lo Criminal Federal N° 1 de San Martín", "Carlos Villate 2121"],
    ] },
    { nombre: "San Isidro - Buenos Aires", edificios: [
      [7, "Juzgado Federal en lo Criminal y Correccional N° 1 de San Isidro", "3 de Febrero 110"],
      [8, "Archivo del Juzgado Federal en lo Criminal y Correccional N° 1 de San Isidro", "3 de Febrero 118 (Planta Baja)"],
      [9, "Juzgado Federal en lo Criminal y Correccional N° 2 de San Isidro", "Av. General Paz 506"],
    ] },
    { nombre: "Sáenz Peña - Buenos Aires", edificios: [
      [10, "Juzgado Federal de Tres de Febrero", "Av. Roque Sáenz Peña 3525"],
    ] },
    { nombre: "Caseros - Buenos Aires", edificios: [
      [11, "Futura sede del Juzgado Federal de Tres de Febrero", "Av. General J. J. de Urquiza 4968"],
    ] },
    { nombre: "General San Martín - Buenos Aires", edificios: [
      [12, "Sede del Archivo de los Juzgados Federales en lo Civil y Comercial y Contencioso Administrativo N° 1 y 2 de San Martín", "Belgrano 4367"],
      [13, "Juzgado Federal en lo Criminal y Correccional N° 1 de San Martín", "Calle 54 3527"],
      [14, "Sala de Audiencias de los Tribunales Orales en lo Criminal Federal N° 1 a 5 de San Martín", "Calle 58 3734/48"],
      [15, "Tribunal Oral en lo Criminal Federal N° 5 de San Martín - Fiscalía ante Tribunal Oral", "Calle 78 3853"],
      [16, "Tribunal Oral en lo Criminal Federal N° 3 de San Martín", "Calle 83 1912"],
      [17, "Tribunal Oral en lo Criminal Federal N° 3 de San Martín", "Calle 83 1922"],
      [18, "Juzgados Federales en lo Civil y Comercial y Contencioso Administrativo N° 1 y 2 de San Martín", "Calle 85 1770 (P.B., Pisos 1º al 5º)"],
      [19, "Archivo de los Juzgados Federales en lo Civil y Comercial y Contencioso Administrativo N° 1 y 2 de San Martín", "Calle 85 1776"],
      [20, "Juzgado Federal en lo Criminal y Correccional N° 2 de San Martín", "Calle 91 2374/76"],
      [21, "Archivo de los Tribunales Orales en lo Criminal Federal Nº 4 y 5 de San Martín - Depósito Intendencia", "Calle 93 3233"],
      [22, "Cámara Federal de San Martín: Salas I y II - Tribunal Oral en lo Criminal Federal N° 4 de San Martín - Alcaidía - Intendencia", "Calle 99 3053"],
      [23, "Secretaría de Derechos Humanos del Juzgado Federal N° 2 de San Martín", "Pellegrini 121"],
    ] },
    { nombre: "Morón - Buenos Aires", edificios: [
      [24, "Juzgados Federales en lo Criminal y Correccional de Morón N° 1, 2 y 3 de Morón - Subintendencia", "Crisólogo Larralde 673"],
      [25, "Archivo de los Juzgados Federales de Morón", "Gral. Mitre 956/62 (P.B., Unidad 2, 3, 5 y compl. A; P.A.)"],
      [26, "Futura sede Archivo de los Juzgados Federales de Morón", "Intendente Abel Costa 402/42"],
    ] },
    { nombre: "Moreno - Buenos Aires", edificios: [
      [27, "Juzgado Federal de Moreno", "Francisco Piovano 3129"],
    ] },
    { nombre: "Mercedes - Buenos Aires", edificios: [
      [28, "Juzgado Federal de Mercedes - Defensoría ante el Juzgado Federal", "Calle 21 624"],
    ] },
  ] },
  { n: "10", camara: "Cámara Federal de Apelaciones de Mar del Plata", localidades: [
    { nombre: "Azul - Buenos Aires", edificios: [
      [1, "Archivo y Oficina de Mandamientos y Notificaciones de los Juzgados Federales N° 1 y 2 de Azul", "25 de Mayo 495"],
      [2, "Juzgados Federales N° 1 y 2 de Azul - Defensoría ante Juzgado", "Rubén de Paula 468/74"],
    ] },
    { nombre: "Dolores - Buenos Aires", edificios: [
      [3, "Secretaría de Ejecución Tributaria y Previsional, Oficina de Mandamientos y Notificaciones y Archivo del Juzgado Federal de Dolores", "Alem 584"],
      [4, "Juzgado Federal de Dolores", "Buenos Aires 127 (Pisos 1º y 2º)"],
    ] },
    { nombre: "Mar del Plata - Buenos Aires", edificios: [
      [5, "Juzgado Federal Nº 3 de Mar del Plata - Defensoría ante Juzgados Nº 1 a 4", "Bolívar 1052"],
      [6, "Juzgados Federales Nº 2 y 4 de Mar del Plata", "Av. Independencia 2024/32"],
      [7, "Tribunal Oral en lo Criminal Federal de Mar del Plata - Defensoría ante Tribunal Oral", "Av. Luro 2455"],
      [8, "Cámara Federal de Mar del Plata - Defensoría ante Cámara", "Diagonal Pueyrredón 3188"],
      [9, "Juzgado Federal Nº 1 de Mar del Plata", "Viamonte 2128"],
    ] },
    { nombre: "Necochea - Buenos Aires", edificios: [
      [10, "Juzgado Federal de Necochea", "Calle 56 3003"],
    ] },
  ] },
  { n: "11", camara: "Cámara Federal de Apelaciones de Bahía Blanca", localidades: [
    { nombre: "General Pico - La Pampa", edificios: [
      [1, "Futura sede Juzgado Federal de General Pico, sin habilitar", "Calle 18 845 (entre Calles 17 y 19)"],
    ] },
    { nombre: "Santa Rosa - La Pampa", edificios: [
      [2, "Depósito", "Juan B. Justo 154"],
      [3, "Juzgado Federal de Santa Rosa - Secretaría Electoral - Defensoría ante Juzgado", "Av. San Martín Oeste 153"],
      [4, "Tribunal Oral en lo Criminal Federal de La Pampa", "Raúl B. Díaz 1366/68"],
      [5, "Futura sede Tribunal Oral en lo Criminal Federal de La Pampa", "Rivadavia 202"],
    ] },
    { nombre: "Bahía Blanca - Buenos Aires", edificios: [
      [1, "Juzgado Federal Nº 1 de Bahía Blanca - Fiscalía ante Juzgado Nº 1", "Alsina 317"],
      [2, "Juzgado Federal Nº 2 de Bahía Blanca - Fiscalía ante Juzgado Nº 2", "Belgrano 274"],
      [3, "Tribunal Oral en lo Criminal Federal de Bahía Blanca - Fiscalía y Defensoría ante Tribunal Oral", "Chiclana 402"],
      [4, "Secretaría de Derechos Humanos del Juzgado Federal N° 1 de Bahía Blanca", "Lamadrid 62 - Unidades funcionales 15, 16 y 17"],
      [5, "Cámara Federal de Bahía Blanca - Fiscalía ante la Cámara", "Mitre 60/62"],
      [6, "Archivo de los Juzgados Federales Nº 1 y 2 de Bahía Blanca", "Soler 232"],
      [7, "Sala de Audiencias de la Secretaría de DDHH del Tribunal Oral en lo Criminal Federal de Bahía Blanca", "Av. Colón 80"],
    ] },
  ] },
  { n: "12", camara: "Cámara Federal de Apelaciones de Salta", localidades: [
    { nombre: "San Salvador de Jujuy - Jujuy", edificios: [
      [1, "Tribunal Oral en lo Criminal Federal de Jujuy", "Av. Senador Pérez 182"],
      [2, "Juzgado Federal Nº 2 de Jujuy", "Av. Senador Pérez 319/25 (PB local y Piso 1, Deptos. A, B y C)"],
      [3, "Juzgado Federal Nº 1 de Jujuy", "Belgrano 1252"],
      [4, "Secretaría Electoral de Jujuy", "San Martín 1190"],
      [5, "Secretaría Electoral de Jujuy - Centro de Cómputos", "San Martín 1196"],
    ] },
    { nombre: "Tartagal - Salta", edificios: [
      [1, "Juzgado Federal de Tartagal", "Av. General Mosconi 1641 (Piso 3)"],
      [2, "Terreno destinado para futura sede del Juzgado Federal de Tartagal", "Sección G, adyacente a la Ruta 34 y a la Av. Packham S/N°"],
    ] },
    { nombre: "San Ramón de la Nueva Orán - Salta", edificios: [
      [3, "Juzgado Federal de Orán", "López y Planes 402"],
    ] },
    { nombre: "Salta - Salta", edificios: [
      [4, "Cámara Federal de Salta - Tribunal Oral en lo Criminal Federal Nº 1 y Nº 2 de Salta - Juzgados Federales Nº 1 y 2 de Salta - Secretaría Electoral - Centro de Cómputos - Intendencia", "España 354/94"],
      [5, "Tribunal Oral en lo Criminal Federal Nº 2 de Salta", "Gurruchaga 297"],
    ] },
  ] },
  { n: "13", camara: "Cámara Federal de Apelaciones de Tucumán", localidades: [
    { nombre: "San Miguel de Tucumán - Tucumán", edificios: [
      [1, "Tribunal Oral en lo Criminal Federal de Tucumán - Fiscalía y Defensoría ante Tribunal Oral", "Chacabuco 125/31"],
      [2, "Cámara Federal de Tucumán - Juzgados Federales Nº 1 y N° 2 de Tucumán - Secretaría Electoral - Centro de Cómputo - Fiscalías y Defensorías ante Juzgados Nº 1 y 2 y Cámara", "Las Piedras 418"],
    ] },
    { nombre: "Santiago del Estero - Santiago del Estero", edificios: [
      [1, "Tribunal Oral en lo Criminal Federal de Santiago del Estero - Juzgado Federal Nº 1 de Santiago del Estero - Secretaría Electoral - Fiscalía y Defensoría ante Juzgado y Tribunal Oral", "Av. Belgrano Norte 515"],
      [2, "Playa de estacionamiento", "Av. Belgrano S/N° (esq. Bolivia)"],
      [3, "Futura Sede del Juzgado Federal Nº 2 de Santiago del Estero", "Av. Belgrano Norte 210"],
    ] },
    { nombre: "Catamarca - Catamarca", edificios: [
      [1, "Juzgado Federal de Catamarca - Secretaría Electoral - Centro de Cómputos", "República 323"],
      [2, "Tribunal Oral en lo Criminal Federal de Catamarca - Fiscalía y Defensoría ante Tribunal Oral", "Sarmiento 695"],
    ] },
  ] },
  { n: "14", camara: "Cámara Federal de Apelaciones de Mendoza", localidades: [
    { nombre: "San Juan - San Juan", edificios: [
      [1, "Juzgado Federal Nº 1 de San Juan - Secretaría Electoral - Tribunal Oral en lo Criminal Federal de San Juan", "Av. La Rioja Sur 280/84"],
      [2, "Juzgado Federal Nº 2 de San Juan - Defensoría ante Juzgados Nº 1 y 2", "Entre Ríos Sur 282"],
      [3, "Archivo y dos Secretarías de los Juzgados Federales N° 1 y 2 de San Juan", "Mitre 15"],
    ] },
    { nombre: "San Luis - San Luis", edificios: [
      [1, "Tribunal Oral en lo Criminal Federal de San Luis", "Av. Illia 36 (Pisos 2º y 3º)"],
      [2, "Juzgado Federal de San Luis", "Belgrano 1020"],
      [3, "Secretaría Electoral de San Luis - Fiscalía y Defensoría ante Juzgado y Tribunal Oral", "Colón 654/66 (Pisos 1º y 2º)"],
      [4, "Futuro Centro Judicial de San Luis", "Rivadavia S/N° (esq. 25 de Mayo)"],
    ] },
    { nombre: "Villa Mercedes - San Luis", edificios: [
      [5, "Solar - Futura sede del Juzgado Federal de Villa Mercedes, sin habilitar", "Mitre 559"],
    ] },
    { nombre: "Mendoza - Mendoza", edificios: [
      [1, "Cámara Federal de Mendoza - Tribunales Orales en lo Criminal Federal Nº 1 y 2 de Mendoza - Juzgados Nº 1 y 3 de Mendoza - Fiscalías y Defensorías ante Juzgados Nº 1 a 3, Tribunales Orales Nº 1 y 2 y Cámara - Intendencia", "Av. España 483"],
      [2, "Juzgado Federal Nº 2 de Mendoza - Juzgado Federal Nº 4 de Mendoza", "Av. España 955"],
      [3, "Secretaría Electoral de Mendoza", "Av. San Martín 678 (3° y 4° piso)"],
      [4, "Secretaría Previsional de Cámara Federal de Mendoza y Secretaría de DDHH de los TOCF N° 1 y 2", "San Juan 247"],
    ] },
    { nombre: "San Rafael - Mendoza", edificios: [
      [5, "Juzgado Federal de San Rafael - Fiscalía y Defensoría ante Juzgado", "San Lorenzo 89"],
    ] },
  ] },
  { n: "15", camara: "Cámara Federal de Apelaciones de General Roca", localidades: [
    { nombre: "Neuquén - Neuquén", edificios: [
      [1, "Sala de Juicio y Sala de Audiencias del Tribunal Oral en lo Criminal Federal de Neuquén", "Av. Argentina 1637"],
      [2, "Solar", "Belgrano S/N° (esq. H. Yrigoyen)"],
      [3, "Tribunal Oral en lo Criminal Federal de Neuquén", "C. H. Rodríguez 46 (Piso 1º)"],
      [4, "Depósito de urnas y archivo de la Secretaría Electoral de Neuquén", "El Ceibo 441"],
      [5, "Juzgado Federal Nº 2 de Neuquén", "Periodistas Neuquinos 171"],
      [6, "Juzgado Federal Nº 1 de Neuquén - Secretaría Electoral", "Santa Fe 318 (PB - 1º - 2º - 3º)"],
    ] },
    { nombre: "Zapala - Neuquén", edificios: [
      [7, "Juzgado Federal de Zapala - Secretaría Ejecuciones Fiscales, Secretaría Penal, Biblioteca y Archivo del Juzgado Federal de Zapala", "Zeballos 104"],
      [8, "Juzgado Federal de Zapala", "Zeballos 116"],
    ] },
    { nombre: "Viedma - Río Negro", edificios: [
      [1, "Juzgado Federal de Viedma - Secretaría Electoral - Fiscalía y Defensoría ante Juzgado - Vivienda magistrado - Vivienda mayordomo", "San Martín 189"],
    ] },
    { nombre: "General Roca - Río Negro", edificios: [
      [2, "Cámara Federal de General Roca - Tribunal Oral en lo Criminal Federal de General Roca - Juzgado Federal de General Roca", "España 1690"],
    ] },
    { nombre: "S. C. de Bariloche - Río Negro", edificios: [
      [3, "Juzgado Federal de S. C. de Bariloche - Fiscalía ante Juzgado", "San Martín 425"],
    ] },
  ] },
  { n: "16", camara: "Cámara Federal de Apelaciones de Comodoro Rivadavia", localidades: [
    { nombre: "Rawson - Chubut", edificios: [
      [1, "Juzgados Federales de Rawson Nº 1 y 2 - Secretaría Electoral", "9 de Julio S/N° (esq. Rivadavia)"],
    ] },
    { nombre: "Trelew - Chubut", edificios: [
      [2, "Solar", "9 de Julio S/N° (e/ Edison y Rawson)"],
    ] },
    { nombre: "Esquel - Chubut", edificios: [
      [3, "Juzgado Federal de Esquel", "25 de Mayo 505"],
    ] },
    { nombre: "Comodoro Rivadavia - Chubut", edificios: [
      [4, "Cámara Federal de Comodoro Rivadavia - Tribunal Oral en lo Criminal Federal de Comodoro Rivadavia - Juzgado Federal de Comodoro Rivadavia - Fiscalías y Defensorías ante Juzgado, Tribunal Oral y Cámara - Intendencia", "25 de Mayo 401"],
      [5, "Viviendas funcionarios", "Belgrano 932"],
    ] },
    { nombre: "Caleta Olivia - Santa Cruz", edificios: [
      [1, "Juzgado Federal de Caleta Olivia", "Rivadavia 22 - Bloque A"],
    ] },
    { nombre: "Río Gallegos - Santa Cruz", edificios: [
      [2, "Tribunal Oral en lo Criminal Federal de Santa Cruz", "Avda. Kirchner 908 (1° piso)"],
      [3, "Juzgado Federal de Río Gallegos", "Av. San Martín 709/23"],
      [4, "Secretaría Electoral de Río Gallegos", "Carlos Pellegrini 106"],
      [5, "Secretaría Electoral de Santa Cruz", "España 280"],
    ] },
    { nombre: "Río Grande - Tierra del Fuego", edificios: [
      [1, "Juzgado Federal de Río Grande", "Libertad 731"],
      [2, "Fiscalía y Defensoría ante Juzgado Federal de Río Grande", "San Martín 261"],
    ] },
    { nombre: "Ushuaia - Tierra del Fuego", edificios: [
      [3, "Vivienda funcionario Nº 1, 2, 3, 4, 5 y 6", "12 de Octubre Casas Nº 1, 2, 3, 4, 5 y 6. Barrio Judío Viejo"],
      [4, "Juzgado Federal de Ushuaia - Secretaría Electoral", "Goleta Florencia 1686"],
      [5, "Vivienda asignada a la UEJN, delegación Ushuaia", "Fitz Roy 338 Casa Nº 7 Barrio Judío Viejo"],
      [6, "Fiscalía y Defensoría ante Juzgado Federal de Ushuaia", "Av. Maipú 727"],
      [7, "Viviendas funcionarios", "Av. M. Arg., Kayen, Alope y Kuanip. S/Nº Casas 1/5"],
      [8, "Secretaría Electoral de Ushuaia - Depósito de urnas", "Jainen 66"],
      [9, "Edificio desocupado", "Juana Fadul 16"],
      [10, "Tribunal Oral en lo Criminal Federal de Tierra del Fuego, Antártida e Islas del Atlántico Sur", "Rivadavia 130 - Piso 2 y cocheras 3, 5, 6, 8 y 10"],
    ] },
  ] },
];
