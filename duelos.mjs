// Banco de DUELOS para el reel «NO LO CONFUNDAS» (domingo, tipo `reel_duelo`).
//
// Cada entrada enfrenta dos conceptos que los opositores a Policía Nacional (Escala
// Básica) confunden. REGLA DE ORO: cero errores jurídicos y cero datos inventados. Cada
// clave (máx. 60 caracteres, concreta: plazo, órgano, artículo, efecto) está respaldada por
// texto REAL de la base de BluCop; los ids de las filas que la respaldan van en `fuentes`
// ('flashcards:<uuid>' o 'resumenes:<uuid>'), para poder auditar cada duelo.
//
// Formato:
//   { id, tema, a:{ nombre, sub?, voz?, claves:[3] }, b:{ ... }, norma,
//     quiz:{ frase, respuesta:'a'|'b' }, fuentes:[...] }
//   - nombre: ≤26 caracteres (se pinta grande). sub: línea pequeña bajo el nombre (opcional).
//   - voz: cómo lo lee la voz si el nombre pintado es una sigla o un abreviado (opcional).
//   - quiz.frase: definición/situación que encaja SOLO con uno de los dos.
//   - Al añadir un duelo: comprobar las claves contra la base y anotar los ids en `fuentes`.
//   - Cargos con la denominación vigente (Subdelegado del Gobierno, Secretario de Estado de Seguridad).
export const DUELOS = [
  { id: 'detencion-vs-identificacion', tema: 21,
    a: { nombre: 'Detención', claves: [
      'Máximo 72 horas: libertad o puesta a disposición judicial',
      'Se informa de inmediato de derechos y razones, con abogado',
      'Solo en los casos y forma que prescriba la ley'] },
    b: { nombre: 'Identificación policial', claves: [
      'Solo si no puedes identificarte o te niegas',
      'Lo estrictamente necesario: nunca más de seis horas',
      'Se anota en el libro-registro y se da un volante'] },
    norma: 'Art. 17 CE · Art. 16 LO 4/2015 · Arts. 489 ss. LECrim',
    quiz: { frase: 'Privación de libertad de hasta 72 horas para esclarecer hechos', respuesta: 'a' },
    fuentes: ['flashcards:22fcd1bd-8030-428e-be73-ed373eef0933','flashcards:bcd905a6-65b9-45e0-9f7e-15c64dbd741a','flashcards:d147f274-95d6-4914-b7de-074430950c3b','flashcards:b065ab45-e07b-40fd-a582-be583d54cebe','flashcards:e76be38c-7f84-4617-a22c-e56a022a5ea7','flashcards:1b61eb45-f810-4c07-9177-96296624c170'] },

  { id: 'devolucion-vs-expulsion', tema: 11,
    a: { nombre: 'Devolución', claves: [
      'No hace falta expediente de expulsión',
      'Entrada ilegal o quebrantar la prohibición de entrada',
      'Sin ejecutar en 72 horas: se pide internamiento al juez'] },
    b: { nombre: 'Expulsión', claves: [
      'Sustituye a la multa en infracciones graves o muy graves',
      'Prohibición de entrada hasta cinco años (diez si es grave)',
      'Nunca se impone junto con una multa'] },
    norma: 'Arts. 57 y 58 LO 4/2000',
    quiz: { frase: 'Se acuerda sin expediente de expulsión a quien pretende entrar ilegalmente', respuesta: 'a' },
    fuentes: ['flashcards:1bd18d53-b1e6-4c9c-a811-d75c845df164','flashcards:18ac532d-afee-4c65-98a5-c83c1ee290f2','flashcards:dcfb21d5-4cbf-42df-85af-f66d58c236c0','flashcards:a1b50534-637f-4cb6-bdbb-7390cab6b3f8','flashcards:c0d1fea3-1852-4e4f-85d3-729f237e8286'] },

  { id: 'delito-grave-vs-menos-grave', tema: 16,
    a: { nombre: 'Delito grave', claves: [
      'Prisión superior a cinco años o permanente revisable',
      'Inhabilitación absoluta o especial de más de cinco años',
      'Si la pena cabe en grave y menos grave, es grave'] },
    b: { nombre: 'Delito menos grave', claves: [
      'Prisión de tres meses hasta cinco años',
      'Multa de más de tres meses',
      'Trabajos en beneficio de la comunidad: 31 días a un año'] },
    norma: 'Arts. 13 y 33 CP',
    quiz: { frase: 'Pena de prisión superior a cinco años', respuesta: 'a' },
    fuentes: ['flashcards:0541ba17-efd8-496b-9119-7deff4c07920','flashcards:64230353-96dd-4d66-80d8-7773be2920d1','flashcards:8ee46ef1-a9ea-4e33-ad2c-cc7fcb5697e9','flashcards:d828bf18-19e3-460f-a08c-0b46db96846b','flashcards:21acd9fa-03c6-4eb1-b739-a7cc23ee80d4'] },

  { id: 'autor-vs-complice', tema: 16,
    a: { nombre: 'Autor', claves: [
      'Realiza el hecho solo, con otros o usando a otro',
      'También quien induce directamente a otro a ejecutarlo',
      'También quien coopera con un acto imprescindible'] },
    b: { nombre: 'Cómplice', claves: [
      'Coopera con actos anteriores o simultáneos',
      'No está comprendido entre los autores del artículo 28',
      'Pena inferior en grado a la del autor'] },
    norma: 'Arts. 27 a 29 y 63 CP',
    quiz: { frase: 'Realiza el hecho solo, con otros o usando a otro como instrumento', respuesta: 'a' },
    fuentes: ['flashcards:e630ac5c-9d59-453e-9304-0988394617ff','flashcards:e043bf85-e670-49a4-b5dd-31a8cef5f2aa','flashcards:2a8f96c2-727c-4097-a413-c969a44a6284','flashcards:6e842772-bf1e-41f4-a24f-67bd1ee9fc31','flashcards:f817f614-9bca-4d01-b450-1dad08795277'] },

  { id: 'alzada-vs-reposicion', tema: 5,
    a: { nombre: 'Recurso de alzada', claves: [
      'Ante el órgano superior jerárquico del que dictó el acto',
      'Contra actos que no ponen fin a la vía administrativa',
      'Se resuelve y notifica en un máximo de tres meses'] },
    b: { nombre: 'Recurso de reposición', claves: [
      'Potestativo: ante el mismo órgano que dictó el acto',
      'Contra actos que sí ponen fin a la vía administrativa',
      'Se resuelve y notifica en un máximo de un mes'] },
    norma: 'Arts. 121 a 124 Ley 39/2015',
    quiz: { frase: 'Se interpone ante el superior jerárquico y se resuelve en tres meses como máximo', respuesta: 'a' },
    fuentes: ['flashcards:4606fc5d-1b8f-4cac-8a6d-6de32cd8ff4e','flashcards:30235746-d778-4b6c-8a53-44783f2958eb','flashcards:20a6e08f-182f-45cc-acfa-8384d3048263','flashcards:966d870a-82db-433d-b2a7-ccd8bb04c682','flashcards:5ab1c7e4-e744-4f4e-aaec-778498f2c5b0'] },

  { id: 'alarma-vs-excepcion', tema: 2,
    a: { nombre: 'Estado de alarma', claves: [
      'Lo declara el Gobierno en Consejo de Ministros',
      'Dura 15 días; prórroga solo con autorización del Congreso',
      'Limita derechos, no los suspende'] },
    b: { nombre: 'Estado de excepción', claves: [
      'El Gobierno lo declara con autorización previa del Congreso',
      'Dura 30 días, prorrogables por otros 30',
      'Permite suspender derechos fundamentales concretos'] },
    norma: 'Art. 116 CE · Art. 55 CE',
    quiz: { frase: 'Dura 15 días y solo se prorroga con autorización del Congreso', respuesta: 'a' },
    fuentes: ['resumenes:0574029b-a6e9-488a-89c6-603a77917308','resumenes:21ad2733-0460-44f5-b852-39bd89933782','flashcards:ed43998a-ca69-4173-8a35-0ac7021b9601'] },

  { id: 'decreto-ley-vs-decreto-legislativo', tema: 3,
    a: { nombre: 'Decreto-ley', claves: [
      'Solo en caso de extraordinaria y urgente necesidad',
      'Es provisional: el Congreso lo convalida en 30 días',
      'No puede tocar derechos del Título I ni el Derecho electoral'] },
    b: { nombre: 'Decreto legislativo', claves: [
      'Delegación expresa de las Cortes Generales al Gobierno',
      'Para una materia concreta y con plazo fijado',
      'Se agota por el uso que el Gobierno hace de ella'] },
    norma: 'Arts. 82 y 86 CE',
    quiz: { frase: 'Exige extraordinaria y urgente necesidad y convalidación del Congreso en 30 días', respuesta: 'a' },
    fuentes: ['flashcards:feaa7f2e-4dd7-4e7b-8160-b921313aaec5','flashcards:88145aef-c765-44db-b2b8-1f970c352e30','flashcards:603c7202-bff6-45b5-9eb1-1f817f69c6fe','flashcards:817752d9-0eb7-4923-9203-a4d36ebf7b73','flashcards:baad006a-8a95-464a-ba67-4a6aecb4fcac'] },

  { id: 'policia-nacional-vs-guardia-civil', tema: 9,
    a: { nombre: 'Policía Nacional', claves: [
      'Expide el DNI y los pasaportes',
      'Controla la entrada y salida del territorio nacional',
      'Extranjería, asilo, extradición y expulsión'] },
    b: { nombre: 'Guardia Civil', claves: [
      'Armas y explosivos',
      'Resguardo fiscal del Estado y contrabando',
      'Tráfico en las vías públicas interurbanas'] },
    norma: 'Art. 12 LO 2/1986',
    quiz: { frase: 'Le corresponde el control de entrada y salida del territorio nacional', respuesta: 'a' },
    fuentes: ['flashcards:777ef102-b1f3-4cef-b9cd-29672df98c81','flashcards:71575520-9401-4ce2-ba88-b8b488bf1d06','flashcards:d5ff4602-c180-49ea-97c1-06fb82ecba4a','resumenes:29c6e277-fc2c-438a-8404-c908d90ee56b','resumenes:0545c3ff-4108-469b-a335-059d2d5c2223','resumenes:b8b7988b-e118-410f-9e2c-95f8a5cd5abf'] },

  { id: 'atentado-vs-desobediencia', tema: 19,
    a: { nombre: 'Atentado', claves: [
      'Agredir, acometer o resistir con violencia o intimidación',
      'Contra autoridad: prisión de 1 a 4 años y multa',
      'Contra agentes o funcionarios: prisión de 6 meses a 3 años'] },
    b: { nombre: 'Desobediencia grave', claves: [
      'Resistir o desobedecer gravemente a la autoridad o agentes',
      'Prisión de tres meses a un año o multa de 6 a 18 meses',
      'Solo si no encaja en el delito de atentado'] },
    norma: 'Arts. 550 y 556 CP',
    quiz: { frase: 'Prisión de uno a cuatro años y multa si es contra una autoridad', respuesta: 'a' },
    fuentes: ['flashcards:af38f5fd-dbb9-44d2-b22b-93a6555da6f7','flashcards:5906f453-27d0-4865-9c01-9b73d41ea314','flashcards:ee8799c7-ed6f-465d-b510-1aa119b1b7bc','flashcards:459ab6a6-fdb8-4ff3-89b7-279867ecd1a3','flashcards:7e861149-f0ba-47ea-aca6-c31413db222f'] },

  { id: 'hurto-vs-robo', tema: 18,
    a: { nombre: 'Hurto', claves: [
      'Tomar cosas muebles ajenas sin voluntad del dueño',
      'Más de 400 euros: prisión de seis a dieciocho meses',
      'Hasta 400 euros: multa de uno a tres meses'] },
    b: { nombre: 'Robo', claves: [
      'Emplea fuerza en las cosas o violencia en las personas',
      'Con fuerza en las cosas: prisión de uno a tres años',
      'Con violencia o intimidación: prisión de dos a cinco años'] },
    norma: 'Arts. 234, 237, 240 y 242 CP',
    quiz: { frase: 'Multa de uno a tres meses si lo sustraído no excede de 400 euros', respuesta: 'a' },
    fuentes: ['flashcards:486126ff-28af-44fc-be9b-d4e9d6cf97f1','flashcards:32402955-34fa-40f4-b537-db2e13a474b5','flashcards:b1867379-fed3-4526-93a8-0bd1ac0ed27f','flashcards:8f7b9365-67cf-4fae-b342-7ef88833befe','flashcards:3de75daa-eb64-4457-8aac-358e6f8ba401','flashcards:7fa25d5e-692e-48e5-8d33-0d716ff3376f','flashcards:26bc673d-a635-4537-9e11-7d9deeccdead'] },

  { id: 'homicidio-vs-asesinato', tema: 17,
    a: { nombre: 'Homicidio', claves: [
      'El tipo básico: matar a otro',
      'Prisión de diez a quince años',
      'Pena superior en grado si además es atentado'] },
    b: { nombre: 'Asesinato', claves: [
      'Matar con alevosía, por precio o con ensañamiento',
      'Prisión de quince a veinticinco años',
      'Matar para facilitar otro delito o evitar su descubrimiento'] },
    norma: 'Arts. 138 y 139 CP',
    quiz: { frase: 'Se mata a otro con alevosía o por precio', respuesta: 'b' },
    fuentes: ['flashcards:0d2fb2af-fc1d-4d9d-8777-267268a333b0','flashcards:c9253938-04d4-4216-a93e-34cc891540bb','flashcards:7bbd2e8e-658f-4d7d-8db8-10e3b5ba81a0','flashcards:e6c96071-68dc-41ef-ae7f-0ca450d551fd','flashcards:d29922e6-3848-40e4-9a96-c9fbe6e2b80a'] },

  { id: 'habeas-corpus-vs-amparo', tema: 21,
    a: { nombre: 'Habeas corpus', claves: [
      'Para quien está detenido ilegalmente',
      'Lo tramita un Juez de Instrucción; resuelve en 24 horas',
      'Lo puede pedir el detenido, su abogado o el Fiscal'] },
    b: { nombre: 'Recurso de amparo', claves: [
      'Lo resuelve el Tribunal Constitucional',
      'Protege los artículos 14 a 29 y el 30.2 de la CE',
      'Legitimados: afectado, Defensor del Pueblo y Fiscal'] },
    norma: 'Arts. 17.4 y 53.2 CE',
    quiz: { frase: 'Procedimiento para obtener la puesta a disposición judicial inmediata del detenido', respuesta: 'a' },
    fuentes: ['flashcards:a30c0daf-b56a-4ca9-9da0-edb8f2a24783','flashcards:4ab93eb6-aab5-4ff6-864d-57b6610528f4','flashcards:346e2bae-83a2-4bcc-ae64-7a8b84f1a1a1','flashcards:3063f97b-56be-4f9c-94e0-05e719ff4f56','flashcards:eb8c58c0-08fe-4ad3-9727-006e7775f11a','flashcards:108d7ced-0328-48eb-8fdc-ccee535c9b1e','flashcards:2e51bded-0ee2-420b-b8c5-53e00dc27270','flashcards:c4f33a2e-f078-421e-a85b-7fb3f3b65eb6','flashcards:0ac24bf2-d84e-4165-96e0-020425c605c6','resumenes:c94a583e-188f-4e15-a505-9276b4e09815'] },

  { id: 'reglamento-vs-directiva', tema: 4,
    a: { nombre: 'Reglamento (UE)', claves: [
      'Tiene alcance general',
      'Obligatorio en todos sus elementos',
      'Directamente aplicable en cada Estado miembro'] },
    b: { nombre: 'Directiva (UE)', claves: [
      'Obliga al Estado destinatario en cuanto al resultado',
      'El Estado elige la forma y los medios',
      'Hay que transponerla al Derecho interno en plazo'] },
    norma: 'Art. 288 TFUE',
    quiz: { frase: 'Obliga en cuanto al resultado; cada Estado elige la forma y los medios', respuesta: 'b' },
    fuentes: ['flashcards:46e29a46-c303-4138-b916-4595b50ea486','flashcards:7eef530c-72d6-44bc-b474-3361ee209cd9'] },

  { id: 'tc-vs-cgpj', tema: 3,
    a: { nombre: 'Tribunal Constitucional', claves: [
      '12 miembros nombrados por el Rey',
      'Nueve años; se renueva por terceras partes cada tres',
      'Presidente nombrado por el Rey por tres años'] },
    b: { nombre: 'CGPJ', sub: 'Consejo General del Poder Judicial', voz: 'Consejo General del Poder Judicial', claves: [
      'Lo preside el Presidente del Tribunal Supremo',
      '20 miembros nombrados por el Rey por cinco años',
      'Es el órgano de gobierno del Poder Judicial'] },
    norma: 'Arts. 122, 159 y 160 CE',
    quiz: { frase: 'Doce miembros, con mandato de nueve años', respuesta: 'a' },
    fuentes: ['flashcards:7a513dd8-49af-45c3-a90b-b75cbad3be93','flashcards:786a0799-7de1-45d6-9dfc-94aa58894e5e','flashcards:2057774d-33b5-46d9-8dae-c36c06c1c53a','flashcards:158f2375-8d7a-4de4-bbb1-4cc869f9b73f','flashcards:ac217565-1e4c-41e0-8c18-ddcde1acce02'] },

  { id: 'defensor-vs-fiscal', tema: 3,
    a: { nombre: 'Defensor del Pueblo', claves: [
      'Alto comisionado de las Cortes Generales',
      'Defiende los derechos del Título I de la CE',
      'Supervisa la actividad de la Administración'] },
    b: { nombre: 'Ministerio Fiscal', claves: [
      'Promueve la acción de la justicia en defensa de la legalidad',
      'Actúa con unidad de actuación y dependencia jerárquica',
      'El Fiscal General lo nombra el Rey a propuesta del Gobierno'] },
    norma: 'Arts. 54 y 124 CE',
    quiz: { frase: 'Alto comisionado de las Cortes Generales', respuesta: 'a' },
    fuentes: ['flashcards:89d5be70-a319-4474-8a57-572d5ae5a2c1','flashcards:3c180a43-7d65-421b-9d5a-2db6a22f08a5','resumenes:b7f23c82-faf1-4a99-8db4-efe1aaffd9a4'] },

  { id: 'congreso-vs-senado', tema: 3,
    a: { nombre: 'Congreso de los Diputados', claves: [
      'Entre 300 y 400 diputados',
      'Mandato de cuatro años',
      'Circunscripción provincial; Ceuta y Melilla, uno cada una'] },
    b: { nombre: 'Senado', claves: [
      'Cámara de representación territorial',
      'Cuatro senadores elegidos en cada provincia',
      'Ceuta y Melilla eligen dos senadores cada una'] },
    norma: 'Arts. 66 a 69 CE',
    quiz: { frase: 'Cámara de representación territorial', respuesta: 'b' },
    fuentes: ['flashcards:09c6fcd6-ccc4-467a-b0b1-1c8e917376c6','flashcards:60e10126-bdcd-47d5-b6f4-cb8d7810db2c','flashcards:7ae3397f-458c-46e6-9365-f7cba0c18c68','flashcards:f6fc30e0-ce7f-450a-b629-f2bc7e4ed06e','flashcards:86928d07-9c4b-4960-a71b-f19bdef35036','flashcards:e2ce2b39-6064-4857-aee2-97bbe2a08e25'] },

  { id: 'delegado-vs-subdelegado', tema: 7,
    a: { nombre: 'Delegado del Gobierno', claves: [
      'Hay uno en cada Comunidad Autónoma',
      'Rango de Subsecretario; lo nombra el Consejo de Ministros',
      'Nombra a los Subdelegados de las provincias'] },
    b: { nombre: 'Subdelegado del Gobierno', claves: [
      'Hay uno en cada provincia, bajo el Delegado',
      'Tiene nivel de Subdirector General',
      'Lo nombra el Delegado por libre designación'] },
    norma: 'Arts. 69 a 74 Ley 40/2015',
    quiz: { frase: 'Lo nombra el Delegado del Gobierno entre funcionarios del subgrupo A1', respuesta: 'b' },
    fuentes: ['flashcards:95fdbb7a-16e3-44e2-8821-b70329a01be3','flashcards:ca70ea82-699a-449f-b239-10f7d3cd9335','flashcards:b0e2c9fc-af5b-4b4f-bd36-e37bf5d119d4','flashcards:9bb5b08a-3fda-45ba-b481-13ef78fed52d','flashcards:884c4f6e-41a3-455c-a316-2f71fb9faf9b'] },

  { id: 'disciplinario-policia-vs-seguridad-ciudadana', tema: 8,
    a: { nombre: 'Disciplinario Policía', sub: 'LO 4/2010', claves: [
      'Faltas muy graves: prescriben a los tres años',
      'Faltas graves: prescriben a los dos años',
      'Faltas leves: prescriben al mes'] },
    b: { nombre: 'Seguridad Ciudadana', sub: 'LO 4/2015', claves: [
      'Infracciones muy graves: prescriben a los dos años',
      'Infracciones graves: prescriben al año',
      'Infracciones leves: prescriben a los seis meses'] },
    norma: 'Art. 15 LO 4/2010 · Art. 38 LO 4/2015',
    quiz: { frase: 'Las faltas leves prescriben al mes', respuesta: 'a' },
    fuentes: ['resumenes:94479115-e1eb-48b3-8e99-34334fef9385','resumenes:43b606a6-15d4-4e91-9560-14309f9190a8','resumenes:9473c924-a2c6-445b-8f01-7f9682fbc7d6','flashcards:eb047c49-3f90-4fa7-b241-1d31684f6375','resumenes:fbd075cc-8d55-44f0-9b7f-f1a022e5e4ac'] },

  { id: 'infraccion-grave-vs-muy-grave', tema: 14,
    a: { nombre: 'Infracción grave', claves: [
      'Multa de 601 a 30.000 euros',
      'Prescribe al año',
      'Consumo o tenencia ilícitos de drogas en lugares públicos'] },
    b: { nombre: 'Infracción muy grave', claves: [
      'Multa de 30.001 a 600.000 euros',
      'Prescribe a los dos años',
      'Proyectar luz sobre conductores para deslumbrarles'] },
    norma: 'Arts. 35, 36 y 39 LO 4/2015',
    quiz: { frase: 'Multa de 601 a 30.000 euros', respuesta: 'a' },
    fuentes: ['flashcards:146d5f0b-0571-4442-8699-824e20859c7e','flashcards:eb047c49-3f90-4fa7-b241-1d31684f6375','flashcards:94205e54-0a08-4742-b346-55b28519333b','flashcards:bf014cda-fcf1-49e7-9fa7-1cb1b3ce6f32','resumenes:fbd075cc-8d55-44f0-9b7f-f1a022e5e4ac'] },

  { id: 'estancia-vs-residencia', tema: 10,
    a: { nombre: 'Estancia', claves: [
      'Permanencia de hasta 90 días',
      'Tras 90 días hace falta prórroga o residencia',
      'Visado de estancia: tres meses por semestre como máximo'] },
    b: { nombre: 'Residencia temporal', claves: [
      'Más de 90 días y menos de cinco años',
      'Las autorizaciones se pueden renovar',
      'Por arraigo o razones humanitarias no se exige visado'] },
    norma: 'Arts. 30 y 31 LO 4/2000',
    quiz: { frase: 'Permanencia de hasta 90 días', respuesta: 'a' },
    fuentes: ['flashcards:fa00f010-b96c-41f5-a968-38c561a8432a','flashcards:b440e68a-5a35-41bf-a8ad-1d8443df9559','flashcards:05a41f41-23b5-405d-ac19-940d84dfcdb4','flashcards:437882e1-3c34-4254-83c8-872824200058','flashcards:ffb80c73-43ba-4a89-8015-f92864865117','flashcards:dd489a81-b527-4119-869a-f9921d903fa4'] },

  { id: 'consejo-europeo-vs-consejo-ue', tema: 4,
    a: { nombre: 'Consejo Europeo', claves: [
      'Lo forman Jefes de Estado o de Gobierno',
      'Define orientaciones y prioridades; no legisla',
      'Decide por consenso, salvo que los Tratados digan otra cosa'] },
    b: { nombre: 'Consejo de la UE', claves: [
      'Un ministro por Estado miembro',
      'Legisla y aprueba el presupuesto con el Parlamento',
      'Se reúne en formaciones según la materia'] },
    norma: 'Arts. 15 y 16 TUE',
    quiz: { frase: 'Reúne a los Jefes de Estado o de Gobierno de los países de la Unión', respuesta: 'a' },
    fuentes: ['flashcards:b11bdfc3-03de-4885-9d54-2971238077b3','flashcards:cd9e11bc-cbbb-447e-b58d-540dbf68a6ef','flashcards:ec5d476a-e3ef-4a40-b0ec-078a8a6575dc','resumenes:744e2993-cd54-4242-8f66-593ab23f1814','flashcards:8671db46-011e-428a-9efd-2545932525a5'] },

  { id: 'asilo-vs-proteccion-subsidiaria', tema: 12,
    a: { nombre: 'Asilo (refugiado)', claves: [
      'Fundado temor de persecución por raza, religión o ideas',
      'Estar fuera del país de tu nacionalidad',
      'Los apátridas también pueden obtenerlo'] },
    b: { nombre: 'Protección subsidiaria', claves: [
      'Riesgo real de daño grave si vuelves a tu país',
      'Pena de muerte, tortura o violencia indiscriminada',
      'Para quien no reúne los requisitos del asilo'] },
    norma: 'Arts. 3, 4 y 10 Ley 12/2009',
    quiz: { frase: 'Riesgo real de pena de muerte o tortura en quien no es refugiado', respuesta: 'b' },
    fuentes: ['flashcards:f122f161-4cdb-4741-9860-9f6de0ca1836','flashcards:7c1f6a1d-c43e-4c92-bd9b-cd12ae642af0','resumenes:8c4be017-fc15-4832-b147-f1600342eee7','resumenes:2584175c-04c4-4583-8bba-b4e518caeaf5','resumenes:e50236d7-2ac8-426a-9cc4-c5ba92ebb68e'] },

  { id: 'vigilante-vs-escolta', tema: 13,
    a: { nombre: 'Vigilante de seguridad', claves: [
      'Vigila y protege bienes, lugares y eventos',
      'Controla identidades y objetos en el acceso al inmueble',
      'Puede detener y poner al detenido a disposición policial'] },
    b: { nombre: 'Escolta privado', claves: [
      'Acompaña, defiende y protege a personas determinadas',
      'No puede identificar ni detener, salvo agresión',
      'Si detiene, lo pone a disposición policial sin interrogar'] },
    norma: 'Arts. 32 y 33 Ley 5/2014',
    quiz: { frase: 'No puede hacer identificaciones ni detenciones, salvo agresión o intento de agresión', respuesta: 'b' },
    fuentes: ['flashcards:257ce198-47f7-437b-81db-d46bce086953','flashcards:9e81827f-42a9-4502-9273-ecc3b35c878e','flashcards:6ccf44a2-b69e-4cae-9342-7b160303b92e','flashcards:7fffd52c-13e6-4b4b-b213-af2efce35b41','flashcards:b1643fdc-7aba-476e-ac80-824de5a4ea9c','flashcards:9d380cb8-e756-41d8-9161-07896ec2e83b'] },

  { id: 'detencion-particular-vs-policia', tema: 21,
    a: { nombre: 'Detención por particular', claves: [
      'Cualquier persona puede detener en siete casos',
      'Al delincuente in fraganti o a quien va a delinquir',
      'Si se lo exigen, justifica motivos racionalmente suficientes'] },
    b: { nombre: 'Detención policial', claves: [
      'Tiene la obligación de detener, no solo la facultad',
      'También al procesado si se presume que no comparecerá',
      'En delito leve, solo sin domicilio conocido ni fianza'] },
    norma: 'Arts. 490 a 496 LECrim',
    quiz: { frase: 'Tiene la obligación de detener a quien presumiblemente no comparecerá', respuesta: 'b' },
    fuentes: ['flashcards:3692ff64-abf6-48a8-a19b-5ea1674e3922','flashcards:107ecf66-5ff8-4ef1-81f6-29550487af3c','flashcards:9a58ae78-5185-413f-801a-1c0de8f4ceff','flashcards:59733def-67ce-461f-9ed3-9373cccbabe7'] },

  // ── Tanda 2 (octubre 2026): el reel pasa a salir un día de cada dos ──────────────────
  { id: 'detencion-ilegal-vs-secuestro', tema: 17,
    a: { nombre: 'Detención ilegal', claves: [
      'Particular que encierra o detiene, privando de libertad',
      'Prisión de cuatro a seis años',
      'Más de quince días: prisión de cinco a ocho años'] },
    b: { nombre: 'Secuestro', claves: [
      'Se exige una condición para poner en libertad a la persona',
      'Prisión de seis a diez años',
      'Más de quince días: pena superior en grado'] },
    norma: 'Arts. 163 y 164 CP',
    quiz: { frase: 'Retienen a una persona y piden un rescate para soltarla', respuesta: 'b' },
    fuentes: ['flashcards:6fbbfe9d-8e59-4588-9df5-6096c2bafbe8','flashcards:6e2234d8-a060-461d-ba69-e71ddf4b79af','flashcards:82b19d3d-d250-41cb-a637-375415271e26','flashcards:96f9d4c6-2e93-4595-82b1-979d1045d10c'] },

  { id: 'amenazas-vs-coacciones', tema: 17,
    a: { nombre: 'Amenazas', claves: [
      'Incondicional de un delito: prisión de 6 meses a 2 años',
      'Mal no delictivo condicional: 3 meses a 1 año o multa',
      'Leve ordinaria: multa de uno a tres meses, con denuncia'] },
    b: { nombre: 'Coacciones', claves: [
      'Impedir con violencia lo que la ley no prohíbe',
      'O compelerle a hacer lo que no quiere, sea justo o injusto',
      'Prisión de seis meses a tres años o multa de 12 a 24 meses'] },
    norma: 'Arts. 169, 171 y 172 CP',
    quiz: { frase: 'Con violencia obliga a su vecino a firmar un papel que no quería firmar', respuesta: 'b' },
    fuentes: ['flashcards:180168f5-3d0e-467c-9b74-6d2f648c6463','flashcards:22b47d45-39d2-4738-bfec-877ff281d051','flashcards:5bffa4ee-dbdd-470b-b7e6-66c24a68f36c','flashcards:66a45056-665e-4a90-b270-a5acaa3ccfd8','flashcards:38c4634d-8e10-4d0c-89b8-1651fedb495f'] },

  { id: 'calumnia-vs-injuria', tema: 17,
    a: { nombre: 'Calumnia', claves: [
      'Imputar un delito sabiendo que es falso',
      'O con temerario desprecio hacia la verdad',
      'Con publicidad: prisión de seis meses a dos años o multa'] },
    b: { nombre: 'Injuria', claves: [
      'Acción o expresión que lesiona la dignidad de otra persona',
      'Solo es delito la que el público tiene por grave',
      'Grave y con publicidad: multa de seis a catorce meses'] },
    norma: 'Arts. 205 a 209 CP',
    quiz: { frase: 'Decir de un compañero que robó en comisaría, sabiendo que es mentira', respuesta: 'a' },
    fuentes: ['flashcards:b444522a-0191-489f-94da-b9321e0b4141','flashcards:ab858add-9b7b-4ca0-839f-011f6d3a5208','flashcards:284d2e58-56d7-46d1-8523-1c314367a907','flashcards:5a0e7fa5-c4d9-4ca3-8718-cea73b20ba60','flashcards:f16cebf5-a8c3-41e3-86b8-3aedc2aed45a'] },

  { id: 'organizacion-vs-grupo-criminal', tema: 19,
    a: { nombre: 'Organización criminal', claves: [
      'Más de dos personas, con carácter estable o indefinido',
      'Reparto concertado y coordinado de tareas o funciones',
      'Participar en delitos graves: prisión de dos a cinco años'] },
    b: { nombre: 'Grupo criminal', claves: [
      'Más de dos personas para delinquir de forma concertada',
      'No reúne alguna de las características de la organización',
      'Otro delito grave: prisión de seis meses a dos años'] },
    norma: 'Arts. 570 bis y 570 ter CP',
    quiz: { frase: 'Tres personas se juntan para cometer delitos, pero sin estabilidad ni reparto de funciones', respuesta: 'b' },
    fuentes: ['flashcards:9ae2c929-2bc8-40be-95d4-d0745531602f','flashcards:9f94ccce-e2fc-48d1-b34c-4d1013dc6085','flashcards:0f6e3ffc-d6da-4792-9d89-36dafc91d076','flashcards:f9c8fb79-722e-4b4b-ba89-9f4ad366487e','flashcards:ebf0422e-6b1d-4e62-bbb9-fceb9330fa1f'] },

  { id: 'eximente-vs-atenuante', tema: 16,
    a: { nombre: 'Eximente', claves: [
      'Deja al sujeto exento de responsabilidad criminal',
      'Anomalía psíquica, intoxicación plena o abstinencia',
      'También la defensa de la persona o derechos propios o ajenos'] },
    b: { nombre: 'Atenuante', claves: [
      'Reduce la pena: con una sola, se aplica la mitad inferior',
      'Eximente a la que le faltan requisitos para eximir',
      'Confesar a tiempo, reparar el daño o dilación indebida'] },
    norma: 'Arts. 20, 21 y 66 CP',
    quiz: { frase: 'Antes del juicio oral, el culpable compensa a la víctima por el daño causado', respuesta: 'b' },
    fuentes: ['flashcards:04cf1f5e-cc96-4022-92b3-78f47f0a83c4','flashcards:3e0d2b39-64a2-4ee1-8881-c203f7bcde68','flashcards:971afcf9-0561-4934-9a6b-83ff8c29ea2f','flashcards:209b138b-9bf2-45e4-b151-48a00368891b','flashcards:6052b1b6-9344-49d9-9351-19ee27ce23e5','flashcards:10284af3-637b-4522-acf0-bfc37a259443','flashcards:e473171f-0c29-4cea-a60d-b5a25a2c9f13'] },

  { id: 'legitima-defensa-vs-estado-necesidad', tema: 16,
    a: { nombre: 'Legítima defensa', claves: [
      'Exige una agresión ilegítima',
      'Necesidad racional del medio empleado para repelerla',
      'Falta de provocación suficiente por parte del defensor'] },
    b: { nombre: 'Estado de necesidad', claves: [
      'Evitar un mal propio o ajeno lesionando un bien de otro',
      'El mal causado no puede ser mayor que el que se evita',
      'No provocado intencionadamente; sin deber de sacrificarse'] },
    norma: 'Art. 20.4.º y 20.5.º CP',
    quiz: { frase: 'Se daña el bien de un tercero para evitar un mal propio que no se provocó a propósito', respuesta: 'b' },
    fuentes: ['flashcards:58b102b4-ee78-41b8-9888-fa8ac6b874be','flashcards:24c30535-c404-421c-ac45-66872f823a1a','flashcards:27db6529-7e39-4413-bc8f-e10dbe774015','flashcards:fe8700d6-e733-4c40-8b33-287d21603d76','flashcards:11739683-1816-43ae-8a6b-47bc0d203144'] },

  { id: 'error-hecho-vs-ilicitud', tema: 16,
    a: { nombre: 'Error sobre el hecho', claves: [
      'Recae sobre un hecho constitutivo de la infracción',
      'Vencible: se castiga, en su caso, como imprudente',
      'Sobre un hecho agravante: impide apreciarlo'] },
    b: { nombre: 'Error sobre la ilicitud', claves: [
      'Recae sobre la ilicitud del hecho',
      'Invencible: excluye la responsabilidad criminal',
      'Vencible: pena inferior en uno o dos grados'] },
    norma: 'Art. 14 CP',
    quiz: { frase: 'Creía que su conducta era lícita y no podía haberlo evitado; queda exento', respuesta: 'b' },
    fuentes: ['flashcards:eaaffdd2-57aa-4376-9918-44fcf807057f','flashcards:2a531649-53b4-4baa-ab3d-75e18f88cb92','flashcards:31ca1866-a64a-43a9-ad20-8f06ef80a079','flashcards:efd80d93-44d2-41c3-bdfd-efbe8a394e76'] },

  { id: 'tentativa-vs-desistimiento', tema: 16,
    a: { nombre: 'Tentativa', claves: [
      'Se inicia la ejecución, pero el resultado no se produce',
      'Por causas independientes de la voluntad del autor',
      'Pena inferior en uno o dos grados a la del consumado'] },
    b: { nombre: 'Desistimiento voluntario', claves: [
      'Evita voluntariamente la consumación del delito',
      'Desiste de la ejecución o impide el resultado',
      'Exento de pena por el delito intentado'] },
    norma: 'Arts. 16 y 62 CP',
    quiz: { frase: 'Un ladrón abandona el robo por su propia voluntad cuando ya había empezado a ejecutarlo', respuesta: 'b' },
    fuentes: ['flashcards:7f1226eb-a180-4469-99f3-f5e741c11339','flashcards:96f7bee4-f18e-4cfc-bc9e-094433120237','flashcards:9e7e8331-7011-40c5-afdc-9f41fed92a79','flashcards:e416494a-bb19-4cf6-a1f4-e2471c9f5788','flashcards:a55bbf7d-b97a-4b37-8f9c-677d750004fc'] },

  { id: 'imprudencia-grave-vs-menos-grave', tema: 17,
    a: { nombre: 'Imprudencia grave', sub: 'Homicidio imprudente', claves: [
      'Prisión de uno a cuatro años',
      'Conducir con circunstancias del artículo 379: siempre grave',
      'Con arma de fuego: privación de armas de 1 a 6 años'] },
    b: { nombre: 'Imprudencia menos grave', sub: 'Homicidio imprudente', claves: [
      'Multa de tres a dieciocho meses',
      'No grave, con infracción grave de tráfico determinante',
      'Lo aprecia el juez en resolución motivada'] },
    norma: 'Art. 142 CP',
    quiz: { frase: 'Pena de multa por una muerte no calificada de grave, causada por una infracción grave de tráfico', respuesta: 'b' },
    fuentes: ['flashcards:9bbbde59-0997-498b-a02a-cbb4dccbe5d4','flashcards:85b9e818-e4ca-4798-a8a4-986bed0cbcf7','flashcards:56274339-67a9-49bd-9988-a5faebdae899','flashcards:39051899-582f-45c4-a0f1-da27d114adb8','flashcards:32dce8cd-5657-49ac-bfcc-f4cf90148061'] },

  { id: 'estafa-vs-apropiacion-indebida', tema: 18,
    a: { nombre: 'Estafa', claves: [
      'Ánimo de lucro y engaño bastante que produce error',
      'La víctima realiza un acto de disposición en su perjuicio',
      'Prisión de seis meses a tres años'] },
    b: { nombre: 'Apropiación indebida', claves: [
      'Apropiarse de lo recibido en depósito, comisión o custodia',
      'Existe obligación de entregarlo o devolverlo',
      'Hasta 400 euros: multa de uno a tres meses'] },
    norma: 'Arts. 248, 250 y 253 CP',
    quiz: { frase: 'El depositario de unas joyas se queda con ellas en lugar de devolverlas', respuesta: 'b' },
    fuentes: ['flashcards:ef81cbbd-25b3-4c47-a6d1-17c192a2c622','flashcards:5cef8413-953d-4f8c-8a9c-7cf01c36f835','flashcards:92c2d56b-28f6-450e-91d7-325ae1044df1','flashcards:7ee75b6e-003e-4cf8-a765-0196fab2beaf','flashcards:cf28e5c8-bc48-4a5e-8197-c896004c3ed0'] },

  { id: 'robo-vs-extorsion', tema: 18,
    a: { nombre: 'Robo', claves: [
      'Se apodera de cosas muebles ajenas con ánimo de lucro',
      'Violencia o intimidación también para proteger la huida',
      'Con violencia o intimidación: prisión de dos a cinco años'] },
    b: { nombre: 'Extorsión', claves: [
      'Obliga a otro, con violencia o intimidación, a actuar',
      'Realizar u omitir un acto o negocio jurídico',
      'Perjudica el patrimonio de la víctima o de un tercero'] },
    norma: 'Arts. 237, 242 y 243 CP',
    quiz: { frase: 'Bajo amenazas, obligan a un comerciante a firmar un contrato que le perjudica', respuesta: 'b' },
    fuentes: ['flashcards:8f7b9365-67cf-4fae-b342-7ef88833befe','flashcards:7d805969-6987-4429-8b7b-846c1cb39ea7','flashcards:7fa25d5e-692e-48e5-8d33-0d716ff3376f','flashcards:0a9844bd-1d87-4c14-856e-eb0262b854ce','flashcards:d5fb898f-e377-403d-8308-f0cc1f217d4c'] },

  { id: 'lesiones-vs-maltrato-de-obra', tema: 17,
    a: { nombre: 'Delito de lesiones', claves: [
      'Menoscaba la integridad corporal o la salud física o mental',
      'Exige tratamiento médico o quirúrgico, no solo vigilancia',
      'Prisión de tres meses a tres años o multa de 6 a 12 meses'] },
    b: { nombre: 'Maltrato de obra', claves: [
      'Golpear o maltratar de obra a otro sin causarle lesión',
      'Multa de uno a dos meses',
      'Solo se persigue mediante denuncia del agraviado'] },
    norma: 'Art. 147 CP',
    quiz: { frase: 'Un empujón violento que no deja lesión alguna en la víctima', respuesta: 'b' },
    fuentes: ['flashcards:685f75ba-d305-4137-a0f7-4369f452ce3b','flashcards:29176e67-0821-4944-a693-6b0a47465a20','flashcards:9fc77085-35a6-42e8-b7b7-2c61072664c2'] },

  { id: 'organo-principal-vs-no-principal', tema: 17,
    a: { nombre: 'Órgano o miembro principal', claves: [
      'Pérdida o inutilidad de órgano, miembro principal o sentido',
      'También impotencia, esterilidad o grave deformidad',
      'Prisión de seis a doce años'] },
    b: { nombre: 'Miembro no principal', claves: [
      'Pérdida o inutilidad de órgano o miembro no principal',
      'También la deformidad',
      'Prisión de tres a seis años'] },
    norma: 'Arts. 149 y 150 CP',
    quiz: { frase: 'Prisión de seis a doce años por dejar a otro sin un sentido', respuesta: 'a' },
    fuentes: ['flashcards:32f2e340-42f0-42b3-8b63-5e708d72a2bb','flashcards:66be8908-9883-49c8-9ba5-a3098b2e5825'] },

  { id: 'reforma-ordinaria-vs-agravada', tema: 3,
    a: { nombre: 'Reforma ordinaria', sub: 'Artículo 167 CE', claves: [
      'Tres quintos de cada una de las Cámaras',
      'Sin acuerdo: Comisión paritaria; después, 2/3 del Congreso',
      'Referéndum solo si lo pide 1/10 de una Cámara en 15 días'] },
    b: { nombre: 'Reforma agravada', sub: 'Artículo 168 CE', claves: [
      'Revisión total, o del Título preliminar, derechos o Corona',
      'Principio por 2/3 de cada Cámara y disolución de las Cortes',
      'Nuevo texto por 2/3 de ambas y referéndum obligatorio'] },
    norma: 'Arts. 167 y 168 CE',
    quiz: { frase: 'Tras aprobar el principio de la reforma, se disuelven inmediatamente las Cortes', respuesta: 'b' },
    fuentes: ['flashcards:4bf4bc28-beaf-4dc8-acd6-f3cf0e28df65','flashcards:38debe0d-3675-4ed6-9688-e11945fa34ae','flashcards:19caa820-0597-47c5-9d1a-f776b5f35d4b','flashcards:82cc5a7a-a9a4-40e6-8b6c-19004e653084','flashcards:10fb17d5-5544-4de7-8b06-50615f054123','flashcards:1cd4a1ac-b670-4495-b215-a9b9320a5dd8','flashcards:f773cd40-ea88-4618-b972-0e707ebd6d47','flashcards:766126a4-6998-4186-95eb-c95d599bf9d7'] },

  { id: 'recurso-vs-cuestion-inconstitucionalidad', tema: 3,
    a: { nombre: 'Recurso', sub: 'de inconstitucionalidad', voz: 'Recurso de inconstitucionalidad', claves: [
      'Contra leyes y disposiciones con fuerza de ley',
      'Lo pueden plantear el Presidente del Gobierno y el Defensor',
      'También 50 Diputados o 50 Senadores'] },
    b: { nombre: 'Cuestión', sub: 'de inconstitucionalidad', voz: 'Cuestión de inconstitucionalidad', claves: [
      'La plantea un órgano judicial dentro de un proceso',
      'Ley aplicable al caso, de cuya validez depende el fallo',
      'Sus efectos nunca serán suspensivos'] },
    norma: 'Arts. 161 a 163 CE',
    quiz: { frase: 'Un juez duda de que una ley aplicable a su caso sea constitucional y acude al Tribunal Constitucional', respuesta: 'b' },
    fuentes: ['flashcards:bbb61d52-7883-459e-b02c-9ddb6b3593da','flashcards:46d55650-1f9c-4202-9761-3b627c701304','flashcards:35973d38-89b1-4a8b-973a-8a7ef8e80f73'] },

  { id: 'denuncia-vs-querella', tema: 21,
    a: { nombre: 'Denuncia', claves: [
      'Por escrito o de palabra, en persona o con mandatario',
      'El denunciante no está obligado a probar los hechos',
      'Si es verbal, se extiende acta firmada por ambos'] },
    b: { nombre: 'Querella', claves: [
      'Se presenta por Procurador y suscrita por Letrado',
      'Los españoles pueden querellarse aunque no sean ofendidos',
      'El querellante particular presta fianza'] },
    norma: 'Arts. 259 a 280 LECrim',
    quiz: { frase: 'Un ciudadano ajeno al delito se persona en la causa ejerciendo la acción popular', respuesta: 'b' },
    fuentes: ['flashcards:48269069-1c07-40c1-b8af-e73640712091','flashcards:24b0f61d-64a2-4a60-a116-d4f2e07853b6','flashcards:96655722-9139-4839-9d74-686f98a1ecf2','flashcards:5269e59c-44ea-496c-b7cf-5b2e17d66d6d','flashcards:a2528a27-f61c-42aa-86e7-625ebd656872','flashcards:c66f85d1-8265-4c2e-a9ea-e1fbc2ad58c5'] },

  { id: 'victima-directa-vs-indirecta', tema: 22,
    a: { nombre: 'Víctima directa', claves: [
      'Persona física con daño en su persona o patrimonio',
      'Daño causado directamente por la comisión de un delito',
      'Lesiones físicas o psíquicas, daños emocionales o económicos'] },
    b: { nombre: 'Víctima indirecta', claves: [
      'Hay muerte o desaparición de alguien causada por un delito',
      'Cónyuge no separado e hijos que convivieran con la víctima',
      'Se excluye a los responsables de los hechos'] },
    norma: 'Art. 2 Ley 4/2015',
    quiz: { frase: 'Hijo que convivía con la persona fallecida a causa de un delito', respuesta: 'b' },
    fuentes: ['flashcards:a5b461e9-9678-4ace-ac88-835d7cdcc2d5','flashcards:733702dc-e98b-44f7-8d24-b045858d4195','flashcards:71dfbc24-796b-48db-ab2a-1cb25a7c622e','flashcards:20c9a739-0562-497b-8dd6-82352b37649c','flashcards:8230474a-f35f-458c-bb8a-269b6d4c9851'] },

  { id: 'visado-estancia-vs-residencia-trabajo', tema: 10,
    a: { nombre: 'Visado de estancia', claves: [
      'Estancia ininterrumpida o estancias sucesivas',
      'Máximo de tres meses por semestre',
      'El plazo cuenta desde la primera entrada'] },
    b: { nombre: 'Visado residencia-trabajo', voz: 'Visado de residencia y trabajo', claves: [
      'Entrar y empezar a trabajar en un máximo de tres meses',
      'El alta en la Seguridad Social da eficacia a la autorización',
      'Sin alta en el plazo: obligado a salir de España'] },
    norma: 'Art. 25 bis LO 4/2000',
    quiz: { frase: 'Un turista hace varias visitas cortas que suman tres meses cada seis', respuesta: 'a' },
    fuentes: ['flashcards:05a41f41-23b5-405d-ac19-940d84dfcdb4','flashcards:6d6cebeb-fd2a-47ce-85ba-17c1b925b0d6'] },

  { id: 'residencia-temporal-vs-larga-duracion', tema: 10,
    a: { nombre: 'Residencia temporal', claves: [
      'Más de 90 días y menos de cinco años',
      'Las de menos de cinco años pueden renovarse',
      'Al renovar se valora el esfuerzo de integración'] },
    b: { nombre: 'Residencia larga duración', claves: [
      'Autoriza a residir y trabajar indefinidamente',
      'En las mismas condiciones que los españoles',
      'Cinco años continuados de residencia temporal previa'] },
    norma: 'Arts. 30 bis, 31 y 32 LO 4/2000',
    quiz: { frase: 'Tras cinco años seguidos con autorización temporal, se puede acceder a ella', respuesta: 'b' },
    fuentes: ['flashcards:437882e1-3c34-4254-83c8-872824200058','flashcards:10506386-9361-4b47-968a-89d22cd00723','flashcards:6c8bc8db-34e6-4a74-9b48-4c6bc803b69c','flashcards:d310ff72-1d99-4a21-b3cc-b5f1ad23c90a','flashcards:a7f300b2-3035-456b-b512-5aa8d1dad457'] },

  { id: 'reagrupar-conyuge-vs-ascendientes', tema: 10,
    a: { nombre: 'Reagrupar al cónyuge', claves: [
      'No debe estar separado de hecho ni de derecho',
      'El matrimonio no puede celebrarse en fraude de ley',
      'Nunca más de un cónyuge, aunque su ley lo admita'] },
    b: { nombre: 'Reagrupar a ascendientes', claves: [
      'Primer grado del reagrupante o de su cónyuge',
      'A su cargo y mayores de sesenta y cinco años',
      'Excepción humanitaria: menores de sesenta y cinco'] },
    norma: 'Art. 17 LO 4/2000',
    quiz: { frase: 'Un padre de 70 años, que depende económicamente del residente', respuesta: 'b' },
    fuentes: ['flashcards:7f9f9e93-aa64-4ad1-8662-f7167eedd48c','flashcards:243375d8-fefe-450d-9d48-1724fc1dda5b'] },

  { id: 'cuenta-propia-vs-cuenta-ajena', tema: 11,
    a: { nombre: 'Trabajo por cuenta propia', claves: [
      'Mismos requisitos que los nacionales para la actividad',
      'Se acredita suficiencia de inversión y creación de empleo',
      'Inicial: como máximo una Comunidad Autónoma y un sector'] },
    b: { nombre: 'Trabajo por cuenta ajena', claves: [
      'Se tiene en cuenta la situación nacional de empleo',
      'Queda en el Catálogo de Ocupaciones de Difícil Cobertura',
      'Inicial: un territorio y una ocupación determinados'] },
    norma: 'Arts. 37 y 38 LO 4/2000',
    quiz: { frase: 'Un autónomo que abre un negocio debe demostrar cuánto empleo creará', respuesta: 'a' },
    fuentes: ['flashcards:47f1c457-c8c3-481a-a780-31e677785bb2','flashcards:933fd6eb-e226-43f8-a33e-95c0a0608343','flashcards:acf5562a-6ca1-4f6d-b768-8c7da07ede3a','flashcards:200b1b91-2121-4b9e-ba54-9e5aa76c1d6d','flashcards:e349f58b-a197-41e4-8b7a-7420496e2735'] },

  { id: 'delegacion-vs-avocacion', tema: 5,
    a: { nombre: 'Delegación de competencias', claves: [
      'Se delega el ejercicio en otro órgano, aun no dependiente',
      'La resolución se considera dictada por el delegante',
      'No son delegables las disposiciones de carácter general'] },
    b: { nombre: 'Avocación', claves: [
      'El superior toma para sí un asunto de sus dependientes',
      'Por razones técnicas, económicas, sociales o jurídicas',
      'Acuerdo motivado; contra él no cabe recurso'] },
    norma: 'Arts. 9 y 10 Ley 40/2015',
    quiz: { frase: 'El superior decide resolver él mismo un expediente que correspondía a un órgano inferior', respuesta: 'b' },
    fuentes: ['flashcards:afbf9b0c-de9f-4bc8-ad94-da08fec0cc9c','flashcards:690458b1-e93b-49b8-ad29-11a7bdaf0402','flashcards:9977acb5-c84f-456f-bd2c-37445e44af02','flashcards:49f3413d-bbc3-41cf-aa12-131f064956a5','flashcards:f43609ee-f081-4c5f-a001-c7335a1145f6'] },

  { id: 'abstencion-vs-recusacion', tema: 5,
    a: { nombre: 'Abstención', claves: [
      'La autoridad se aparta y lo comunica a su superior inmediato',
      'Interés personal, amistad íntima o enemistad manifiesta',
      'No abstenerse da lugar a la responsabilidad que proceda'] },
    b: { nombre: 'Recusación', claves: [
      'La promueven los interesados en cualquier momento',
      'Por escrito, expresando la causa en que se funda',
      'El recusado responde a su superior al día siguiente'] },
    norma: 'Arts. 23 y 24 Ley 40/2015',
    quiz: { frase: 'Un interesado pide por escrito que se aparte al instructor del expediente', respuesta: 'b' },
    fuentes: ['flashcards:8407700d-be7f-4348-a744-ec7e8fb44392','flashcards:efbe70e4-9d29-46ad-af1f-10d867cbc82b','flashcards:4adbabf7-0630-4bb7-829a-4d351be9d4aa','flashcards:027e241a-0820-46ef-b639-f6174144c8bd','flashcards:2708aee9-74a7-43f5-bd01-aa66dea8b953','flashcards:4b0767c6-7b44-4e84-9e70-5a3014707134','flashcards:826f1b41-6c6d-4931-b816-390f37f59c24'] },

  { id: 'parlamento-europeo-vs-comision', tema: 4,
    a: { nombre: 'Parlamento Europeo', claves: [
      'Con el Consejo, legisla y aprueba el presupuesto',
      'Elegido por sufragio universal directo cada cinco años',
      'Elige al Presidente de la Comisión'] },
    b: { nombre: 'Comisión Europea', claves: [
      'Propone los actos legislativos (salvo excepciones)',
      'Vela por que se apliquen los Tratados',
      'Responde colegiadamente ante el Parlamento Europeo'] },
    norma: 'Arts. 14 y 17 TUE',
    quiz: { frase: 'Si prospera una moción de censura, sus miembros dimiten colectivamente', respuesta: 'b' },
    fuentes: ['flashcards:05f0b2ea-7afb-4251-85b5-7c1b09c1050b','flashcards:5719267d-b77c-4ded-a602-c65c13bd08f0','flashcards:4f86f151-acf1-40d3-a71b-509efc7b348a','flashcards:c5034b6e-abec-4814-81ad-d83b30ba5067','flashcards:272cbdc8-7b8b-4a0b-a67c-48670e1e462b'] },

  { id: 'acto-delegado-vs-acto-ejecucion', tema: 4,
    a: { nombre: 'Acto delegado (UE)', claves: [
      'Un acto legislativo delega en la Comisión',
      'Completa o modifica elementos no esenciales del acto',
      'El Parlamento o el Consejo pueden revocar la delegación'] },
    b: { nombre: 'Acto de ejecución (UE)', claves: [
      'Se exigen condiciones uniformes de ejecución',
      'Competencia de la Comisión; excepcionalmente, del Consejo',
      'Los Estados controlan según reglamento previo'] },
    norma: 'Arts. 290 y 291 TFUE',
    quiz: { frase: 'Modifica elementos no esenciales de una ley europea por delegación de esta', respuesta: 'a' },
    fuentes: ['flashcards:acc9adc0-16a1-4d51-b9f1-89ea47ffe839','flashcards:ae489557-794e-4a73-b58a-8c10f1bdcfcf','flashcards:2e3b85e4-91b7-41c9-ad35-0887e89c5b3d','flashcards:89a99787-30a7-499a-b657-4aaa358290d8'] },
];
