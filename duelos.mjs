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
      'Puede sustituir a la multa en infracciones graves o muy graves',
      'Prohibición de entrada de hasta cinco años (diez si es grave)',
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
];
